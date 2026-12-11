import { describe, expect, it } from "vitest";
import { assuranceQuote } from "./assurance";
import { lineEconomics, valuePerPointRM } from "./utilisation";

describe("the new line's economics (ADR D-38)", () => {
  it("one point of a 1,000,000 m3 line at RM28 a m3 is RM280,000 a year", () => {
    expect(valuePerPointRM(1_000_000, 28)).toBeCloseTo(280_000);
  });
  it("pays back a RM80m line in about 8.2 years at 35% and 3.8 at 75%", () => {
    expect(lineEconomics(1_000_000, 0.35, 28, 80_000_000).paybackYears).toBeCloseTo(8.16, 2);
    expect(lineEconomics(1_000_000, 0.75, 28, 80_000_000).paybackYears).toBeCloseTo(3.81, 2);
    expect(lineEconomics(1_000_000, 0, 28, 80_000_000).paybackYears).toBeNull();
  });
  it("refuses a utilisation outside 0–1", () => {
    expect(() => lineEconomics(1, 1.2, 1, 1)).toThrow();
  });
});

describe("a Supply Assurance quote (ADR D-38)", () => {
  it("prices the deposit on the order value and the credit per missed week", () => {
    expect(assuranceQuote({ weeks: 4, m3PerWeek: 500, pricePerM3RM: 278, depositShare: 0.1, creditPerM3RM: 20 })).toEqual({ volumeM3: 2000, orderValueRM: 556_000, depositRM: 55_600, creditPerWeekRM: 10_000 });
  });
  it("refuses an empty contract", () => {
    expect(() => assuranceQuote({ weeks: 0, m3PerWeek: 1, pricePerM3RM: 1, depositShare: 0, creditPerM3RM: 0 })).toThrow();
  });
});
