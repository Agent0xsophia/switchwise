import type { Appliance, PlanInputRaw } from "@switchwise/engine";

export type ScenarioKey = "amaka" | "musa" | "chinwe";
export type Scenario = { label: string; note: string; input: PlanInputRaw };
export type ApplianceGroup = "Household" | "Shop" | "Clinic";
export type AppliancePreset = Appliance & { group: ApplianceGroup; hours: number; quantity: number };

const appliance = (id: string, name: string, watts: number, hours: number, group: ApplianceGroup, priority: 1 | 2 | 3, quantity = 1, flexible = false, inductive = false): AppliancePreset => ({
  id, name, watts, hours, hoursPerDay: hours, group, priority, quantity, flexible, inductive,
});
export const applianceLibrary: AppliancePreset[] = [
  appliance("fridge", "Fridge", 150, 12, "Household", 1, 1, false, true),
  appliance("chest-freezer", "Chest freezer", 180, 12, "Household", 1, 1, false, true),
  appliance("standing-fan", "Standing fan", 75, 8, "Household", 2, 2),
  appliance("ceiling-fan", "Ceiling fan", 60, 8, "Household", 2, 2),
  appliance("tv-55", "TV 55", 100, 5, "Household", 2),
  appliance("decoder", "Decoder", 20, 5, "Household", 2),
  appliance("router", "Wi‑Fi router", 15, 18, "Household", 1),
  appliance("led-bulb", "LED bulb", 9, 6, "Household", 1, 6),
  appliance("iron", "Iron", 1200, 0.5, "Household", 3, 1, true),
  appliance("blender", "Blender", 500, 0.1, "Household", 3, 1, true),
  appliance("pump-05hp", "Water pump 0.5 HP", 500, 0.5, "Household", 2, 1, true, true),
  appliance("pump-1hp", "Water pump 1 HP", 900, 0.5, "Household", 2, 1, true, true),
  appliance("ac-1hp", "AC 1 HP", 900, 6, "Household", 2, 1, false, true),
  appliance("ac-15hp", "AC 1.5 HP", 1300, 6, "Household", 2, 1, false, true),
  appliance("laptop", "Laptop", 65, 8, "Household", 2),
  appliance("phone-charger", "Phone charger", 10, 3, "Household", 2, 1),
  appliance("washing-machine", "Washing machine", 500, 1, "Household", 3, 1, true, true),
  appliance("shop-freezer", "Shop display freezer", 300, 12, "Shop", 1, 1, false, true),
  appliance("cold-room", "Cold room compressor", 1500, 12, "Shop", 1, 1, false, true),
  appliance("cctv-camera", "CCTV camera + PoE", 8, 24, "Shop", 1, 4),
  appliance("cctv-nvr", "CCTV NVR + PoE", 40, 24, "Shop", 1),
  appliance("pos", "POS terminal", 10, 10, "Shop", 2),
  appliance("clinic-fridge", "Clinic vaccine fridge", 200, 12, "Clinic", 1, 1, false, true),
  appliance("microwave", "Microwave", 1200, 0.1, "Clinic", 3),
  appliance("kettle", "Electric kettle", 2000, 0.2, "Clinic", 3, 1, true),
  appliance("desktop-pc", "Desktop PC", 200, 8, "Clinic", 2),
  appliance("printer", "Printer (printing)", 400, 0.1, "Clinic", 3),
];
const baseGenerator = {
  kva: 3.5, fuel: "petrol" as const,
  fuelPriceKoboPerLitre: 109400, fuelPriceLowKoboPerLitre: 103930, fuelPriceHighKoboPerLitre: 114870,
  fuelSourceId: "dailyfuels-pms-ng-2026-12-18",
  litresPerKWh: 0.55, litresPerKWhLow: 0.48, litresPerKWhHigh: 0.65,
  assumed: true, powerFactor: 0.8, sizingMargin: 1.25,
};
const makeInput = (overrides: Partial<PlanInputRaw>): PlanInputRaw => ({
  household: { name: "Amaka", country: "NG", state: "Lagos", city: "Lagos", disCo: "Eko Electricity", band: "B", tariffKoboPerKWh: 7150, tariffSourceId: "Your input — Amaka sample tariff", fixedChargeKobo: 0 },
  appliances: ["fridge", "standing-fan", "led-bulb", "tv-55", "decoder", "router"].map(id => applianceLibrary.find(item => item.id === id)!),
  outageHoursPerDay: 6, outageStartHour: 18, diversityFactor: 0.6, generator: { ...baseGenerator },
  battery: { dod: 0.8, efficiency: 0.85 },
  solar: { kWp: 2, specificYieldKWhPerKWpDay: 3.8, specificYieldLow: 3.5, specificYieldHigh: 4.1, capexKobo: 220000000, yieldSourceId: "Planning assumption — Lagos 3.8 kWh/kWp/day; not PVGIS" },
  ...overrides,
});
export const scenarios: Record<ScenarioKey, Scenario> = {
  amaka: { label: "Amaka", note: "Lagos home · essential loads · Eko B", input: makeInput({}) },
  musa: { label: "Musa", note: "Kano shop · refrigeration · diesel", input: makeInput({
    household: { name: "Musa", country: "NG", state: "Kano", city: "Kano", disCo: "Kano KEDCO", band: "B", tariffKoboPerKWh: 7150, tariffSourceId: "kano-b-2026-12-18", fixedChargeKobo: null },
    appliances: ["shop-freezer", "chest-freezer", "standing-fan", "led-bulb", "router", "cctv-camera", "cctv-nvr", "pos"].map(id => applianceLibrary.find(item => item.id === id)!),
    outageHoursPerDay: 4, outageStartHour: 12,
    generator: { ...baseGenerator, kva: 5, fuel: "diesel", fuelPriceKoboPerLitre: 146800, fuelPriceLowKoboPerLitre: 139460, fuelPriceHighKoboPerLitre: 154140, litresPerKWh: 0.35, litresPerKWhLow: 0.3, litresPerKWhHigh: 0.4, fuelSourceId: "dailyfuels-ago-ng-2026-12-18" },
    solar: { kWp: 3, specificYieldKWhPerKWpDay: 4.7, specificYieldLow: 4.4, specificYieldHigh: 5, capexKobo: 300000000, yieldSourceId: "Planning assumption — Kano 4.7 kWh/kWp/day; not PVGIS" },
  }) },
  chinwe: { label: "Chinwe", note: "Port Harcourt clinic · cold chain", input: makeInput({
    household: { name: "Chinwe", country: "NG", state: "Rivers", city: "Port Harcourt", disCo: "Port Harcourt PHED", band: "A", tariffKoboPerKWh: 20950, tariffSourceId: "phed-a-2026-12-18", fixedChargeKobo: null },
    appliances: ["clinic-fridge", "chest-freezer", "led-bulb", "standing-fan", "router", "phone-charger"].map(id => applianceLibrary.find(item => item.id === id)!),
    outageHoursPerDay: 8, outageStartHour: 16,
    generator: { ...baseGenerator, kva: 5, litresPerKWh: 0.6, litresPerKWhLow: 0.5, litresPerKWhHigh: 0.7 },
    solar: { kWp: 3, specificYieldKWhPerKWpDay: 4, specificYieldLow: 3.7, specificYieldHigh: 4.3, capexKobo: 320000000, yieldSourceId: "Planning assumption — Port Harcourt 4.0 kWh/kWp/day; not PVGIS" },
  }) },
};
