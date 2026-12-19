import { config } from "./config.js";
import type { PlanResult } from "@switchwise/engine";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
const fitLabel = (v: string) => v === "too_small" ? "may be too small" : v === "oversized" ? "extra headroom" : v === "about_right" ? "reasonable fit" : "needs input";

/** Every figure the reading may show, pre-formatted by the engine. The model only selects and arranges them. */
function facts(result: PlanResult): { stat: string; line: string }[] {
  const rows: { stat: string; line: string }[] = [];
  const add = (stat: string, line: string) => rows.push({ stat, line });
  const grid = result.grid?.totalMonthKobo;
  const gen = result.generator;
  if (grid !== undefined && gen) add("Monthly power cost", `Stat("Monthly power cost", "${naira(grid + gen.spendMonthKobo)}", "Grid bill plus generator fuel")`);
  if (gen) {
    add("Generator fuel", `Stat("Generator fuel per month", "${naira(gen.spendMonthKobo)}", "${gen.fuel === "diesel" ? "Diesel" : "Petrol"} at ${naira(gen.priceKoboPerLitre)} per litre")`);
    add("Fuel range", `Stat("Fuel cost range per month", "${naira(gen.spendMonthLowKobo)} to ${naira(gen.spendMonthHighKobo)}", "Depends on fuel price and fuel use")`);
    if (gen.sizing.currentKVA !== null) add("Generator fit", `Stat("Generator fit", "${gen.sizing.currentKVA} kVA, ${fitLabel(gen.sizing.verdict)}", "Engine sizing check")`);
    add("Litres", `Stat("Litres per month", "${gen.litresPerMonth} L", "Assumed fuel use")`);
  }
  if (grid !== undefined) add("Grid bill", `Stat("Grid bill per month", "${naira(grid)}", "Reference tariff")`);
  add("Daily energy", `Stat("Daily energy", "${result.demand.dailyKWh.toFixed(1)} kWh", "Engine estimate from your loads")`);
  if (result.solar) add("Solar saving", `Stat("Solar saving per month", "${naira(result.solar.savingMonthKobo)}", "Engine estimate; needs a site design")`);
  if (result.solar?.paybackMonths) add("Solar payback", `Stat("Solar payback", "${result.solar.paybackMonths} months", "Before a quote; planning estimate")`);
  return rows;
}

/** A constrained server prompt. The browser never receives the API key. */
function prompt(result: PlanResult, intent: string): string {
  const list = facts(result);
  const battery = result.battery?.sizes ?? [];
  const table = battery.length ? `\nbattery = Table("Battery size by hours", ["Hours", "Battery (kWh)"], [${battery.map(s => `["${s.hours} hours", "${s.capacityKWh.toFixed(2)} kWh"]`).join(", ")}])` : "";
  return `You are Switchwise, a Nigerian home and business power-cost assistant. You write a short reading of an already-calculated power plan. Reply with ONLY OpenUI Lang code. No markdown, no prose outside the code.

RULES (a server checks every one):
1. The ONLY numbers you may write are the exact values inside the approved Stat lines below. Copy them character for character. Never do arithmetic, never round, never convert money, never add other figures.
2. Never write any digit anywhere except inside those Stat values and the battery table values. In Text, Card titles, Button labels and Alert messages, write counts as words ("three steps", "six hours").
3. Component names are exact single words: Stack, Card, Text, Stat, Alert, Progress, Timeline, Table, Button. Never invent a component and never put spaces in a name.
4. Only Stat lines from the approved list. You may choose which ones to show and in what order, but you must show "Monthly power cost" first.
5. Buttons are only Button(label, @ToAssistant("message")).

Approved Stat lines:
${list.map(item => item.line).join("\n")}

OpenUI Lang syntax (positional arguments only):
- Stack(gap, children) with gap "tight", "normal" or "loose"
- Card(title, tone, children) with tone "default", "amber" or "blue"
- Text(text, emphasis) with emphasis "normal", "muted" or "strong"
- Stat(label, value, note)
- Alert(title, message, level) with level "info" or "caution"
- Timeline(title, [{"time":"Evening","detail":"..."}])
- Table(title, ["Heading"], [["cell"]])
When a table sits inside a Card, give the table an empty title "" so the title is not repeated.
Use names and references: assign values to lowercase variables, then list them in root.

Example of the shape (figures are placeholders, use the approved lines instead):
cost = Stat("Monthly power cost", "...", "Grid bill plus generator fuel")
root = Stack("normal", [
  Card("Your month", "default", [cost]),
  Card("What to do today", "blue", [Text("Start with the cheapest change.", "normal")])
])
${battery.length ? `\nIf you show the battery table, put this exact line BEFORE root, and list the name "battery" inside a Card:\n${table}` : ""}

Write four or five short cards: (1) "Your month" with the cost stats, (2) "What this means" in plain words without numbers, (3) "What to do today" with two or three Buttons, (4) one caution Alert about assumptions (solar is an estimate that needs a site design; fuel use is assumed). Keep the whole reply under 60 lines. Intent: ${intent}.`;
}

