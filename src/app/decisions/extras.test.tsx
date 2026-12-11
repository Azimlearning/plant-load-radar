import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { buildDecisions, loadDecisionExtras } from "@/data/decisions";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema } from "@/data/schema";
import { Decisions } from "./decisions";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
const model = buildDecisions(s, [], null, undefined, [], loadDecisionExtras());
const week = model.pending[0]!;
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };
const visible = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (e) => ENTITIES[e]!);
const unexplained = (html: string) => {
  const ok = new Set(model.allowedFigures);
  return [...new Set((visible(html).match(/\d{1,3}(?:,\d{3})+|\d+/g) ?? []).filter((f) => !ok.has(f)))];
};

describe("the decision card's walls, buy-in and off-peak lines (ADR D-39)", () => {
  it("shows no number the model did not register", () => {
    expect(unexplained(renderToStaticMarkup(<Decisions model={model} action={() => undefined} />))).toEqual([]);
  });
  it("puts walls-stage billing on internal deliveries only, and keeps it out of the ringgit at stake", () => {
    expect(week.walls!.rows.map((r) => r.who)).toEqual(["Project A (fictional)", "Project D (fictional)", "Project C (fictional)"]);
    expect(week.walls!.rows[0]!.text).toMatch(/1,500 m³ of blocks unlocks about RM3,920,000–5,600,000/);
    expect(week.walls!.note).toMatch(/Not added to the ringgit at stake/);
  });
  it("tries the sister plant first, then explains why buying in is not worth it when waiting is free", () => {
    expect(week.sister!.rows[0]!.text).toMatch(/offer it from Plant T/);
    expect(week.sister!.rows[1]!.text).toMatch(/buying it in is not worth paying for either/);
  });
  it("drafts an off-peak offer at the low end of the price of patience, for outside customers only", () => {
    expect(week.offPeak!.rows.map((r) => r.who)).toEqual(["Contractor B (fictional)"]);
    expect(week.offPeak!.rows[0]!.text).toMatch(/^If Plant T \(fictional\) cannot ship it/);
    expect(week.offPeak!.rows[0]!.draft).toMatch(/take it in Week 44, we will take RM635 off/);
  });
  it("without the extra inputs the card stays as it was", () => {
    const plain = buildDecisions(s, [], null).pending[0]!;
    expect([plain.walls, plain.offPeak]).toEqual([null, null]);
  });
});
