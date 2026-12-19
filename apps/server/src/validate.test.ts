import { describe, expect, it } from "vitest";
import { calculatePlan } from "@switchwise/engine";
import { validateLang } from "./validate.js";

const result = calculatePlan({
  household: { country: "NG", state: "Lagos", city: "Lagos", disCo: "Eko", band: "B", tariffKoboPerKWh: 7150, tariffSourceId: "t", fixedChargeKobo: 0 },
  appliances: [{ id: "f", name: "Fridge", watts: 150, hoursPerDay: 24, quantity: 1, priority: 1, flexible: false, inductive: true }],
  outageHoursPerDay: 4,
  generator: { kva: 3, fuel: "petrol", fuelPriceKoboPerLitre: 109400, litresPerKWh: 0.6, assumed: true },
});

describe("validateLang", () => {
  it("accepts a screen using only engine numbers and library components", () => {
    const lang = `a = Stat("Daily energy", "3.60 kWh", "reference")\nb = Alert("Surge", "Motors draw more at start-up", "caution")\nroot = Stack("normal", [Card("Today", "default", [a, b]), Button("Show money", @ToAssistant("Where is my money going"))])`;
    expect(validateLang(lang, result)).toEqual({ ok: true, reasons: [] });
  });

  it("rejects a tampered number", () => {
    const lang = `a = Stat("Monthly fuel", "₦50,000", "")\nroot = Stack("normal", [a])`;
    const verdict = validateLang(lang, result);
    expect(verdict.ok).toBe(false);
    expect(verdict.reasons.some((r) => r.includes("50000"))).toBe(true);
  });

  it("rejects unknown components and markdown", () => {
    const verdict = validateLang("root = Stack(\"normal\", [Chart(\"x\", [1])])\n```", result);
    expect(verdict.ok).toBe(false);
    expect(verdict.reasons).toContain("unknown component Chart");
  });

  it("allows clock times and Progress values but rejects a bare money figure", () => {
    const good = `t = Timeline("Day", [{time: "18:00", detail: "Outage starts"}])\np = Progress("Fuel budget used", 72, "")\nroot = Stack("normal", [t, p])`;
    expect(validateLang(good, result).ok).toBe(true);
    const bad = `root = Stack("normal", [Text("You pay ₦50", "strong")])`;
    expect(validateLang(bad, result).ok).toBe(false);
  });
});
