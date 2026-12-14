import { describe, expect, it } from "vitest";
import { loadHistory } from "@/data/history";
import { loadJsonDataset } from "@/data/loaders";
import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { SyntheticScenarioSchema } from "@/data/schema";
import { buildOverview } from "@/data/overview";
import { blankHistory, blankScenario } from "./blank";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;

describe("an empty board (ADR D-48)", () => {
  it("drops the open requests and history, keeps capacity and confirmed orders", () => {
    const b = blankScenario(s);
    expect(b.requests).toEqual([]);
    expect(b.capacity).toEqual(s.capacity);
    expect(b.firmOrders).toEqual(s.firmOrders);
    expect(blankHistory(loadHistory()).entries).toEqual([]);
    expect(SyntheticScenarioSchema.safeParse(b).success).toBe(true);
  });
  it("the overview says the board is empty, not that every week is decided", () => {
    const m = buildOverview(blankScenario(s), [], blankHistory(loadHistory()), { needsPerson: 0 }, []);
    expect(m.hero.headline).toBe("The board is empty");
  });
});
