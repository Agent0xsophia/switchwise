import { config } from "./config.js";

type CacheValue = { until: number; value: LiveSignal };
const cache = new Map<string, CacheValue>();

export interface LiveHeadline { title: string; url: string; source?: string; publishedAt?: string }
/** A naira-per-litre figure written in a headline. It is a quote from the news, never a price we invent. */
export interface FuelPriceMention { priceKoboPerLitre: number; quote: string; title: string; url: string; publishedAt?: string }
export interface LiveSignal {
  status: "ok" | "unavailable";
  query: string;
  headlines: LiveHeadline[];
  priceMention?: FuelPriceMention;
  checkedAt: string;
  costUsd?: number;
  reason?: string;
}

const LITRE_CONTEXT = /(per\s*l(?:itre|iter)|a\s*l(?:itre|iter)|\/\s*l(?:itre|iter)?\b|naira\s*(?:per|a)?\s*l(?:itre|iter))/i;

/**
 * Finds a price per litre written in news text, e.g. "petrol now ₦1,150 per litre" or "N1,200/litre".
 * Only figures written next to a litre unit are accepted. Pure and tested; it never guesses a price.
 */
export function extractFuelPrices(texts: string[]): { priceKoboPerLitre: number; phrase: string }[] {
  const found: { priceKoboPerLitre: number; phrase: string }[] = [];
  for (const raw of texts) {
    const text = String(raw || "");
    if (!LITRE_CONTEXT.test(text)) continue;
    for (const match of text.matchAll(/(?:₦|NGN|\bN)?\s*([\d]{1,2}(?:,\d{3})+|\d{3,5}(?:\.\d{1,2})?)\s*(?:naira\s*)?(per\s*l(?:itre|iter)|a\s*l(?:itre|iter)|\/\s*l(?:itre|iter)?\b|naira\s*(?:per|a)?\s*l(?:itre|iter))/gi)) {
      const naira = Number(match[1]!.replace(/,/g, ""));
      if (!Number.isFinite(naira) || naira < 500 || naira > 10_000) continue;
      found.push({ priceKoboPerLitre: Math.round(naira * 100), phrase: match[0].replace(/\s+/g, " ").trim() });
    }
  }
  return found;
}

const SOCIAL_HOSTS = new Set(["facebook.com", "m.facebook.com", "x.com", "twitter.com", "instagram.com", "tiktok.com"]);

