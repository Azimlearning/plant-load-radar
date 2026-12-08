import { describe, expect, it } from "vitest";
import { ACTIVE_SCENARIO_FILE } from "./active";
import { loadAddons } from "./addons";
import { loadHistory } from "./history";
import { loadJsonDataset } from "./loaders";
import { buildOverview } from "./overview";
import { SyntheticScenarioSchema } from "./schema";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;

describe("the overview's Needs attention queue (usability #2)", () => {
  it("links the demand early warning when programmes show a week heading short, with the year on next year's weeks", () => {
    const item = buildOverview(s, [], loadHistory(), undefined, loadAddons(s).warningWeeks).attention.find((a) => a.href === "/addons");
    expect(item?.title).toMatch(/heading short/);
    expect(item?.detail).toMatch(/Week 1 \(2027\)/);
  });
  it("shows no early-warning item when there is none", () => {
    expect(buildOverview(s, [], loadHistory()).attention.some((a) => a.href === "/addons")).toBe(false);
  });
});
