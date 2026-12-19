import { useState } from "react";
import { money } from "./plans";

type Headline = { title: string; url: string; source?: string; publishedAt?: string };
type PriceMention = { priceKoboPerLitre: number; quote: string; title: string; url: string; publishedAt?: string };
type Signal = { status: "ok" | "unavailable"; headlines: Headline[]; priceMention?: PriceMention; checkedAt: string; reason?: string };

const dateText = (value?: string) => value && !Number.isNaN(Date.parse(value))
  ? new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value))
  : "";

/**
 * Monid fuel price check. The engine never reads the news on its own: a price found in a
 * headline is only used after the user taps "Use this price", which updates their own input.
 */
export function LiveFuelNews({ city, fuel, apiUrl, onUsePrice, currentKobo, live = true }: { city: string; fuel: "petrol" | "diesel"; apiUrl: string; onUsePrice: (kobo: number) => void; currentKobo: number | null; live?: boolean }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [signal, setSignal] = useState<Signal | null>(null);
  const [message, setMessage] = useState("");
  const [applied, setApplied] = useState<string>("");
  const check = async () => {
    setState("loading"); setMessage(""); setApplied("");
    try {
      const response = await fetch(`${apiUrl}/api/tools/monid`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ city, fuel }) });
      if (!response.ok) throw new Error("The live lookup is unavailable right now.");
      const data = await response.json() as Signal;
      setSignal(data);
      if (data.status === "ok" && data.headlines.length) setState("done");
      else { setState("error"); setMessage(data.reason || "No recent fuel news found for this city."); }
    } catch (error) {
      setState("error"); setMessage(error instanceof Error ? error.message : "The live lookup failed.");
    }
  };
  const use = (mention: PriceMention) => {
    onUsePrice(mention.priceKoboPerLitre);
    setApplied(`Done. Your plan now uses ${money(mention.priceKoboPerLitre)} a litre from this story. Every number below is recalculated.`);
  };
  const mention = signal?.priceMention;
  const alreadySame = !!mention && currentKobo === mention.priceKoboPerLitre;
  return <div className="live-news">
    <div className="ln-head"><b>This week's {fuel} news</b><span className="tag">{live ? "Live · Monid" : "Monid"}</span></div>
    {!live && <p className="ln-none">Off in this public demo so no API key is spent. Run Switchwise locally with your own Monid key to search this week's news here.</p>}
    {live && state === "idle" && <><p>Search recent Nigerian {fuel}-price news for {city || "your city"}, and look for a price written per litre.</p><button type="button" className="btn ghost small" onClick={check}>Check {fuel} news</button></>}
    {live && state === "loading" && <p role="status" className="ln-loading"><span className="spinner" aria-hidden="true" />Looking up this week's {fuel} news…</p>}
    {live && state === "done" && signal && <>
      {mention ? <div className="ln-price">
        <p className="ln-price-k">Found in the news</p>
        <p className="ln-price-v"><b>{money(mention.priceKoboPerLitre)}</b><span> a litre · “{mention.quote}”</span></p>
        <p className="ln-price-s">{mention.title}{mention.publishedAt ? ` · ${dateText(mention.publishedAt)}` : ""}</p>
        {applied ? <p className="ln-applied" role="status">{applied}</p> : alreadySame ? <p className="annotation">This is already your plan's fuel price.</p> : <button type="button" className="btn primary small" onClick={() => use(mention)}>Use {money(mention.priceKoboPerLitre)} for my plan</button>}
      </div> : <p className="ln-none">No price per litre was written in this week's stories. Type your pump price in Adjust answers instead.</p>}
      <ul className="ln-list">{signal.headlines.map(item => <li key={item.url}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a><small>{[item.source, dateText(item.publishedAt)].filter(Boolean).join(" · ")}</small></li>)}</ul>
    </>}
    {live && state === "error" && <div role="status"><p className="ln-error">{message}</p><button type="button" className="text-link" onClick={check}>Try again</button></div>}
    {live && state === "done" && <button type="button" className="text-link ln-refresh" onClick={check}>Check again</button>}
    {live && <p className="ln-note">A news price is a quote from a story, not your station price. It is used only when you tap it.</p>}
  </div>;
}
