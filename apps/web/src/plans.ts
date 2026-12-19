import { calculatePlan, type Appliance, type PlanInputRaw, type PlanResult } from "@switchwise/engine";

export const DAYS = 30.4;
export const money = (kobo: number): string => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(kobo / 100);
export const hour = (value: number): string => `${String(value).padStart(2, "0")}:00`;
export const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export type FieldErrors = Record<string, string>;
export function validatePlan(input: PlanInputRaw): FieldErrors {
  const errors: FieldErrors = {};
  const h = input.household;
  if (!h.name?.trim()) errors["household.name"] = "Give this plan a name.";
  else if (h.name.length > 60) errors["household.name"] = "Keep the name under 60 characters.";
  if (h.state.trim().length < 2) errors["household.state"] = "Enter a state (at least 2 characters).";
  if (h.city.trim().length < 2) errors["household.city"] = "Enter a city (at least 2 characters).";
  if (h.disCo.trim().length < 2) errors["household.disCo"] = "Choose a distribution company.";
  if (!["A", "B", "C", "D", "E"].includes(h.band)) errors["household.band"] = "Choose a valid band.";
  if (!Number.isFinite(h.tariffKoboPerKWh) || (h.tariffKoboPerKWh ?? 0) <= 0) errors["household.tariff"] = "Enter your tariff in NGN/kWh. It must be greater than zero.";
  if (h.fixedChargeKobo != null && (!Number.isFinite(h.fixedChargeKobo) || h.fixedChargeKobo < 0)) errors["household.fixedCharge"] = "The fixed charge cannot be negative.";
  if (!Number.isFinite(input.outageHoursPerDay) || input.outageHoursPerDay < 0 || input.outageHoursPerDay > 24) errors.outage = "Outage hours must be between 0 and 24.";
  if (!Number.isInteger(input.outageStartHour ?? 8) || (input.outageStartHour ?? 8) < 0 || (input.outageStartHour ?? 8) > 23) errors.start = "Choose an outage start hour.";
  if (!input.appliances.length || input.appliances.length > 60) errors.appliances = "Keep between 1 and 60 load types.";
  input.appliances.forEach((a: Appliance, index: number) => {
    const prefix = `appliances.${index}`;
    if (!a.name.trim() || a.name.length > 60) errors[`${prefix}.name`] = "Enter a load name (up to 60 characters).";
    if (!Number.isFinite(a.watts) || a.watts < 1 || a.watts > 20_000) errors[`${prefix}.watts`] = "Running watts must be between 1 and 20,000 W.";
    if (!Number.isFinite(a.hoursPerDay) || a.hoursPerDay < 0.05 || a.hoursPerDay > 24) errors[`${prefix}.hours`] = "Daily use must be between 0.05 and 24 hours.";
    if (!Number.isInteger(a.quantity) || a.quantity < 1 || a.quantity > 200) errors[`${prefix}.quantity`] = "Quantity must be a whole number from 1 to 200.";
    if (![1, 2, 3].includes(a.priority)) errors[`${prefix}.priority`] = "Choose priority 1, 2 or 3.";
  });
  const g = input.generator;
  if (g) {
    if (!Number.isFinite(g.kva) || g.kva <= 0 || g.kva > 2000) errors["generator.kva"] = "Generator size must be between 0.1 and 2,000 kVA.";
    if (!Number.isInteger(g.fuelPriceKoboPerLitre) || g.fuelPriceKoboPerLitre <= 0) errors["generator.fuel"] = "Enter a pump price greater than zero (NGN/L).";
    if (!Number.isFinite(g.litresPerKWh) || g.litresPerKWh <= 0 || g.litresPerKWh > 5) errors["generator.consumption"] = "Fuel use must be between 0.01 and 5 L/kWh.";
    [g.fuelPriceLowKoboPerLitre, g.fuelPriceHighKoboPerLitre, g.litresPerKWhLow, g.litresPerKWhHigh].forEach(value => {
      if (value != null && (!Number.isFinite(value) || value <= 0 || value > 500000)) errors["generator.range"] = "Keep fuel range inputs positive and reasonable.";
    });
  }
  if (input.battery && (!Number.isFinite(input.battery.dod ?? 0.8) || (input.battery.dod ?? 0.8) < 0.2 || (input.battery.dod ?? 0.8) > 0.95 || !Number.isFinite(input.battery.efficiency ?? 0.85) || (input.battery.efficiency ?? 0.85) < 0.5 || (input.battery.efficiency ?? 0.85) > 1)) errors.battery = "Use 20–95% depth of discharge and 50–100% efficiency.";
  const s = input.solar;
  if (s) {
    if (!Number.isFinite(s.kWp) || s.kWp <= 0 || s.kWp > 1000) errors["solar.kWp"] = "Solar kWp must be between 0.1 and 1,000.";
    if (!Number.isFinite(s.capexKobo) || s.capexKobo < 0) errors["solar.capex"] = "System cost cannot be negative.";
    if (!Number.isFinite(s.specificYieldKWhPerKWpDay) || s.specificYieldKWhPerKWpDay <= 0 || s.specificYieldKWhPerKWpDay > 8) errors["solar.yield"] = "Expected yield must be between 0.1 and 8 kWh/kWp/day.";
    [s.specificYieldLow, s.specificYieldHigh].forEach(value => {
      if (value != null && (!Number.isFinite(value) || value <= 0 || value > 8)) errors["solar.range"] = "Yield range must stay between 0.1 and 8 kWh/kWp/day.";
    });
  }
  return errors;
}
export function safePlan(input: PlanInputRaw): PlanResult {
  try { return calculatePlan(input); }
  catch (error) { throw new Error(error instanceof Error ? `Check your inputs: ${error.message}` : "Check your inputs before calculating a plan."); }
}

