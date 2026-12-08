import { describe, expect, it } from "vitest";
import { expectedDemand, holdingCostRM, outlook, programmeNeed, stageVolumeM3 } from "./earlywarning";
import { tightening, waitCostBand, walkChance, wilson } from "./reliability";

const stage = { projectId: "p", stage: "s", weeks: ["2027-W01", "2027-W02"], wallAreaM2: 10000, blockThicknessMm: 100 };

describe("early warning arithmetic", () => {
  it("block volume is wall area × thickness", () => expect(stageVolumeM3(stage)).toBe(1000));
  it("spreads a stage evenly over its weeks", () => expect(programmeNeed([stage]).get("p|2027-W01")).toBe(500));
  it("expected is programme minus what is known, never negative", () => {
    const e = expectedDemand([stage], [{ projectId: "p", week: "2027-W01", volumeM3: 200 }, { projectId: "p", week: "2027-W02", volumeM3: 900 }]);
    expect(e.map((x) => x.expectedM3)).toEqual([300, 0]);
  });
  it("warns only when requests fit but requests plus expected do not", () => {
    const o = outlook(
      [
        { week: "2027-W01", freeM3: 400, requestedM3: 200, },
        { week: "2027-W02", freeM3: 100, requestedM3: 300 },
      ],
      [{ projectId: "p", week: "2027-W01", programmeM3: 500, knownM3: 200, expectedM3: 300 }],
    );
    expect(o.map((w) => [w.marginM3, w.warning])).toEqual([[-100, true], [-200, false]]);
  });
  it("holding cost is volume × cost × rate × weeks ÷ weeks a year", () => expect(holdingCostRM(2000, 200, 0.26, 2, 52)).toBe(4000));
  it("refuses negative inputs", () => expect(() => holdingCostRM(-1, 1, 1, 1, 52)).toThrow());
});

describe("reliability statistics", () => {
  it("Wilson interval contains the observed share and stays in [0,1]", () => {
    const b = wilson(2, 24, 1.2816)!;
    expect(b.low).toBeLessThan(2 / 24);
    expect(b.high).toBeGreaterThan(2 / 24);
    expect(wilson(0, 3, 1.2816)!.low).toBe(0);
  });
  it("a longer record gives a narrower interval", () => {
    const short = wilson(1, 10, 1.2816)!;
    const long = wilson(10, 100, 1.2816)!;
    expect(long.high - long.low).toBeLessThan(short.high - short.low);
  });
  it("no record: the assumed band stands", () => expect(walkChance(0, 0, 1.2816, { low: 0.05, high: 0.5 })).toEqual({ low: 0.05, high: 0.5, fromRecord: false }));
  it("cost of waiting = walk × (margin + account value)", () => expect(waitCostBand({ low: 0.1, high: 0.2 }, { low: 1000, high: 2000 }, 500)).toEqual({ low: 150, high: 500 }));
  it("tightening is 1 − new width ÷ old width", () => expect(tightening({ low: 0, high: 100 }, { low: 10, high: 35 })).toBe(0.75));
});
