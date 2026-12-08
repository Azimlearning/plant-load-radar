import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { loadLevers } from "@/data/levers";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema } from "@/data/schema";
import { Levers } from "./levers";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
const model = loadLevers(s);
const markup = renderToStaticMarkup(<Levers model={model} />);
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };
const visible = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (e) => ENTITIES[e]!);
const unexplained = (html: string) => {
  const ok = new Set(model.allowedFigures);
  return [...new Set((visible(html).match(/\d{1,3}(?:,\d{3})+|\d+/g) ?? []).filter((f) => !ok.has(f)))];
};

describe("every figure on the commercial levers page comes from the model", () => {
  it("shows no number the model did not register", () => expect(unexplained(markup)).toEqual([]));
  it("the check can fail", () => expect(unexplained(markup.replace("Spare capacity to sell", "Spare capacity to sell 98,765"))).toEqual(["98,765"]));
});

describe("the three levers on the demo story", () => {
  it("finds capacity nobody has asked for, after requests, build-ahead and programme demand", () => {
    expect(model.sell.rows.some((r) => r.open)).toBe(true);
    expect(model.sell.summary).toMatch(/unasked-for/);
  });
  it("prices patience only for outside customers, below the rule's advantage", () => {
    expect(model.patience.rows.map((r) => r.customer)).toEqual(["Contractor B (fictional)"]);
    expect(model.patience.method).toMatch(/Internal projects are never offered money/);
  });
  it("puts the slowest payer first and leaves the ranking alone", () => {
    expect(model.terms.rows[0]?.customer).toBe("Contractor C (fictional)");
    expect(model.terms.method).toMatch(/ranking is unchanged/);
  });
});
