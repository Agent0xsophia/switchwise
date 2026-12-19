import cors from "cors";
import express from "express";
import type { Request, Response } from "express";
import { ZodError, z } from "zod";
import { PlanInputSchema, calculatePlan, type PlanResult } from "@switchwise/engine";
import { config } from "./config.js";
import { fuelNewsSignal } from "./monid.js";
import { WHAT_IF_TITLES, streamOpenUILang, streamWhatIfLang, whatIfNumbers, type WhatIfKey } from "./gateway.js";
import { validateLang } from "./validate.js";

/**
 * The API. Every request is self-contained: the browser sends its input with each call and the
 * answer streams straight back, so there is no server-side session to lose. That lets the same
 * code run as a local server or as a serverless function (Vercel) that sleeps between visits.
 */
const app = express();
app.disable("x-powered-by");
// APP_ORIGIN may list several comma-separated origins (e.g. a separate site origin).
// Each origin also gets its localhost/127.0.0.1 twin so local previews work either way.
const configured = config.appOrigin.split(",").map((value) => value.trim()).filter(Boolean);
const origins = new Set(
  configured.flatMap((value) => [value, value.replace("://localhost", "://127.0.0.1"), value.replace("://127.0.0.1", "://localhost")]),
);
// Same-origin calls (the site on the same host) send no Origin header for GET, or their own origin.
app.use(cors({ origin: (origin, done) => done(null, !origin || origins.has(origin)), methods: ["GET", "POST"] }));
app.use(express.json({ limit: "100kb" }));

// Best-effort per-instance rate limit; a serverless instance simply starts with a fresh window.
const requestTimes = new Map<string, number[]>();
app.use((req, res, next) => {
  const ip = req.ip ?? "unknown"; const now = Date.now();
  const recent = (requestTimes.get(ip) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= 30) return res.status(429).json({ error: "Too many requests. Try again in a minute." });
  recent.push(now); requestTimes.set(ip, recent); next();
});

const aiEnabled = () => Boolean(config.modelApiKey && config.modelName);
app.get("/api/health", (_req, res) => res.json({
  engine: "ok",
  aiEnabled: aiEnabled(),
  model: aiEnabled() ? "ok" : "degraded",
  provider: config.provider,
  monid: config.monidApiKey ? "ok" : "degraded",
  asOf: new Date().toISOString().slice(0, 10),
}));

const monthTotal = (result: PlanResult) => (result.grid?.totalMonthKobo ?? 0) + (result.generator?.spendMonthKobo ?? 0);

/**
 * Stream OpenUI Lang by SSE with incremental validation. The first event carries the engine result
 * (plus any comparison numbers); the generated screen may only show numbers from that event.
 */
async function streamScreen(req: Request, res: Response, results: PlanResult[], extras: number[], extraEngine: Record<string, unknown>, produce: (signal: AbortSignal) => AsyncGenerator<string>) {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  res.write(`event: engine\ndata: ${JSON.stringify({ result: results[0], results, ...extraEngine })}\n\n`);
  let fullText = "";
  const abort = new AbortController();
  // A client disconnect ends the response before we finish. Do not listen on the request: on current
  // Node, req "close" fires as soon as the body has been read, which cancelled every reading.
  res.on("close", () => { if (!res.writableEnded) abort.abort(); });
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
    res.write(`event: done\ndata: ${JSON.stringify({ source: "model", characters: fullText.length })}\n\n`);
  } catch (error) {
    if (res.destroyed || res.writableEnded) return;
    res.write(`event: replace\ndata: ${JSON.stringify({ text: "" })}\n\n`);
    res.write(`event: fallback\ndata: ${JSON.stringify({ reason: error instanceof Error ? error.message : "model_unavailable" })}\n\n`);
    res.write("event: done\ndata: {\"source\":\"fallback\"}\n\n");
  } finally { res.end(); }
}

const IntentSchema = z.enum(["plan", "solar", "sizing", "breakdown", "sensitivity"]);
const WhatIfSchema = z.enum(["fuel_up", "outage_up", "freezer", "diesel"]);

/** Plan reading: the engine calculates, then OpenUI draws it. */
app.post("/api/plan/stream", async (req, res) => {
  let body: z.infer<typeof PlanSchema>;
  try { body = PlanSchema.parse(req.body); }
  catch (error) { if (error instanceof ZodError) return res.status(400).json({ error: "Invalid plan input", fields: error.flatten() }); throw error; }
  const result = calculatePlan(body.input);
  await streamScreen(req, res, [result], [], {}, signal => streamOpenUILang(result, body.intent, signal));
});
const PlanSchema = z.object({ input: PlanInputSchema, intent: IntentSchema.default("plan") });

/** One tapped "what if": the browser sends its current input and the changed input; both are recalculated here. */
app.post("/api/whatif/stream", async (req, res) => {
  let body: z.infer<typeof WhatIfRequest>;
  try { body = WhatIfRequest.parse(req.body); }
  catch (error) { if (error instanceof ZodError) return res.status(400).json({ error: "Invalid what-if input", fields: error.flatten() }); throw error; }
  const before = calculatePlan(body.input); const after = calculatePlan(body.change);
  const extra = { key: body.key, title: WHAT_IF_TITLES[body.key], before: monthTotal(before), after: monthTotal(after), difference: monthTotal(after) - monthTotal(before) };
  await streamScreen(req, res, [before, after], whatIfNumbers(before, after), extra, signal => streamWhatIfLang(before, after, body.key as WhatIfKey, signal));
});
const WhatIfRequest = z.object({ input: PlanInputSchema, change: PlanInputSchema, key: WhatIfSchema });

/** JSON plan for tools and checks; the site uses the streaming route above. */
app.post("/api/plan", (req, res) => {
  try {
    const body = z.object({ input: PlanInputSchema }).parse(req.body);
    const result = calculatePlan(body.input);
    res.json({ status: result.status, result, engineVersion: result.engineVersion });
  } catch (error) {
    if (error instanceof ZodError) return res.status(400).json({ error: "Invalid plan input", fields: error.flatten() });
    res.status(500).json({ error: "Could not calculate plan" });
  }
});

/** Monid fuel news. A signal is supplemental and never merged into the plan. */
app.post("/api/tools/monid", async (req, res) => {
  const city = z.string().min(2).max(40).safeParse(req.body?.city);
  if (!city.success) return res.status(400).json({ error: "A valid city is required" });
  const fuel = req.body?.fuel === "diesel" ? "diesel" : "petrol";
  res.json(await fuelNewsSignal(city.data, fuel));
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

export { app, origins };
