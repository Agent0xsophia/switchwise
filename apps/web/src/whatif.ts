import { clone, money } from "./plans";
import { fuelSources } from "./reference";
import type { PlanInputRaw } from "@switchwise/engine";

/** One-tap changes a user can test against their own plan. Each returns a full, valid input. */
export type WhatIfKey = "fuel_up" | "outage_up" | "freezer" | "diesel";
export type WhatIfPreset = { key: WhatIfKey; label: string; title: string; apply: (input: PlanInputRaw) => PlanInputRaw };

const diesel = fuelSources.find(row => row.fuel === "diesel");

export const whatIfPresets: WhatIfPreset[] = [
  {
    key: "fuel_up", label: "Fuel goes up 20%", title: "Fuel up 20 percent",
    apply: input => {
      const next = clone(input);
      if (next.generator) next.generator.fuelPriceKoboPerLitre = Math.round(next.generator.fuelPriceKoboPerLitre * 1.2 / 100) * 100;
      return next;
    },
  },
  {
    key: "outage_up", label: "Four more hours without light", title: "Four more hours without light",
    apply: input => ({ ...clone(input), outageHoursPerDay: Math.min(24, input.outageHoursPerDay + 4) }),
  },
  {
    key: "freezer", label: "Add a chest freezer", title: "One more chest freezer",
    apply: input => {
      const next = clone(input);
      next.appliances = [...next.appliances, { id: `whatif-freezer-${Date.now().toString(36)}`, name: "Chest freezer", watts: 150, hoursPerDay: 10, quantity: 1, priority: 1 as const, flexible: false, inductive: true }].slice(0, 60);
      return next;
    },
  },
  {
    key: "diesel", label: "Run on diesel instead", title: "Switching the generator to diesel",
    apply: input => {
      const next = clone(input);
      if (next.generator && diesel) {
        next.generator.fuel = "diesel";
        next.generator.fuelPriceKoboPerLitre = diesel.priceKoboPerLitre;
        next.generator.fuelPriceLowKoboPerLitre = undefined;
        next.generator.fuelPriceHighKoboPerLitre = undefined;
        next.generator.fuelSourceId = diesel.id;
      }
      return next;
    },
  },
];

/** Only show a chip when it would actually change this plan. */
export function availableWhatIfs(input: PlanInputRaw): WhatIfPreset[] {
  return whatIfPresets.filter(preset => {
    if (preset.key === "diesel") return input.generator?.fuel === "petrol";
    if (preset.key === "freezer") return input.appliances.length < 60;
    if (preset.key === "outage_up") return input.outageHoursPerDay < 24;
    return !!input.generator;
  });
}

/** Plain change summary for the native fallback line under a generated what-if screen. */
export function changeSummary(key: WhatIfKey, input: PlanInputRaw, beforeTotal: number, afterTotal: number): string {
  const diff = afterTotal - beforeTotal;
  const word = diff === 0 ? "the same" : diff > 0 ? `${money(diff)} more` : `${money(-diff)} less`;
  const preset = whatIfPresets.find(item => item.key === key);
  return `${preset?.label ?? "Change"}: ${money(beforeTotal)} now, ${money(afterTotal)} with the change, ${word} a month.`;
}