export type ComparisonRow = { name: string; generator: number | null; grid: number | null; total: number | null; verdict: string; change: number | null; note: string };
export function modelledComparison(input: PlanInputRaw, current: PlanResult): ComparisonRow[] {
  const start = current.generator?.spendMonthKobo ?? 0;
  const grid = current.grid?.totalMonthKobo ?? null;
  const row = (name: string, p: PlanResult, note: string, adjustedFuel?: number): ComparisonRow => {
    const gen = p.generator ? adjustedFuel ?? p.generator.spendMonthKobo : null;
    const monthlyGrid = p.grid?.totalMonthKobo ?? null;
    const total = gen === null || monthlyGrid === null ? null : gen + monthlyGrid;
    return { name, generator: gen, grid: monthlyGrid, total, verdict: verdictLabel(p.generator?.sizing.verdict), change: total === null || !current.generator || !current.grid ? null : total - start - (grid ?? 0), note };
  };
  const flexibleShare = current.demand.dailyKWh > 0 ? input.appliances.filter(a => a.flexible).reduce((sum, a) => sum + a.watts * a.hoursPerDay * a.quantity / 1000, 0) / current.demand.dailyKWh : 0;
  const moved = safePlan({ ...input, appliances: input.appliances.map(a => ({ ...a, flexible: a.flexible })) });
  const movedFuel = Math.round(start * (1 - Math.min(1, Math.max(0, flexibleShare))));
  const bigger = input.generator ? safePlan({ ...input, generator: { ...input.generator, kva: input.generator.kva * 1.5 } }) : current;
  const solar = input.solar ? safePlan(input) : current;
  const solarFuel = solar.solar ? Math.max(0, start - solar.solar.savingMonthKobo) : null;
  const solarGrid = solar.solar && solar.grid ? solar.grid.totalMonthKobo + (solar.generator ? 0 : -solar.solar.savingMonthKobo) : null;
  const solarTotal = solar.solar && solarGrid !== null ? solarGrid + (solarFuel ?? 0) : null;
  const rows = [
    row("Current plan", current, "Your tariff, fuel, loads and owned generator."),
    row("Move flexible loads to grid hours", moved, "Modelled fuel reduction; no new grid connection or tariff is assumed.", movedFuel),
    { name: "Add solar", generator: solar.solar ? solarFuel : null, grid: solar.solar ? solarGrid : null, total: solar.solar ? solarTotal : null, verdict: solar.solar ? "Solar modelled" : "Enter solar inputs", change: solar.solar && solarTotal !== null ? solarTotal - start - (grid ?? 0) : null, note: "Engine estimate; solar output and battery dispatch need a site design." },
    row("Bigger generator (+50%)", bigger, "Sizing-only comparison; the same energy and fuel consumption are assumed."),
  ];
  return rows;
}
export function verdictLabel(verdict: string | undefined): string {
  return verdict === "too_small" ? "May be too small" : verdict === "oversized" ? "Extra headroom" : verdict === "about_right" ? "Reasonable fit" : "Needs input";
}
