import { useEffect, useMemo, useRef, useState } from "react";
import type { PlanInputRaw, PlanResult } from "@switchwise/engine";
import { scenarios, type ScenarioKey } from "./data";
import { clone, safePlan, validatePlan } from "./plans";
import { Onboarding } from "./Onboarding";
import { Footer, Landing } from "./Landing";
import { Learn, learnPages, type LearnSlug } from "./Learn";
import { useTheme, ThemeButton } from "./Theme";
import { PlanView, type GenerationState, type SavedPlan } from "./PlanView";
import { readSSE } from "./stream";
import type { WhatIfPreset } from "./whatif";
import { useServerWake } from "./wake";
import "./styles.css";
import "./redesign.css";
import "./v3.css";

const apiUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8787").replace(/\/$/, "");
export type WhatIfState = { preset: WhatIfPreset; state: GenerationState; lang: string | null; message: string; before: number | null; after: number | null; rendererError: boolean };
type Screen = "landing" | "learn" | "wizard" | "plan";
const learnSlugFromPath = (): LearnSlug | null => learnPages.find(page => location.pathname === `/learn/${page.slug}`)?.slug ?? null;
const initialScreen = (): Screen => location.pathname.startsWith("/learn") ? "learn" : "landing";
function readSavedPlans(): SavedPlan[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem("switchwise-plans") || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter(item => item && typeof item === "object" && ("household" in item || "input" in item)).slice(0, 8).map((item, index): SavedPlan => {
      const record = item as { id?: string; savedAt?: string; input?: PlanInputRaw } & PlanInputRaw;
      return { id: record.id ?? `legacy-${index}`, savedAt: record.savedAt ?? null, input: record.input ?? record };
    });
  } catch { return []; }
}