export async function* streamOpenUILang(result: PlanResult, intent: string, externalSignal?: AbortSignal): AsyncGenerator<string> {
  yield* streamModel(prompt(result, intent), externalSignal);
}

export const WHAT_IF_TITLES = {
  fuel_up: "Fuel goes up 20%",
  outage_up: "Four more hours without light",
  freezer: "Add a chest freezer",
  diesel: "Run the generator on diesel",
} as const;
export type WhatIfKey = keyof typeof WHAT_IF_TITLES;

const monthTotal = (result: PlanResult) => (result.grid?.totalMonthKobo ?? 0) + (result.generator?.spendMonthKobo ?? 0);

/** A compact before/after screen for one tapped change. All figures are pre-formatted by the engine. */
function whatIfPrompt(before: PlanResult, after: PlanResult, key: WhatIfKey): string {
  const title = WHAT_IF_TITLES[key];
  const now = monthTotal(before); const then = monthTotal(after);
  const diff = Math.abs(then - now);
  const word = then === now ? "no change" : then > now ? "more" : "less";
  const rows: string[] = [
    `Stat("Now", "${naira(now)}", "Your current month")`,
    `Stat("With this change", "${naira(then)}", "${title}")`,
    `Stat("Difference", "${naira(diff)} ${word}", "Modelled, per month")`,
  ];
  const genBefore = before.generator; const genAfter = after.generator;
  if (genBefore && genAfter) {
    rows.push(`Stat("Generator fuel now", "${naira(genBefore.spendMonthKobo)}", "${genBefore.fuel === "diesel" ? "Diesel" : "Petrol"} at ${naira(genBefore.priceKoboPerLitre)} per litre")`);
    rows.push(`Stat("Generator fuel after", "${naira(genAfter.spendMonthKobo)}", "${genAfter.fuel === "diesel" ? "Diesel" : "Petrol"} at ${naira(genAfter.priceKoboPerLitre)} per litre")`);
    if (genAfter.sizing.currentKVA !== null) rows.push(`Stat("Generator fit after", "${genAfter.sizing.currentKVA} kVA, ${fitLabel(genAfter.sizing.verdict)}", "Engine sizing check")`);
  }
  if (after.grid && before.grid) rows.push(`Stat("Grid bill after", "${naira(after.grid.totalMonthKobo)}", "Reference tariff, unchanged by this test")`);
  rows.push(`Stat("Daily energy after", "${after.demand.dailyKWh.toFixed(1)} kWh", "Engine estimate from your loads")`);
  const table = `Table("", ["Item", "Now", "With this change"], [${genBefore && genAfter ? `["Generator fuel", "${naira(genBefore.spendMonthKobo)}", "${naira(genAfter.spendMonthKobo)}"], ` : ""}["Monthly total", "${naira(now)}", "${naira(then)}"]])`;
  return `You are Switchwise, a Nigerian home and business power-cost assistant. The user tapped one change on their power plan and the engine has already recalculated it. Draw a short "now versus with this change" comparison screen. Reply with ONLY OpenUI Lang code. No markdown, no prose outside the code.

RULES (a server checks every one):
1. The ONLY numbers you may write are the exact values inside the approved Stat lines and the approved Table below. Copy them character for character. Never do arithmetic, never round, never convert money, never add other figures.
2. Never write any digit anywhere else, not in Text, Card titles, Alert messages or Button labels. Write counts as words ("four hours", "one freezer").
3. Component names are exact single words: Stack, Card, Text, Stat, Alert, Progress, Timeline, Table, Button. Never invent a component.
4. Only approved Stat lines. Show "Now", "With this change" and "Difference" first, in that order.
5. Buttons are only Button(label, @ToAssistant("message")).

The change the user tapped: ${title}.

Approved Stat lines:
${rows.join("\n")}

Approved table (optional; if you show it, put this exact line BEFORE root and list "compare" inside a Card, giving the table an empty title):
compare = ${table}

OpenUI Lang syntax (positional arguments only):
- Stack(gap, children) with gap "tight", "normal" or "loose"
- Card(title, tone, children) with tone "default", "amber" or "blue"
- Text(text, emphasis) with emphasis "normal", "muted" or "strong"
- Stat(label, value, note)
- Alert(title, message, level) with level "info" or "caution"
Use lowercase variables, then list them in root.

Example shape (figures are placeholders; use the approved lines instead):
now = Stat("Now", "...", "...")
root = Stack("normal", [
  Card("What changes", "amber", [now]),
  Card("What this means", "default", [Text("Plain words, no numbers.", "normal")])
])

Write three or four cards: (1) "What changes" with the three headline stats, (2) the optional comparison table inside a Card, (3) "What this means" in plain words without numbers and honest about what it does not include, (4) one caution Alert reminding that fuel use and prices are assumptions to check locally. Keep the whole reply under 30 lines.`;
}

