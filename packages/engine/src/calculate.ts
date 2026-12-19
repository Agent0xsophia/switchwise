import { BATTERY_HOURS, DAYS_PER_MONTH, INVERTER_MARGIN, SURGE_FACTOR } from "./constants.js";
import { PlanInputSchema, type Appliance, type PlanInputRaw, type PlanResult, type Slot } from "./types.js";

const round = (value: number, digits = 2): number => {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};
const whole = (value: number): number => Math.round(value);
const kWh = (watts: number, hours: number, quantity: number) => (watts * hours * quantity) / 1000;

function concurrentWatts(appliances: Appliance[], startHour: number, outageHours: number): number {
  // During an outage: all non-flexible loads are considered available. Flexible loads move to grid hours.
  // Peak uses the same conservative schedule assumption before the user customizes appliance hours.
  void startHour; void outageHours;
  return appliances.filter((item) => !item.flexible).reduce((total, item) => total + item.watts * item.quantity, 0);
}

function buildSchedule(appliances: Appliance[], outageStart: number, outageHours: number): Slot[] {
  const outage = new Set(Array.from({ length: Math.round(outageHours) }, (_, i) => (outageStart + i) % 24));
  return Array.from({ length: 24 }, (_, hour) => {
    const grid = !outage.has(hour);
    const items = appliances.filter((item) => {
      if (item.flexible) return grid && hour === ((outageStart + outageHours + 1) % 24);
      if (item.hoursPerDay >= 20) return true;
      // Simple, deterministic distribution around waking hours. This gets replaced only by explicit user edits.
      const activeStart = item.priority === 1 ? 6 : 8;
      return hour >= activeStart && hour < Math.min(24, activeStart + Math.ceil(item.hoursPerDay));
    });
    const loadKW = items.reduce((sum, item) => sum + item.watts * item.quantity, 0) / 1000;
    return { hour, grid, loadKW: round(loadKW), items: items.map((item) => item.name) };
  });
}

