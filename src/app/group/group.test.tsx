import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { loadGroup } from "@/data/group";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema } from "@/data/schema";
import { Group } from "./group";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
const model = loadGroup(s);
const html = renderToStaticMarkup(<Group model={model} />);
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };
const visible = html.replace(/<[^>]+>/g, " ").replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (e) => ENTITIES[e]!);

describe("the group view", () => {
  it("shows no number the view-model did not register", () => {
    const ok = new Set(model.allowedFigures);
    expect([...new Set((visible.match(/\d{1,3}(?:,\d{3})+|\d+/g) ?? []).filter((f) => !ok.has(f)))]).toEqual([]);
  });

  it("puts group projects beside outside customers, and the pipeline, for every week from today", () => {
    expect(model.rows.length).toBeGreaterThan(4);
    expect(model.tiles.map((t) => t.label)).toEqual(["Group projects", "Outside customers", "In programmes, not yet ordered"]);
    expect(visible).toMatch(/Sister plant spare/);
  });

  it("finds week 43 short here and covered by the sister plant only if its spare is enough", () => {
    const w43 = model.rows.find((r) => r.week === "Week 43")!;
    expect(w43.status).not.toBe("fits");
    expect(model.headline).toMatch(/weeks are short at/);
  });

  it("decides nothing: no form or button", () => {
    expect(html).not.toMatch(/<form|<button type="submit"/);
    expect(model.intro).toMatch(/Read only/);
  });
});