export async function* streamWhatIfLang(before: PlanResult, after: PlanResult, key: WhatIfKey, externalSignal?: AbortSignal): AsyncGenerator<string> {
  yield* streamModel(whatIfPrompt(before, after, key), externalSignal);
}

/** Numbers the engine derived for a what-if comparison (now, then, difference). Never model guesses. */
export function whatIfNumbers(before: PlanResult, after: PlanResult): number[] {
  return [monthTotal(before), monthTotal(after), Math.abs(monthTotal(after) - monthTotal(before))];
}

async function* streamModel(systemPrompt: string, externalSignal?: AbortSignal): AsyncGenerator<string> {
  if (!config.modelApiKey || !config.modelName) throw new Error(`OpenUI model not configured: set ${config.provider === "nebius" ? "NEBIUS_API_KEY" : "THESYS_API_KEY"} and MODEL_NAME`);
  const response = await fetch(`${config.modelBaseUrl}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.modelApiKey}`, "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ model: config.modelName, stream: true, temperature: 0.2, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: "Compose the decision screen now." }] }),
    signal: externalSignal ? AbortSignal.any([externalSignal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000),
  });
  if (!response.ok || !response.body) throw new Error(`Gateway ${response.status}`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let emitted = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n"); buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6).trim(); if (data === "[DONE]") return;
      try {
        const event = JSON.parse(data);
        if (event.error?.message) throw new Error(`Gateway: ${event.error.message}`);
        const delta = event.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta.length) { emitted = true; yield delta; }
      } catch (error) {
        if (error instanceof Error && error.message.startsWith("Gateway:")) throw error;
        // A partial JSON SSE frame is ignored until its following chunk completes it.
      }
    }
  }
  // A provider may complete without a visible content delta. That is not a usable generated screen.
  if (!emitted) throw new Error("Gateway returned an empty UI response");
}