/** Pure deterministic calculator. Same valid input always returns byte-equivalent numerical results. */
export function calculatePlan(rawInput: PlanInputRaw): PlanResult {
  const input = PlanInputSchema.parse(rawInput);
  const applianceEnergy = input.appliances.map((item) => ({ id: item.id, name: item.name, kWh: round(kWh(item.watts, item.hoursPerDay, item.quantity), 3) }));
  const dailyKWh = round(applianceEnergy.reduce((total, item) => total + item.kWh, 0), 3);
  const simultaneousWatts = concurrentWatts(input.appliances, input.outageStartHour, input.outageHoursPerDay);
  const peakKW = round((simultaneousWatts * input.diversityFactor) / 1000, 3);
  const outageFraction = input.outageHoursPerDay / 24;
  const outageEnergy = round(dailyKWh * outageFraction, 3);
  const gridEnergy = round(dailyKWh - outageEnergy, 3);
  const schedule = buildSchedule(input.appliances, input.outageStartHour, input.outageHoursPerDay);
  const warnings: string[] = [];
  const assumptions = [
    `Diversity factor is ${input.diversityFactor}; change it if you know which loads run together.`,
    "Monthly figures use 30.4 days.",
  ];

  const missing: string[] = [];
  if (input.household.tariffKoboPerKWh === null) missing.push("tariffKoboPerKWh");
  if (!input.generator) missing.push("generator");

  const tariff = input.household.tariffKoboPerKWh;
  const grid = tariff === null ? null : (() => {
    const energyMonthKWh = round(gridEnergy * DAYS_PER_MONTH, 2);
    const energyCostMonthKobo = whole(energyMonthKWh * tariff);
    const fixedChargeKobo = input.household.fixedChargeKobo ?? 0;
    const totalMonthKobo = energyCostMonthKobo + fixedChargeKobo;
    return {
      tariffKoboPerKWh: tariff,
      energyMonthKWh,
      energyCostMonthKobo,
      fixedChargeKobo,
      totalMonthKobo,
      costPerDayKobo: whole(totalMonthKobo / DAYS_PER_MONTH),
      sourceId: input.household.tariffSourceId,
    };
  })();

  const generator = !input.generator ? null : (() => {
    const gen = input.generator;
    const energyMonthKWh = round(outageEnergy * DAYS_PER_MONTH, 2);
    const litresPerMonth = round(energyMonthKWh * gen.litresPerKWh, 2);
    const spendMonthKobo = whole(litresPerMonth * gen.fuelPriceKoboPerLitre);
    const priceLow = gen.fuelPriceLowKoboPerLitre ?? gen.fuelPriceKoboPerLitre;
    const priceHigh = gen.fuelPriceHighKoboPerLitre ?? gen.fuelPriceKoboPerLitre;
    const consumptionLow = gen.litresPerKWhLow ?? gen.litresPerKWh;
    const consumptionHigh = gen.litresPerKWhHigh ?? gen.litresPerKWh;
    const spendMonthLowKobo = whole(energyMonthKWh * consumptionLow * priceLow);
    const spendMonthHighKobo = whole(energyMonthKWh * consumptionHigh * priceHigh);
    const requiredKVA = round((peakKW / gen.powerFactor) * gen.sizingMargin, 2);
    const surgeWatts = input.appliances.filter((item) => item.inductive).reduce((total, item) => total + item.watts * item.quantity * SURGE_FACTOR, 0);
    const surgeKVA = round((Math.max(simultaneousWatts, surgeWatts) / 1000 / gen.powerFactor) * gen.sizingMargin, 2);
    const effectiveRequired = Math.max(requiredKVA, surgeKVA);
    const verdict: "too_small" | "about_right" | "oversized" = gen.kva < effectiveRequired * 0.9 ? "too_small" : gen.kva > effectiveRequired * 1.8 ? "oversized" : "about_right";
    if (gen.assumed) assumptions.push(`Generator consumption of ${gen.litresPerKWh} L/kWh is an assumption; replace it with a measured value when possible.`);
    if (input.appliances.some((item) => item.inductive)) warnings.push("Fridges, freezers and pumps can draw 2–3× their running power at start-up. Check the surge warning before buying equipment.");
    if (verdict === "too_small") warnings.push(`Your ${gen.kva} kVA generator may be too small for the estimated ${effectiveRequired} kVA peak including motor surge.`);
    return {
      fuel: gen.fuel,
      litresPerKWh: gen.litresPerKWh,
      priceKoboPerLitre: gen.fuelPriceKoboPerLitre,
      energyMonthKWh,
      litresPerMonth,
      spendMonthKobo,
      spendMonthLowKobo: Math.min(spendMonthLowKobo, spendMonthHighKobo),
      spendMonthHighKobo: Math.max(spendMonthLowKobo, spendMonthHighKobo),
      costPerKWhKobo: whole(gen.fuelPriceKoboPerLitre * gen.litresPerKWh),
      assumedConsumption: gen.assumed,
      sizing: {
        requiredKVA: effectiveRequired,
        surgeKVA,
        currentKVA: gen.kva,
        verdict,
        powerFactor: gen.powerFactor,
        margin: gen.sizingMargin,
        formula: "max(continuous kVA, surge kVA) = max(peak kW / PF × margin, motor surge / PF × margin)",
      },
      sourceId: gen.fuelSourceId ?? null,
    };
  })();

  const criticalKW = round(input.appliances.filter((item) => item.priority === 1).reduce((sum, item) => sum + item.watts * item.quantity, 0) / 1000, 3);
  const battery = input.battery ? {
    criticalKW,
    inverterKW: round(criticalKW * INVERTER_MARGIN, 2),
    sizes: BATTERY_HOURS.map((hours) => ({ hours, capacityKWh: round((criticalKW * hours) / (input.battery!.dod * input.battery!.efficiency), 2) })),
    dod: input.battery.dod,
    efficiency: input.battery.efficiency,
  } : null;

  const planMonthKobo = (grid?.totalMonthKobo ?? 0) + (generator?.spendMonthKobo ?? 0);
  const solar = !input.solar ? null : (() => {
    const solar = input.solar;
    const yieldPerDayKWh = round(solar.kWp * solar.specificYieldKWhPerKWpDay, 2);
    const offsettable = dailyKWh * DAYS_PER_MONTH;
    const avoidedRate = generator?.costPerKWhKobo ?? grid?.tariffKoboPerKWh ?? 0;
    const savingMonthKobo = whole(Math.min(yieldPerDayKWh * DAYS_PER_MONTH, offsettable) * avoidedRate);
    const lowYield = solar.specificYieldLow ?? solar.specificYieldKWhPerKWpDay;
    const highYield = solar.specificYieldHigh ?? solar.specificYieldKWhPerKWpDay;
    const savingMonthLowKobo = whole(Math.min(solar.kWp * lowYield * DAYS_PER_MONTH, offsettable) * avoidedRate);
    const savingMonthHighKobo = whole(Math.min(solar.kWp * highYield * DAYS_PER_MONTH, offsettable) * avoidedRate);
    return {
      kWp: solar.kWp,
      yieldPerDayKWh,
      savingMonthKobo,
      savingMonthLowKobo: Math.min(savingMonthLowKobo, savingMonthHighKobo),
      savingMonthHighKobo: Math.max(savingMonthLowKobo, savingMonthHighKobo),
      capexKobo: solar.capexKobo,
      paybackMonths: savingMonthKobo > 0 ? round(solar.capexKobo / savingMonthKobo, 1) : null,
      paybackMonthsLow: savingMonthHighKobo > 0 ? round(solar.capexKobo / Math.max(savingMonthHighKobo, savingMonthLowKobo), 1) : null,
      paybackMonthsHigh: savingMonthLowKobo > 0 ? round(solar.capexKobo / Math.min(savingMonthHighKobo, savingMonthLowKobo), 1) : null,
      replaces: generator ? `${generator.fuel} generator energy during outages` : "grid energy",
    };
  })();

  const savings = input.baselineSpendKoboPerMonth === undefined
    ? { baselineMonthKobo: 0, planMonthKobo, savingMonthKobo: 0, needsBaseline: true }
    : { baselineMonthKobo: input.baselineSpendKoboPerMonth, planMonthKobo, savingMonthKobo: input.baselineSpendKoboPerMonth - planMonthKobo, needsBaseline: false };

  const allNumbers = [dailyKWh, peakKW, outageEnergy, gridEnergy, grid?.tariffKoboPerKWh, grid?.totalMonthKobo, generator?.litresPerMonth, generator?.spendMonthKobo, generator?.spendMonthLowKobo, generator?.spendMonthHighKobo, generator?.costPerKWhKobo, generator?.sizing.requiredKVA, ...((battery?.sizes ?? []).map((item) => item.capacityKWh)), solar?.yieldPerDayKWh, solar?.savingMonthKobo, solar?.paybackMonths, savings.savingMonthKobo].filter((item): item is number => item !== undefined && item !== null);

  return {
    status: missing.length ? "needs_input" : "ok",
    missing,
    demand: { dailyKWh, peakKW, perApplianceKWh: applianceEnergy, diversityFactor: input.diversityFactor },
    outage: { hoursPerDay: input.outageHoursPerDay, startHour: input.outageStartHour, energyKWhPerDay: outageEnergy, gridEnergyKWhPerDay: gridEnergy },
    grid,
    generator,
    battery,
    solar,
    savings,
    schedule,
    warnings,
    assumptions,
    sources: [],
    engineVersion: "0.1.0",
    allowedNumbers: [...new Set(allNumbers.flatMap((number) => [String(number), number.toFixed(2)]))].sort(),
  };
}
