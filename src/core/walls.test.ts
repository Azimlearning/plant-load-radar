import { describe, expect, it } from "vitest";
import { wallsBillingRM } from "./walls";

describe("walls-stage billing (ADR D-39)", () => {
  it("1,500 m³ at RM278 with blocks 0.7–1% of the price unlocks about RM4.2m–6.0m at a 10% stage", () => {
    const b = wallsBillingRM(1500, 278, 0.1, { low: 0.007, high: 0.01 });
    expect(b.low).toBeCloseTo(4_170_000, -3);
    expect(b.high).toBeCloseTo(5_957_143, 0);
  });
  it("refuses an empty share band", () => {
    expect(() => wallsBillingRM(1, 1, 0.1, { low: 0, high: 0.01 })).toThrow();
  });
});
