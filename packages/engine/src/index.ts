/** @switchwise/engine — pure, deterministic power-cost calculations. No I/O, network or model calls. */
export const ENGINE_VERSION = "0.1.0";
export { calculatePlan } from "./calculate.js";
export { PlanInputSchema, ApplianceSchema, GeneratorSchema, type Appliance, type Evidence, type GeneratorInput, type PlanInput, type PlanInputRaw, type PlanResult, type SourceRef } from "./types.js";
export { DAYS_PER_MONTH, SURGE_FACTOR, INVERTER_MARGIN, BATTERY_HOURS } from "./constants.js";