export default function App() {
  const [input, setInput] = useState<PlanInputRaw>(() => clone(scenarios.amaka.input));
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [learnSlug, setLearnSlug] = useState<LearnSlug | null>(learnSlugFromPath);
  const [fuelDelta, setFuelDelta] = useState(0);
  const [generatedLang, setGeneratedLang] = useState<string | null>(null);
  const [generationState, setGenerationState] = useState<GenerationState>("idle");
  const [generationMessage, setGenerationMessage] = useState("A plain-language reading is generated from these plan numbers. Your local plan works without it.");
  const [rendererError, setRendererError] = useState(false);
  const [whatIf, setWhatIf] = useState<WhatIfState | null>(null);
  const whatIfSequence = useRef(0);
  const [saved, setSaved] = useState<SavedPlan[]>(readSavedPlans);
  const requestSequence = useRef(0);
  const savedSequence = useRef(0);
  const { theme, toggle } = useTheme();
  // A hosted API on a free plan sleeps; skip the check on a local dev API.
  const wake = useServerWake(apiUrl, !/\/\/(127\.0\.0\.1|localhost)(:|$)/.test(apiUrl));
  const errors = useMemo(() => validatePlan(input), [input]);
  const effectiveInput = useMemo(() => ({ ...input, battery: input.battery ?? { dod: 0.8, efficiency: 0.85 }, generator: input.generator ? { ...input.generator, fuelPriceKoboPerLitre: Math.round(input.generator.fuelPriceKoboPerLitre * (1 + fuelDelta / 100)) } : undefined }), [input, fuelDelta]);
  const navigate = (next: Screen, path = "/", slug: LearnSlug | null = null) => {
    setScreen(next); setLearnSlug(slug);
    history.pushState({ screen: next, learnSlug: slug }, "", path);
    window.scrollTo({ top: 0, behavior: "auto" });
  };
  useEffect(() => {
    if (!history.state) history.replaceState({ screen, learnSlug }, "", location.pathname);
    history.scrollRestoration = "manual";
    const onPop = (event: PopStateEvent) => {
      const savedState = event.state as { screen?: Screen; learnSlug?: LearnSlug } | null;
      const next = savedState?.screen ?? (location.pathname.startsWith("/learn") ? "learn" : "landing");
      setScreen(next === "wizard" || next === "plan" ? next : location.pathname.startsWith("/learn") ? "learn" : "landing");
      setLearnSlug(learnSlugFromPath());
      window.scrollTo({ top: 0, behavior: "auto" });
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  const calculation = useMemo((): { plan: PlanResult | null; error: string } => {
    if (Object.keys(errors).length) return { plan: null, error: "Some inputs need attention before a plan can be calculated." };
    try { return { plan: safePlan(effectiveInput), error: "" }; }
    catch (error) { return { plan: null, error: error instanceof Error ? error.message : "The local engine could not calculate this plan. Check your answers." }; }
  }, [effectiveInput, errors]);
  const update = (changes: Partial<PlanInputRaw>) => setInput(current => ({ ...current, ...changes }));
  const selectScenario = (key: ScenarioKey) => { setInput(clone(scenarios[key].input)); setFuelDelta(0); };
  const openWizard = (sample = false) => { if (sample) selectScenario("amaka"); navigate("wizard"); };
  const home = () => navigate("landing");
  const openLearn = (slug: LearnSlug | null) => navigate("learn", slug ? `/learn/${slug}` : "/learn", slug);
  const persist = (next: SavedPlan[]) => { setSaved(next); try { localStorage.setItem("switchwise-plans", JSON.stringify(next)); } catch { /* Private browsing can block storage; the local plan still works. */ } };
  const savePlan = () => {
    if (!calculation.plan) return;
    const entry: SavedPlan = { id: `plan-${savedSequence.current++}-${saved.length}`, input: clone(input), savedAt: new Date().toISOString() };
    persist([entry, ...saved].slice(0, 8));
  };
  const loadPlan = (value: PlanInputRaw) => {
    requestSequence.current += 1; whatIfSequence.current += 1; setWhatIf(null);
    setInput(clone(value)); setFuelDelta(0); setGeneratedLang(null); setRendererError(false);
    setGenerationState("idle"); setGenerationMessage("A plain-language reading is generated from these plan numbers. Your local plan works without it.");
  };
  const generate = async (override?: PlanInputRaw) => {
    if (!calculation.plan) return;
    navigate("plan");
    const requestId = ++requestSequence.current; setGeneratedLang(null); setRendererError(false); setGenerationState("streaming"); setGenerationMessage("Requesting a generated plan reading…");
    try {
      const response = await fetch(`${apiUrl}/api/plan`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input: override ?? effectiveInput, intent: "plan" }) });
      if (!response.ok) throw new Error("The plan service could not accept this request.");
      const payload = await response.json() as { planId?: string };
      if (!payload.planId) throw new Error("The plan service did not return a plan id.");
      const stream = await fetch(`${apiUrl}/api/plan/${encodeURIComponent(payload.planId)}/stream?intent=plan`);
      let lang = ""; let fallback = false;
      await readSSE(stream, (event, data) => {
        const text = typeof data.text === "string" ? data.text : undefined;
        if (event === "token" && text) { lang += text; if (requestId === requestSequence.current) setGeneratedLang(lang); }
        if (event === "replace") { lang = text ?? ""; if (requestId === requestSequence.current) setGeneratedLang(lang || null); }
        if (event === "fallback") { fallback = true; if (requestId === requestSequence.current) { setGenerationState("degraded"); setGenerationMessage(`Generated reading unavailable: ${String(data.reason || "the model is unavailable")}. Your local plan remains below.`); } }
      });
      if (requestId === requestSequence.current && !fallback) {
        if (lang) { setGenerationState("generated"); setGenerationMessage("Generated with OpenUI from this plan’s deterministic results."); }
        else { setGenerationState("degraded"); setGenerationMessage("No generated reading arrived. Your local plan remains below."); }
      }
    } catch (error) { if (requestId === requestSequence.current) { setGenerationState("degraded"); setGenerationMessage(error instanceof Error ? `${error.message} Your local plan remains available below.` : "Generated reading unavailable. Your local plan remains available below."); } }
  };
  const patchWhatIf = (id: number, patch: (current: WhatIfState) => Partial<WhatIfState>) => setWhatIf(current => current && id === whatIfSequence.current ? { ...current, ...patch(current) } : current);
  /** One tapped change: recalculate both plans on the server, then let OpenUI draw the comparison. */
  const runWhatIf = async (preset: WhatIfPreset) => {
    if (!calculation.plan) return;
    const id = ++whatIfSequence.current;
    setWhatIf({ preset, state: "streaming", lang: null, message: "Recalculating your plan and drawing the comparison…", before: null, after: null, rendererError: false });
    try {
      const change = preset.apply(effectiveInput);
      const response = await fetch(`${apiUrl}/api/whatif`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input: effectiveInput, change, key: preset.key }) });
      if (!response.ok) throw new Error("The what-if service could not accept this test.");
      const payload = await response.json() as { id?: string; before?: number; after?: number };
      if (!payload.id) throw new Error("The what-if service did not return an id.");
      patchWhatIf(id, () => ({ before: payload.before ?? null, after: payload.after ?? null }));
      const stream = await fetch(`${apiUrl}/api/whatif/${encodeURIComponent(payload.id)}/stream?key=${encodeURIComponent(preset.key)}`);
      let lang = ""; let fallback = false;
      await readSSE(stream, (event, data) => {
        const text = typeof data.text === "string" ? data.text : undefined;
        if (event === "token" && text) { lang += text; patchWhatIf(id, () => ({ lang })); }
        if (event === "replace") { lang = text ?? ""; patchWhatIf(id, () => ({ lang: lang || null })); }
        if (event === "fallback") { fallback = true; patchWhatIf(id, () => ({ state: "degraded", message: `OpenUI could not draw this one: ${String(data.reason || "the model is unavailable")}. The engine's numbers are shown below.` })); }
      });
      if (!fallback) patchWhatIf(id, () => lang ? { state: "generated", message: "Drawn with OpenUI from the engine's before and after numbers." } : { state: "degraded", message: "No generated screen arrived. The engine's numbers are shown below." });
    } catch (error) {
      patchWhatIf(id, () => ({ state: "degraded", message: error instanceof Error ? error.message : "The what-if failed. Your plan is unchanged." }));
    }
  };
  const keepWhatIf = () => {
    if (!whatIf) return;
    const next = whatIf.preset.apply(input);
    whatIfSequence.current += 1; setWhatIf(null);
    setInput(next);
    void generate(next);
  };
  const useFuelPrice = (kobo: number) => {
    if (!input.generator) return;
    update({ generator: { ...input.generator, fuelPriceKoboPerLitre: kobo, fuelPriceLowKoboPerLitre: undefined, fuelPriceHighKoboPerLitre: undefined, fuelSourceId: undefined } });
    setFuelDelta(0);
  };
  return <div className="app-shell">
    <a className="skip-link" href="#content">Skip to content</a>
    <header className="top"><div className="wrap"><a className="logo" href="/" aria-label="Switchwise home" onClick={event => { event.preventDefault(); home(); }}>switch<b>wise</b><sup>NG</sup></a>{screen === "landing" && <nav className="nav" aria-label="Main navigation"><a href="/learn/how-it-works" onClick={event => { event.preventDefault(); openLearn("how-it-works"); }}>How it works</a><a href="/learn/sample-plan" onClick={event => { event.preventDefault(); openLearn("sample-plan"); }}>Sample plan</a><a href="/learn" onClick={event => { event.preventDefault(); openLearn(null); }}>Blog</a></nav>}<ThemeButton theme={theme} toggle={toggle} /></div></header>
    <main id="content">
      <div className="demo-badge no-print" data-demo-mode="true">Demo mode · reference inputs; verify against your bill and local pump price.</div>
      {wake.state === "waking" && <div className="server-wake no-print" role="status">Starting the Switchwise server. After a quiet spell this takes up to a minute. Plans calculate on this page meanwhile.</div>}
      {wake.state === "unreachable" && <div className="server-wake is-error no-print" role="alert">The plan server did not answer. Plans still calculate in your browser; the generated reading and fuel price check are unavailable. <button type="button" className="text-link" onClick={() => { void wake.retry(); }}>Try again</button></div>}
      {screen === "landing" ? <Landing onStart={() => openWizard()} onSample={() => openWizard(true)} onLearn={openLearn} /> : screen === "learn" ? <><Learn slug={learnSlug} onStart={() => openWizard()} onSample={() => openWizard(true)} /><Footer /></> : screen === "wizard" ? <Onboarding input={input} setInput={update} errors={errors} plan={calculation.plan} onScenario={selectScenario} onGenerate={() => { void generate(); }} onHome={home} saved={saved} onSave={savePlan} onLoad={loadPlan} onDelete={id => persist(saved.filter(item => item.id !== id))} /> : calculation.plan ? <PlanView input={input} effectiveInput={effectiveInput} plan={calculation.plan} errors={errors} fuelDelta={fuelDelta} setFuelDelta={setFuelDelta} onAdjust={() => { setWhatIf(null); navigate("wizard"); }} onSave={savePlan} saved={saved} onLoad={loadPlan} onDelete={id => persist(saved.filter(item => item.id !== id))} setInput={update} generatedLang={generatedLang} generationState={generationState} generationMessage={generationMessage} rendererError={rendererError} apiUrl={apiUrl} whatIf={whatIf} onWhatIf={preset => { void runWhatIf(preset); }} onKeepWhatIf={keepWhatIf} onCloseWhatIf={() => { whatIfSequence.current += 1; setWhatIf(null); }} onUseFuelPrice={useFuelPrice} onRendererError={() => { setRendererError(true); setGenerationState("degraded"); setGenerationMessage("The generated UI could not be rendered. Your local plan remains below."); }} /> : <section className="plan plan-error wrap" role="alert"><h1>Let’s check your answers.</h1><p>{calculation.error}</p><ul>{Object.values(errors).map(error => <li key={error}>{error}</li>)}</ul><button className="text-link" onClick={() => navigate("wizard")}>Review answers</button></section>}
    </main>
  </div>;
}
