import { describe, expect, it } from "vitest";
import { groupWeek } from "./group";

const base = { capacityM3: 1000, committedInternalM3: 300, committedOutsideM3: 200, requestedInternalM3: 100, requestedOutsideM3: 100, pipelineM3: 100, sisterSpareM3: 0 };

describe("groupWeek", () => {
  it("adds group projects (committed, requested, pipeline) and outside orders separately", () => {
    const g = groupWeek(base);
    expect(g.internalM3).toBe(500);
    expect(g.outsideM3).toBe(300);
    expect(g.balanceM3).toBe(200);
    expect(g.status).toBe("fits");
  });

  it("says when the sister plant's spare covers a short week, and when it does not", () => {
    expect(groupWeek({ ...base, pipelineM3: 400, sisterSpareM3: 200 }).status).toBe("sister-covers");
    expect(groupWeek({ ...base, pipelineM3: 400, sisterSpareM3: 50 })).toMatchObject({ balanceM3: -100, groupBalanceM3: -50, status: "short" });
  });

  it("refuses negative or missing volumes", () => {
    expect(() => groupWeek({ ...base, pipelineM3: -1 })).toThrow();
    expect(() => groupWeek({ ...base, sisterSpareM3: Number.NaN })).toThrow();
  });
});
