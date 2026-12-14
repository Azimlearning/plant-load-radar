import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { applyAssurance, checkAssurance } from "@/data/assurance";
import { loadFill } from "@/data/fill";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema } from "@/data/schema";
import { toWeekCapacities } from "@/data/scenario";
import { Fill } from "./fill";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
const NOW = () => new Date("2026-12-11T09:00:00Z");
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };
const visible = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (e) => ENTITIES[e]!);
const unexplained = (html: string, allowed: string[]) => {
  const ok = new Set(allowed);
  return [...new Set((visible(html).match(/\d{1,3}(?:,\d{3})+|\d+/g) ?? []).filter((f) => !ok.has(f)))];
};
const input = { customerId: "contractor-b", startWeek: "2027-W03", weeks: "4", m3PerWeek: "300", signedBy: "Aina" };
const signed = checkAssurance(s, input, 12, [], NOW);
if (!signed.ok) throw new Error(signed.error);
const withContract = applyAssurance(s, [signed.contract]);

describe("every figure on Line utilisation comes from the model", () => {
  for (const [name, model] of [
    ["no contracts", loadFill(s, [], {})],
    ["one contract", loadFill(withContract, [signed.contract], { ok: true })],
  ] as const) {
    it(`shows no number the model did not register (${name})`, () => {
      const html = renderToStaticMarkup(<Fill model={model} />);
      expect(unexplained(html, model.allowedFigures)).toEqual([]);
    });
  }
  it("the check can fail", () => {
    const model = loadFill(s, [], {});
    expect(unexplained(renderToStaticMarkup(<Fill model={model} />).replace("Line utilisation", "Line utilisation 98,765"), model.allowedFigures)).toEqual(["98,765"]);
  });
});

describe("the new line (ADR D-38)", () => {
  const m = loadFill(s, [], {});
  it("starts the slider at the Kota Tinggi precedent and prices the gap to plan", () => {
    expect(m.line.steps[m.line.startIndex]!.label).toBe("35%");
    expect(m.line.headline).toMatch(/35%.*75%.*RM11,\d{3},000 a year/);
    expect(m.line.steps.at(-1)!.shortfall).toBe("RM0");
  });
  it("cites every public fact", () => {
    expect(m.line.facts.every((f) => f.url.startsWith("https://"))).toBe(true);
  });
});

describe("Supply Assurance contracts (ADR D-38)", () => {
  it("holds the contract's volume as committed in every week it covers, and nowhere else", () => {
    const before = new Map(toWeekCapacities(s).map((w) => [w.week, w.committedM3]));
    const after = toWeekCapacities(withContract);
    const changed = after.filter((w) => w.committedM3 !== before.get(w.week));
    expect(changed.map((w) => w.week)).toEqual(["2027-W03", "2027-W04", "2027-W05", "2027-W06"]);
    expect(changed.every((w) => w.committedM3 - before.get(w.week)! === 300)).toBe(true);
  });
  it("prices the deposit from the customer's own price and shows it", () => {
    const m = loadFill(withContract, [signed.contract], { ok: true });
    expect(m.assure.rows[0]).toMatchObject({ customer: "Pelvoro Builders", volume: "1,200 m³", deposit: "RM33,400" });
    expect(m.assure.deposits).toBe("RM33,400");
  });
  it("refuses internal projects, near weeks, runs past the plan, too much volume and a second signing", () => {
    const refuse = (over: Partial<typeof input>, existing = [] as (typeof signed.contract)[]) => {
      const o = checkAssurance(s, { ...input, ...over }, 12, existing, NOW);
      return o.ok ? "ok" : o.error;
    };
    expect(refuse({ customerId: s.projects[0]!.projectId })).toBe("unknown-customer");
    expect(refuse({ startWeek: "2026-W51" })).toBe("too-soon");
    expect(refuse({ weeks: "12" })).toBe("past-horizon");
    expect(refuse({ m3PerWeek: "99999" })).toBe("no-room");
    expect(refuse({ signedBy: " " })).toBe("name-required");
    expect(refuse({}, [signed.contract])).toBe("already-signed");
  });
});

describe("who to offer the idle weeks to", () => {
  const m = loadFill(s, [], {});
  it("puts a long good record ahead of a short perfect one, and drafts for a person to send", () => {
    expect(m.offers.rows[0]!.customer).toBe("Pelvoro Builders");
    expect(m.offers.rows.every((r) => /Reply to confirm/.test(r.draft))).toBe(true);
    expect(m.offers.note).toMatch(/nothing is sent/);
    expect(m.offers.cash).toMatch(/^If all 3 accept: RM[\d,]+ of deposits in the bank before a single block is made/);
  });
});
