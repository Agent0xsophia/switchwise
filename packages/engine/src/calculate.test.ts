import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { calculatePlan } from "./calculate.js";
import type { PlanInputRaw } from "./types.js";

const amaka: PlanInputRaw = {
  household: { country: "NG", state: "Lagos", city: "Lagos", disCo: "Ikeja Electric", band: "A", tariffKoboPerKWh: 20_950, tariffSourceId: "sample-tariff", fixedChargeKobo: 0 },
  appliances: [
    { id: "fridge", name: "Fridge", watts: 150, hoursPerDay: 24, quantity: 1, priority: 1, flexible: false, inductive: true },
    { id: "freezer", name: "Freezer", watts: 200, hoursPerDay: 24, quantity: 1, priority: 1, flexible: false, inductive: true },
    { id: "fan", name: "Fan", watts: 75, hoursPerDay: 10, quantity: 3, priority: 2, flexible: false, inductive: false },
    { id: "router", name: "Router", watts: 10, hoursPerDay: 24, quantity: 1, priority: 1, flexible: false, inductive: false },
    { id: "tv", name: "TV", watts: 100, hoursPerDay: 6, quantity: 1, priority: 2, flexible: false, inductive: false },
    { id: "lights", name: "LED lights", watts: 40, hoursPerDay: 6, quantity: 1, priority: 1, flexible: false, inductive: false },
    { id: "iron", name: "Iron", watts: 1000, hoursPerDay: 0.5, quantity: 1, priority: 3, flexible: true, inductive: false },
  ],
  outageHoursPerDay: 4,
  generator: { kva: 3, fuel: "petrol", fuelPriceKoboPerLitre: 120_000, fuelSourceId: "synthetic", litresPerKWh: 0.6, assumed: true },
  battery: { dod: 0.8, efficiency: 0.85 },
};

describe("calculatePlan", () => {
  it("matches Amaka's synthetic daily energy example", () => {
    const result = calculatePlan(amaka);
    expect(result.demand.dailyKWh).toBe(12.23);
    expect(result.status).toBe("ok");
    expect(result.generator?.spendMonthKobo).toBeGreaterThan(0);
  });

  it("identifies a too-small generator", () => {
    const result = calculatePlan({ ...amaka, generator: { ...amaka.generator!, kva: 0.5 } });
    expect(result.generator?.sizing.verdict).toBe("too_small");
  });

  it("does not silently guess a missing tariff", () => {
    const result = calculatePlan({ ...amaka, household: { ...amaka.household, tariffKoboPerKWh: null } });
    expect(result.status).toBe("needs_input");
    expect(result.missing).toContain("tariffKoboPerKWh");
    expect(result.grid).toBeNull();
  });

  it("increases generator spending when fuel price increases", () => {
    const low = calculatePlan(amaka).generator!.spendMonthKobo;
    const high = calculatePlan({ ...amaka, generator: { ...amaka.generator!, fuelPriceKoboPerLitre: 150_000 } }).generator!.spendMonthKobo;
    expect(high).toBeGreaterThan(low);
  });

  it("sizes batteries according to E / (DoD × efficiency)", () => {
    const result = calculatePlan(amaka);
    const twoHours = result.battery?.sizes.find((item) => item.hours === 2);
    expect(twoHours?.capacityKWh).toBeCloseTo((result.battery!.criticalKW * 2) / (0.8 * 0.85), 2);
  });

  it("is deterministic", () => {
    expect(calculatePlan(amaka)).toEqual(calculatePlan(amaka));
  });

  it("never yields negative or non-finite money for valid generated inputs", () => {
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 10000 }),
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 10, max: 200 }),
      (price, watts, consumptionTenths) => {
        const consumption = consumptionTenths / 100;
        const result = calculatePlan({
          ...amaka,
          appliances: [{ id: "a", name: "Test", watts, hoursPerDay: 4, quantity: 1, priority: 1, flexible: false, inductive: false }],
          generator: { ...amaka.generator!, fuelPriceKoboPerLitre: price, litresPerKWh: consumption },
        });
        const spend = result.generator!.spendMonthKobo;
        return Number.isInteger(spend) && Number.isFinite(spend) && spend >= 0 && result.generator!.spendMonthLowKobo <= result.generator!.spendMonthHighKobo;
      },
    ));
  });
});
