import { z } from "zod";

/**
 * Switchwise engine contracts.
 * Money is ALWAYS integer kobo (₦1 = 100 kobo). Energy is handled in integer watt-hours internally.
 * Every number that reaches the UI carries evidence: value, unit, optional low/high range,
 * assumptions, sources and the formula that produced it.
 */

export const BandSchema = z.enum(["A", "B", "C", "D", "E"]);
export type Band = z.infer<typeof BandSchema>;

export const PrioritySchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
/** 1 = critical (fridge, cold chain, router), 2 = important, 3 = flexible / deferrable. */

export const ApplianceSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(60),
  watts: z.number().positive().max(20_000),
  hoursPerDay: z.number().min(0.05).max(24),
  quantity: z.number().int().min(1).max(200),
  priority: PrioritySchema,
  /** Can run later, e.g. iron, pumping, washing machine. */
  flexible: z.boolean(),
  /** Motor / compressor: draws a start surge. */
  inductive: z.boolean(),
});
export type Appliance = z.infer<typeof ApplianceSchema>;

export const GeneratorSchema = z.object({
  kva: z.number().positive().max(2000),
  fuel: z.enum(["petrol", "diesel"]),
  fuelPriceKoboPerLitre: z.number().int().positive(),
  fuelPriceLowKoboPerLitre: z.number().int().positive().optional(),
  fuelPriceHighKoboPerLitre: z.number().int().positive().optional(),
  fuelSourceId: z.string().optional(),
  litresPerKWh: z.number().positive().max(5),
  litresPerKWhLow: z.number().positive().max(5).optional(),
  litresPerKWhHigh: z.number().positive().max(5).optional(),
  /** True when litres/kWh was not measured by the user. */
  assumed: z.boolean().default(true),
  powerFactor: z.number().min(0.5).max(1).default(0.8),
  sizingMargin: z.number().min(1).max(2).default(1.25),
});
export type GeneratorInput = z.infer<typeof GeneratorSchema>;

export const BatterySchema = z.object({
  capacityKWh: z.number().positive().max(1000).optional(),
  dod: z.number().min(0.2).max(0.95).default(0.8),
  efficiency: z.number().min(0.5).max(1).default(0.85),
});

export const SolarSchema = z.object({
  kWp: z.number().positive().max(1000),
  specificYieldKWhPerKWpDay: z.number().positive().max(8),
  specificYieldLow: z.number().positive().max(8).optional(),
  specificYieldHigh: z.number().positive().max(8).optional(),
  capexKobo: z.number().int().nonnegative(),
  yieldSourceId: z.string().optional(),
});

export const HouseholdSchema = z.object({
  name: z.string().max(60).optional(),
  country: z.literal("NG"),
  state: z.string().min(2).max(40),
  city: z.string().min(2).max(40),
  disCo: z.string().min(2).max(40),
  band: BandSchema,
  /** Kobo per kWh. When null the tariff table row (by DisCo + band) is used; if none, status is needs_input. */
  tariffKoboPerKWh: z.number().int().positive().nullable(),
  tariffSourceId: z.string().nullable().default(null),
  fixedChargeKobo: z.number().int().nonnegative().nullable().default(null),
});

export const PlanInputSchema = z.object({
  household: HouseholdSchema,
  appliances: z.array(ApplianceSchema).min(1).max(60),
  outageHoursPerDay: z.number().min(0).max(24),
  /** Hour (0-23) when the outage starts. Default 8. */
  outageStartHour: z.number().int().min(0).max(23).default(8),
  diversityFactor: z.number().min(0.1).max(1).default(0.6),
  generator: GeneratorSchema.optional(),
  battery: BatterySchema.optional(),
  solar: SolarSchema.optional(),
  baselineSpendKoboPerMonth: z.number().int().nonnegative().optional(),
});
export type PlanInput = z.infer<typeof PlanInputSchema>;
/** Input as accepted before defaults are applied. */
export type PlanInputRaw = z.input<typeof PlanInputSchema>;

export interface SourceRef {
  id: string;
  title: string;
  url: string;
  date: string; // ISO date the value was published/observed
  publisher: string;
}

export interface Evidence {
  value: number;
  unit: string;
  low?: number;
  high?: number;
  assumptions: string[];
  sources: SourceRef[];
  formula?: string;
}

export interface Slot {
  hour: number;
  grid: boolean;
  loadKW: number;
  items: string[];
}

export interface GeneratorSizing {
  requiredKVA: number;
  surgeKVA: number;
  currentKVA: number | null;
  verdict: "too_small" | "about_right" | "oversized" | "unknown";
  powerFactor: number;
  margin: number;
  formula: string;
}

export interface PlanResult {
  status: "ok" | "needs_input";
  missing: string[];
  demand: {
    dailyKWh: number;
    peakKW: number;
    perApplianceKWh: { id: string; name: string; kWh: number }[];
    diversityFactor: number;
  };
  outage: { hoursPerDay: number; startHour: number; energyKWhPerDay: number; gridEnergyKWhPerDay: number };
  grid: {
    tariffKoboPerKWh: number;
    energyMonthKWh: number;
    energyCostMonthKobo: number;
    fixedChargeKobo: number;
    totalMonthKobo: number;
    costPerDayKobo: number;
    sourceId: string | null;
  } | null;
  generator: {
    fuel: "petrol" | "diesel";
    litresPerKWh: number;
    priceKoboPerLitre: number;
    energyMonthKWh: number;
    litresPerMonth: number;
    spendMonthKobo: number;
    spendMonthLowKobo: number;
    spendMonthHighKobo: number;
    costPerKWhKobo: number;
    assumedConsumption: boolean;
    sizing: GeneratorSizing;
    sourceId: string | null;
  } | null;
  battery: {
    criticalKW: number;
    inverterKW: number;
    sizes: { hours: number; capacityKWh: number }[];
    dod: number;
    efficiency: number;
  } | null;
  solar: {
    kWp: number;
    yieldPerDayKWh: number;
    savingMonthKobo: number;
    savingMonthLowKobo: number;
    savingMonthHighKobo: number;
    capexKobo: number;
    paybackMonths: number | null;
    paybackMonthsLow: number | null;
    paybackMonthsHigh: number | null;
    replaces: string;
  } | null;
  savings: { baselineMonthKobo: number; planMonthKobo: number; savingMonthKobo: number; needsBaseline: boolean } ;
  schedule: Slot[];
  warnings: string[];
  assumptions: string[];
  sources: SourceRef[];
  engineVersion: string;
  /** Set of numbers (kobo or kWh) the UI/AI layer is allowed to show. Strings, canonical to 2 decimals. */
  allowedNumbers: string[];
}