/** Chooses one price to suggest from the shown news. Exported for tests. */
export function pickPriceMention(results: any[]): FuelPriceMention | undefined {
  const counts = new Map<number, { mention: FuelPriceMention; count: number }>();
  for (const item of results) {
    if (typeof item?.url !== "string") continue;
    const host = hostOf(item.url);
    if (host && SOCIAL_HOSTS.has(host)) continue;
    const mentions = extractFuelPrices([item.title ?? "", item.content ?? ""]);
    if (!mentions.length) continue;
    const publishedAt = typeof item.published_date === "string" ? new Date(item.published_date).toISOString() : typeof item.publishedDate === "string" ? item.publishedDate : undefined;
    for (const mention of mentions) {
      const entry = counts.get(mention.priceKoboPerLitre);
      const candidate: FuelPriceMention = { priceKoboPerLitre: mention.priceKoboPerLitre, quote: mention.phrase, title: String(item.title ?? "").slice(0, 160), url: item.url, publishedAt };
      if (!entry) counts.set(mention.priceKoboPerLitre, { mention: candidate, count: 1 });
      else {
        entry.count += 1;
        if (publishedAt && (!entry.mention.publishedAt || Date.parse(publishedAt) > Date.parse(entry.mention.publishedAt))) entry.mention = candidate;
      }
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)[0]?.mention;
}

/**
 * Approved, reviewed endpoint mappings. Each entry was inspected with the free Monid /v1/inspect
 * call and given a fixed input built only from the city string. No discovered endpoint is run dynamically.
 */
const approved = [
  { provider: "tavily", endpoint: "/search", maxCost: 0.008, input: (q: string) => ({ body: { query: q, topic: "news", time_range: "week", max_results: 5, include_published_date: true } }) },
  { provider: "exa", endpoint: "/search/lite", maxCost: 0.004, input: (q: string) => ({ body: { query: q, category: "news", numResults: 5 } }) },
] as const;

async function call(path: string, body: unknown, timeout = 20_000): Promise<{ status: number; json: any }> {
  const response = await fetch(`https://api.monid.ai${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.monidApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  const json: any = await response.json().catch(() => ({}));
  if (!response.ok && response.status !== 202) throw new Error(json.message ?? `Monid ${response.status}`);
  return { status: response.status, json };
}

function hostOf(url: string): string | undefined {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return undefined; }
}

/**
 * Read-only news signal from Monid. It is shown beside the plan as context and never used in the
 * cost calculation, so a headline can never change a naira figure.
 */
export async function fuelNewsSignal(city: string, fuel: "petrol" | "diesel" = "petrol"): Promise<LiveSignal> {
  const place = city.trim().slice(0, 40) || "Nigeria";
  const query = `${fuel} price ${place} Nigeria this week`;
  const cached = cache.get(query);
  if (cached && cached.until > Date.now()) return cached.value;
  if (!config.monidApiKey) return { status: "unavailable", query, headlines: [], checkedAt: new Date().toISOString(), reason: "Monid is not configured" };
  let lastReason = "Live lookup unavailable";
  for (const tool of approved) {
    try {
      const run = await call("/v1/run", { provider: tool.provider, endpoint: tool.endpoint, maxCost: tool.maxCost, input: tool.input(query) });
      const output = run.json.output ?? run.json.providerResponse?.body ?? {};
      const results: any[] = Array.isArray(output.results) ? output.results : [];
      const headlines: LiveHeadline[] = results
        .filter(item => typeof item?.url === "string" && typeof item?.title === "string")
        .slice(0, 3)
        .map(item => ({ title: String(item.title).slice(0, 160), url: item.url, source: hostOf(item.url), publishedAt: typeof item.published_date === "string" ? new Date(item.published_date).toISOString() : typeof item.publishedDate === "string" ? item.publishedDate : undefined }));
      // The price mention comes only from the news text we show. Social posts are skipped, and when
      // several stories name a price the most common one wins (newest story breaks a tie).
      const priceMention = pickPriceMention(results.slice(0, 8));
      const cost = Number(run.json.billing?.reportedCost?.value ?? 0) / 1_000_000;
      if (headlines.length) {
        // One extra, still read-only lookup with a "per litre" wording when the first query named no
        // price. Prices are read from those story titles and snippets too, never invented.
        let finalHeadlines = headlines;
        let finalMention = priceMention;
        if (!priceMention) {
          try {
            const second = await call("/v1/run", { provider: tool.provider, endpoint: tool.endpoint, maxCost: tool.maxCost, input: tool.input(`${fuel} price ${place} naira per litre`) });
            const secondOutput = second.json.output ?? second.json.providerResponse?.body ?? {};
            const secondResults: any[] = Array.isArray(secondOutput.results) ? secondOutput.results : [];
            const seen = new Set(results.map(item => item?.url));
            const more = secondResults
              .filter(item => typeof item?.url === "string" && typeof item?.title === "string" && !seen.has(item.url) && !SOCIAL_HOSTS.has(hostOf(item.url) ?? ""))
              .slice(0, 3 - finalHeadlines.length)
              .map(item => ({ title: String(item.title).slice(0, 160), url: item.url, source: hostOf(item.url), publishedAt: typeof item.published_date === "string" ? new Date(item.published_date).toISOString() : typeof item.publishedDate === "string" ? item.publishedDate : undefined }));
            finalHeadlines = [...finalHeadlines, ...more].slice(0, 3);
            finalMention = pickPriceMention(secondResults.slice(0, 8));
          } catch { /* the first result stands */ }
        }
        const value: LiveSignal = { status: "ok", query, headlines, priceMention, checkedAt: new Date().toISOString(), costUsd: Number.isFinite(cost) ? cost : undefined };
        value.headlines = finalHeadlines; value.priceMention = finalMention;
        cache.set(query, { value, until: Date.now() + 6 * 60 * 60_000 });
        return value;
      }
      lastReason = "No recent news found";
    } catch (error) {
      lastReason = error instanceof Error ? error.message : "Live lookup unavailable";
    }
  }
  const value: LiveSignal = { status: "unavailable", query, headlines: [], checkedAt: new Date().toISOString(), reason: lastReason };
  cache.set(query, { value, until: Date.now() + 10 * 60_000 });
  return value;
}
