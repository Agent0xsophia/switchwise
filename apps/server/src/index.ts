import crypto from "node:crypto";
import cors from "cors";
import express from "express";
import type { Request, Response } from "express";
import { ZodError, z } from "zod";
import { PlanInputSchema, calculatePlan, type PlanResult } from "@switchwise/engine";
import { config } from "./config.js";
import { fuelNewsSignal } from "./monid.js";
import { WHAT_IF_TITLES, streamOpenUILang, streamWhatIfLang, whatIfNumbers, type WhatIfKey } from "./gateway.js";
import { validateLang } from "./validate.js";

const app = express();
app.disable("x-powered-by");
// APP_ORIGIN may list several comma-separated origins (e.g. the Vercel site plus local dev).
// Each origin also gets its localhost/127.0.0.1 twin so local previews work either way.
const configured = config.appOrigin.split(",").map((value) => value.trim()).filter(Boolean);
const origins = new Set(
  configured.flatMap((value) => [value, value.replace("://localhost", "://127.0.0.1"), value.replace("://127.0.0.1", "://localhost")]),
);
app.use(cors({ origin: (origin, done) => done(null, !origin || origins.has(origin)), methods: ["GET", "POST"] }));
app.use(express.json({ limit: "100kb" }));

const TTL = 30 * 60_000;
const plans = new Map<string, { results: PlanResult[]; createdAt: number }>();
const requestTimes = new Map<string, number[]>();

app.use((req, res, next) => {
  const ip = req.ip ?? "unknown"; const now = Date.now();
  const recent = (requestTimes.get(ip) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= 30) return res.status(429).json({ error: "Too many requests. Try again in a minute." });
  recent.push(now); requestTimes.set(ip, recent); next();
});

app.get("/api/health", (_req, res) => res.json({
  engine: "ok",
  model: config.modelApiKey && config.modelName ? "ok" : "degraded",
  provider: config.provider,
  monid: config.monidApiKey ? "ok" : "degraded",
  asOf: new Date().toISOString().slice(0, 10),
}));

const monthTotal = (result: PlanResult) => (result.grid?.totalMonthKobo ?? 0) + (result.generator?.spendMonthKobo ?? 0);

/**
 * Stream OpenUI Lang by SSE with incremental validation. The first result is the "approved" result;
 * extras are engine-derived comparison numbers the generated screen may also show.
 */
async function streamScreen(req: Request, res: Response, results: PlanResult[], extras: number[], produce: (signal: AbortSignal) => AsyncGenerator<string>) {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  res.write(`event: engine\ndata: ${JSON.stringify({ result: results[0], results })}\n\n`);
  let fullText = "";
  const abort = new AbortController();
  req.on("close", () => abort.abort());
  try {
    for await (const token of produce(abort.signal)) {
      fullText += token;
      // Check complete lines only (the last line may still be mid-token), and only once the root line
      // is complete; earlier statements are just helpers.
      const completeLines = fullText.split("\n").slice(0, -1);
      if (/(^|\n)\s*root\s*=[^\n]*\n/.test(fullText) && completeLines.length) {
        const verdict = validateLang(completeLines.join("\n"), results, extras);
        if (!verdict.ok) throw new Error(`Rejected generated screen: ${verdict.reasons.slice(0, 2).join("; ")}`);
      }
      res.write(`event: token\ndata: ${JSON.stringify({ text: token })}\n\n`);
    }
    const finalVerdict = validateLang(fullText, results, extras);
    if (!finalVerdict.ok) throw new Error(`Rejected generated screen: ${finalVerdict.reasons.slice(0, 2).join("; ")}`);
    res.write(`event: done\ndata: ${JSON.stringify({ source: "gateway", characters: fullText.length })}\n\n`);
  } catch (error) {
    if (req.destroyed || res.destroyed) return;
    res.write(`event: replace\ndata: ${JSON.stringify({ text: "" })}\n\n`);
    res.write(`event: fallback\ndata: ${JSON.stringify({ reason: error instanceof Error ? error.message : "model_unavailable" })}\n\n`);
    res.write("event: done\ndata: {\"source\":\"fallback\"}\n\n");
  } finally { res.end(); }
}

function remember(results: PlanResult[]): string {
  const id = crypto.randomUUID();
  plans.set(id, { results, createdAt: Date.now() });
  return id;
}
function recall(id: string): { results: PlanResult[]; createdAt: number } | undefined {
  const saved = plans.get(id);
  if (saved && Date.now() - saved.createdAt > TTL) { plans.delete(id); return undefined; }
  return saved;
}

app.post("/api/plan", async (req, res) => {
  try {
    const body = z.object({ input: PlanInputSchema, intent: z.enum(["plan", "solar", "sizing", "breakdown", "sensitivity"]).default("plan"), monid: z.boolean().default(false) }).parse(req.body);
    const result = calculatePlan(body.input);
    const planId = remember([result]);
    // A signal is explicitly supplemental; never merge it into the deterministic result.
    const signal = body.monid ? await fuelNewsSignal(body.input.household.city) : undefined;
    res.json({ status: result.status, planId, result, signal, engineVersion: result.engineVersion });
  } catch (error) {
    if (error instanceof ZodError) return res.status(400).json({ error: "Invalid plan input", fields: error.flatten() });
    res.status(500).json({ error: "Could not calculate plan" });
  }
});

app.get("/api/plan/:planId/stream", async (req, res) => {
  const saved = recall(req.params.planId);
  if (!saved) return res.status(404).json({ error: "Plan expired. Generate it again." });
  const intent = typeof req.query.intent === "string" ? req.query.intent : "plan";
  await streamScreen(req, res, saved.results, [], signal => streamOpenUILang(saved.results[0]!, intent, signal));
});

/** One tapped "what if": the browser sends its current input and the changed input; the server recalculates both. */
app.post("/api/whatif", (req, res) => {
  try {
    const body = z.object({ input: PlanInputSchema, change: PlanInputSchema, key: z.enum(["fuel_up", "outage_up", "freezer", "diesel"]) }).parse(req.body);
    const before = calculatePlan(body.input); const after = calculatePlan(body.change);
    const id = remember([before, after]);
    res.json({ id, key: body.key, title: WHAT_IF_TITLES[body.key], before: monthTotal(before), after: monthTotal(after), difference: monthTotal(after) - monthTotal(before) });
  } catch (error) {
    if (error instanceof ZodError) return res.status(400).json({ error: "Invalid what-if input", fields: error.flatten() });
    res.status(500).json({ error: "Could not calculate the what-if" });
  }
});

app.get("/api/whatif/:id/stream", async (req, res) => {
  const saved = recall(req.params.id);
  if (!saved || saved.results.length !== 2) return res.status(404).json({ error: "What-if expired. Tap the change again." });
  const key = typeof req.query.key === "string" && req.query.key in WHAT_IF_TITLES ? req.query.key as WhatIfKey : "fuel_up";
  const [before, after] = saved.results as [PlanResult, PlanResult];
  await streamScreen(req, res, saved.results, whatIfNumbers(before, after), signal => streamWhatIfLang(before, after, key, signal));
});

app.post("/api/tools/monid", async (req, res) => {
  const city = z.string().min(2).max(40).safeParse(req.body?.city);
  if (!city.success) return res.status(400).json({ error: "A valid city is required" });
  const fuel = req.body?.fuel === "diesel" ? "diesel" : "petrol";
  res.json(await fuelNewsSignal(city.data, fuel));
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
const host = process.env.HOST ?? "127.0.0.1";
app.listen(config.port, host, () => console.log(`Switchwise API listening on http://${host}:${config.port} (${origins.size} allowed origins)`));
