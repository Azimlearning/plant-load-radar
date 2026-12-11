import { describe, expect, it } from "vitest";
import type { Recommendation } from "./planner";
import { moveBeforeRefuse } from "./transfer";

const entry = (requestId: string, volumeM3: number, valueRM: number) => ({ requestId, side: "external" as const, volumeM3, valueRM, movedTo: "2026-W52" });
const rec = (deferred: ReturnType<typeof entry>[]): Recommendation => ({ week: "2026-W51", freeM3: 0, demandM3: 0, shortM3: 0, served: [], deferred } as unknown as Recommendation);
const sister = { haulCostPerM3RM: 25, spare: [{ week: "2026-W51", spareM3: 800 }] };

describe("move before refuse (ADR D-37)", () => {
  it("moves a request when the sister plant has room and hauling costs less than waiting", () => {
    const [c] = moveBeforeRefuse(rec([entry("b", 600, 18_073)]), sister);
    expect(c).toMatchObject({ fits: true, haulCostRM: 15_000, worthIt: true, spareM3: 800 });
  });
  it("does not move a request that waits for free, or one that does not fit", () => {
    const out = moveBeforeRefuse(rec([entry("free", 300, 0), entry("big", 900, 50_000)]), sister);
    expect(out.map((c) => [c.requestId, c.fits, c.worthIt])).toEqual([["big", false, false], ["free", true, false]]);
  });
  it("hands out the spare in the rule's order: the first move uses it up", () => {
    const out = moveBeforeRefuse(rec([entry("second", 500, 20_000), entry("first", 600, 30_000)]), sister);
    expect(out.map((c) => [c.requestId, c.worthIt, c.spareM3])).toEqual([["first", true, 800], ["second", false, 200]]);
  });
  it("finds no room in a week the sister plant does not list", () => {
    const [c] = moveBeforeRefuse({ ...rec([entry("b", 100, 9_999)]), week: "2026-W49" }, sister);
    expect(c!.fits).toBe(false);
  });
});

describe("make, move or buy (ADR D-39)", () => {
  it("offers buying in only when the sister plant cannot take it and buying costs less than waiting", () => {
    const out = moveBeforeRefuse(rec([entry("moved", 600, 30_000), entry("big", 900, 50_000), entry("cheap", 300, 1_000)]), sister, { premiumPerM3RM: 45 });
    expect(out.map((c) => [c.requestId, c.worthIt, c.buyInCostRM, c.buyWorthIt])).toEqual([
      ["big", false, 40_500, true],
      ["moved", true, null, false],
      ["cheap", false, 13_500, false],
    ]);
  });
  it("without a buy-in option, never suggests one", () => {
    expect(moveBeforeRefuse(rec([entry("big", 900, 50_000)]), sister)[0]).toMatchObject({ buyInCostRM: null, buyWorthIt: false });
  });
});
