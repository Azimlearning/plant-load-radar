import { describe, expect, it } from "vitest";
import { loadJsonDataset } from "./loaders";
import { SyntheticScenarioSchema } from "./schema";
import { DECK_SCENARIO_FILE } from "./deck-story";
import { loadBacktestParams, runBacktest } from "./backtest";

const deck = loadJsonDataset(DECK_SCENARIO_FILE, SyntheticScenarioSchema).data;
const params = loadBacktestParams();

describe("the backtest (ADR D-27)", () => {
  const bt = runBacktest(deck, params);
  it("runs every invented week, and most of them are short", () => {
    expect(bt.weeks).toBe(params.pastWeeks);
    expect(bt.contested).toBeGreaterThan(params.pastWeeks / 2);
    expect(bt.totals.map((t) => t.policy).sort()).toEqual(["first-confirmed", "internal-first", "outside-first", "ringgit-at-stake"]);
  });
  it("is deterministic: the same seed gives the same weeks", () => {
    expect(runBacktest(deck, params)).toEqual(bt);
  });
  it("the rule makes people wait for less ringgit than any habit, on the same weeks", () => {
    const rule = bt.totals.find((t) => t.policy === "ringgit-at-stake")!;
    for (const t of bt.totals) expect(rule.waitingRM).toBeLessThanOrEqual(t.waitingRM + 0.005);
  });
  it("every parameter has a provenance note", () => {
    for (const key of Object.keys(params).filter((k) => k !== "notes")) expect(params.notes[key], key).toBeTruthy();
  });
});
