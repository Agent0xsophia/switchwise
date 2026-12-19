import { describe, expect, it } from "vitest";
import { extractFuelPrices } from "./monid.js";

describe("extractFuelPrices", () => {
  it("reads a naira price written next to a litre unit", () => {
    expect(extractFuelPrices(["Petrol now sells for ₦1,150 per litre in Lagos"]).map(r => r.priceKoboPerLitre)).toEqual([115000]);
    expect(extractFuelPrices(["Diesel falls to N1,420/litre"]).map(r => r.priceKoboPerLitre)).toEqual([142000]);
    expect(extractFuelPrices(["PMS price drops to 985 a litre"]).map(r => r.priceKoboPerLitre)).toEqual([98500]);
  });
  it("ignores figures with no litre context, and impossible prices", () => {
    expect(extractFuelPrices(["NNPCL raises depot price to ₦1,200"])).toEqual([]);
    expect(extractFuelPrices(["Prices up 30 per litre of expectations"])).toEqual([]);
    expect(extractFuelPrices(["Petrol at ₦40,000 per litre in a joke post"])).toEqual([]);
  });
  it("returns the phrase as written so it can be quoted", () => {
    const [first] = extractFuelPrices(["Pump price is now ₦1,094 per litre today"]);
    expect(first?.phrase).toBe("₦1,094 per litre");
  });
});
