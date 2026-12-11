import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { loadAddons } from "@/data/addons";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema } from "@/data/schema";
import { Addons } from "./addons";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
const model = loadAddons(s);
const markup = renderToStaticMarkup(<Addons model={model} />);
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };
const visible = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (e) => ENTITIES[e]!);
const unexplained = (html: string) => {
  const ok = new Set(model.allowedFigures);
  // "1 · Demand…" and "2 · Customer…" are section numbers, not figures.
  const text = visible(html).replace(/\b[12] · /g, "");
  return [...new Set((text.match(/\d{1,3}(?:,\d{3})+|\d+/g) ?? []).filter((f) => !ok.has(f)))];
};

describe("every figure on the add-ons page comes from the model", () => {
  it("shows no number the model did not register", () => expect(unexplained(markup)).toEqual([]));
  it("the check can fail", () => expect(unexplained(markup.replace("Programme demand not yet ordered", "Programme demand not yet ordered 98,765"))).toEqual(["98,765"]));
  it("the component does no arithmetic or formatting", () => {
    const src = readFileSync(join(process.cwd(), "src/app/addons/addons.tsx"), "utf8");
    expect(src).not.toMatch(/toFixed|toLocaleString|Intl\.NumberFormat|Math\.|use client|useState/);
  });
});

describe("what the add-ons show on the deck-story data", () => {
  it("warns about weeks that requests alone would not show", () => {
    expect(model.warning.rows.some((r) => r.status === "warning")).toBe(true);
    expect(model.warning.summary).toMatch(/heading short/);
  });
  it("tells the deck's story: the contested week was visible in a programme before the request", () => {
    expect(model.warning.story).toMatch(/Project A.*Week 43.*weeks of warning/);
  });
  it("prices Contractor B from its record, narrower than the assumed range", () => {
    const b = model.reliability.rows.find((r) => r.customer.startsWith("Contractor B"))!;
    expect(b.fromRecord).toBe(true);
    expect(b.tighter).toMatch(/narrower/);
  });
  it("falls back to the assumed range for a customer with no record", () => {
    const h = model.reliability.rows.find((r) => r.customer.startsWith("Contractor H"))!;
    expect(h.fromRecord).toBe(false);
  });
  it("says it is not a forecasting model and does not change the ranking", () => {
    expect(model.warning.method).toMatch(/not a forecasting model/);
    expect(model.reliability.method).toMatch(/ranking is unchanged/);
  });
});

describe("usability fixes on the add-ons page (L15)", () => {
  it("weeks use the deck's numbering, which runs on across the year end, so no week needs a year (D-36)", () => {
    expect(model.warning.summary).toMatch(/Week 4\d/);
    expect(model.warning.summary).not.toMatch(/\(20\d\d\)/);
    expect(model.warningWeeks.length).toBeGreaterThan(0);
  });
});
