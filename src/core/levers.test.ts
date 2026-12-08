import { describe, expect, it } from "vitest";
import { patienceOffer, sellableWeeks, termsCostRM } from "./levers";

describe("spare capacity to sell", () => {
  it("is free capacity less what the rule places there and what programmes expect, never negative", () => {
    const out = sellableWeeks([
      { week: "2026-W52", freeM3: 4700, placedM3: 600, expectedM3: 1200 },
      { week: "2027-W01", freeM3: 500, placedM3: 300, expectedM3: 900 },
    ]);
    expect(out.map((w) => w.sellableM3)).toEqual([2900, 0]);
  });
});

describe("price of patience", () => {
  it("is the expected loss if the customer walks: walk chance × value at risk", () => {
    expect(patienceOffer({ low: 0.05, high: 0.2 }, 18000, 400000)).toEqual({ low: 900, high: 3600 });
  });
  it("never exceeds how far the rule beats serving that customer first", () => {
    expect(patienceOffer({ low: 0.05, high: 0.5 }, 18000, 2000)).toEqual({ low: 900, high: 2000 });
  });
  it("refuses negative inputs", () => {
    expect(() => patienceOffer({ low: 0, high: 1 }, -1, 0)).toThrow();
  });
});

describe("margin after payment terms", () => {
  it("is revenue × cost of capital × days to pay ÷ days a year", () => {
    expect(termsCostRM(365000, 60, 0.1, 365)).toBeCloseTo(6000);
  });
  it("is zero for cash on delivery", () => {
    expect(termsCostRM(100000, 0, 0.15, 365)).toBe(0);
  });
});
