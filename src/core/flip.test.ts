import { describe, expect, it } from "vitest";
import { flipPoints, MAX_FLIP_FACTOR } from "./flip";
import type { PricedRequest, WeekCapacity } from "./types";

const W = "2026-W51";
const weeks: WeekCapacity[] = [{ week: W, capacityM3: 100, committedM3: 0 }];
const req = (id: string, side: "internal" | "external", volumeM3: number, cost: number): PricedRequest => ({
  id, side, volumeM3, requestedWeek: W, confirmedOn: "2026-12-01", deferralCostRM: () => cost,
});

describe("flipPoints", () => {
  it("finds how far a served request's cost must fall, and a moved one's must rise, to swap places", () => {
    const reqs = [req("a", "internal", 100, 1000), req("b", "external", 100, 400)];
    const pts = flipPoints(weeks, reqs, W);
    const a = pts.find((p) => p.requestId === "a")!;
    const b = pts.find((p) => p.requestId === "b")!;
    expect(a.served).toBe(true);
    expect(b.served).toBe(false);
    // a holds unless its cost falls to about b's (0.4 of today, within the close-call band); b needs about 2.5x.
    expect(a.factor!).toBeGreaterThan(0.2);
    expect(a.factor!).toBeLessThan(0.5);
    expect(b.factor!).toBeGreaterThan(2);
    expect(b.factor!).toBeLessThan(MAX_FLIP_FACTOR);
  });

  it("returns nothing for a week the rule did not have to decide", () => {
    expect(flipPoints(weeks, [req("a", "internal", 10, 1)], W)).toEqual([]);
  });

  it("says null when no plausible change flips a moved request", () => {
    const reqs = [req("a", "internal", 100, 1000), req("b", "external", 100, 0)];
    expect(flipPoints(weeks, reqs, W).find((p) => p.requestId === "b")!.factor).toBeNull();
  });
});
