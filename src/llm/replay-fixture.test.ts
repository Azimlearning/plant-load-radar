import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { buildDecisions } from "@/data/decisions";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema } from "@/data/schema";
import { fixtureJson, REPLAY_FIXTURE_PATH, REPLAY_QUESTION } from "./replay-fixture";
import { refineDrafts } from "./drafts";
import { readQuestion } from "./question";
import { ReplayProvider } from "./recording";

// The replay fixture is a scripted stand-in (not model output) for the end-to-end wiring test (L8).
describe("the replay fixture for the wiring test", () => {
  const scenario = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
  const dir = mkdtempSync(join(tmpdir(), "plr-replay-"));
  const path = join(dir, "r.json");
  writeFileSync(path, fixtureJson());
  const replay = new ReplayProvider(path);

  it("is current: a change to a prompt or a draft makes it stale (run npm run replay:fixture)", () => {
    expect(readFileSync(REPLAY_FIXTURE_PATH, "utf8").replace(/\r\n/g, "\n")).toBe(fixtureJson());
  });

  it("says plainly that it is not model output", () => {
    expect(fixtureJson()).toMatch(/NOT model output/);
  });

  it("answers the replay question through the same reader the page uses", async () => {
    const r = await readQuestion(REPLAY_QUESTION, scenario.asOf!, replay);
    expect(r).toMatchObject({ readBy: "Model reader (replaying recorded answers)", parsed: { volumeM3: 800, week: "2026-W52", place: "Johor", problems: [] } });
  });

  it("every waiting draft passes the writer's guards, so the screen shows the reworded text", async () => {
    const pending = buildDecisions(scenario, [], null).pending;
    expect(pending.length).toBeGreaterThan(0);
    for (const p of pending) {
      const r = await refineDrafts(replay, p.drafts);
      expect(r.byModel, r.fallbacks.join("; ")).toBe(r.total);
      expect(r.drafts.brief).toContain("Your call:");
    }
  });
});
