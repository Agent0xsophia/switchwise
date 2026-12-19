import type { PlanResult } from "@switchwise/engine";

/**
 * Deterministic validation of generated OpenUI Lang (spec F22 / test section 12).
 * 1. Only components in our library may be used.
 * 2. Every number the model writes must already exist in the engine result
 *    (value, low, high, 1-decimal rounding or percentage forms) — otherwise the output is rejected
 *    and the deterministic fallback screen is used.
 */
export const ALLOWED_COMPONENTS = new Set(["Stack", "Card", "Text", "Stat", "Alert", "Progress", "Timeline", "Table", "Button"]);

/** Numbers the UI may legitimately derive for display: percentages 0-100 and hours of the day. */
function isDerivedSafe(token: string): boolean {
  const n = Number(token);
  if (!Number.isFinite(n)) return false;
  if (Number.isInteger(n) && n >= 0 && n <= 100) return true; // Progress %, hours, counts
  return false;
}

function canonical(n: number): string[] {
  // Kobo fields may be displayed in whole naira (kobo / 100) or with decimals; all are pure conversions.
  return [String(n), n.toFixed(1), n.toFixed(2), (n / 100).toFixed(2), (n / 100).toFixed(0), String(Math.round(n / 100 * 10) / 10)];
}

export function allowedSet(result: PlanResult | PlanResult[], extras: number[] = []): Set<string> {
  const numbers: number[] = [];
  const walk = (value: unknown) => {
    if (typeof value === "number") numbers.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  for (const single of Array.isArray(result) ? result : [result]) walk({ ...single, engineVersion: undefined, allowedNumbers: undefined, schedule: undefined });
  // Engine-derived comparison figures (e.g. the naira difference between two engine results).
  extras.forEach((n) => { if (Number.isFinite(n)) numbers.push(n); });
  const set = new Set<string>();
  for (const n of numbers) canonical(n).forEach((c) => set.add(c));
  return set;
}

export interface ValidationResult {
  ok: boolean;
  reasons: string[];
}

export function validateLang(lang: string, result: PlanResult | PlanResult[], extras: number[] = []): ValidationResult {
  const reasons: string[] = [];
  if (!/(^|\n)\s*root\s*=/.test(lang)) reasons.push("missing root");
  // Component names used as calls: Identifier( . Text inside quoted strings is not code.
  const code = lang.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  for (const match of code.matchAll(/([A-Z][A-Za-z0-9]*)\s*\(/g)) {
    const name = match[1]!;
    if (!ALLOWED_COMPONENTS.has(name) && !name.startsWith("ToAssistant") && name !== "Action") reasons.push(`unknown component ${name}`);
  }
  // Markdown fences or prose outside components are not allowed.
  if (/```/.test(lang)) reasons.push("markdown fence");
  const allowed = allowedSet(result, extras);
  // Strip quoted strings' currency symbols but keep digits inside text (e.g. "3.60 kWh") and check them.
  // "₦50,000" must be read as 50000, not as 50 and 000.
  const normalized = lang.replace(/\d{1,3}(,\d{3})+(\.\d+)?/g, (grouped) => grouped.replace(/,/g, ""));
  for (const match of normalized.matchAll(/(-?\d+(?:\.\d+)?)(.{0,4})/g)) {
    const token = match[1]!;
    const after = match[2] ?? "";
    if (allowed.has(token) || allowed.has(token.replace(/^-/, ""))) continue;
    // Derived small numbers are allowed only with an explicit non-money unit.
    const hasUnit = /^\s*(%|kWh|kVA|kW|h\b|hrs?\b|:)/i.test(after);
    if (isDerivedSafe(token) && hasUnit) continue;
    const before = normalized.slice(Math.max(0, match.index - 12), match.index);
    if (/:\s*$/.test(before) && /^\d{1,2}$/.test(token)) continue; // clock minutes, e.g. 18:00
    const lineStart = normalized.lastIndexOf("\n", match.index) + 1;
    if (/Progress\([^)]*$/.test(normalized.slice(lineStart, match.index)) && isDerivedSafe(token)) continue;
    reasons.push(`number not from engine: ${token}`);
    if (reasons.length > 5) break;
  }
  return { ok: reasons.length === 0, reasons };
}
