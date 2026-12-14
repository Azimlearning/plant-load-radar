import { describe, expect, it } from "vitest";
import { extractWithRules } from "@/capture/rules";
import { loadCaptureInputs } from "@/data/inbox";
import { loadJsonDataset } from "@/data/loaders";
import { InboxFileSchema } from "@/data/schema";
import { costUsd, evaluate, reportMarkdown } from "./eval";
import { IntakeOutputSchema, linesFromModel } from "./intake";

const file = loadJsonDataset("synthetic/inbox-samples.json", InboxFileSchema).data;
const { known } = loadCaptureInputs();

describe("the reader evaluation", () => {
  it("the rules reader never marks an invented value confirmed on the samples, and agrees with the gold on the needs-a-person calls", async () => {
    const r = await evaluate("Rules reader", (m) => extractWithRules(m, known), file.messages, known);
    expect(r.messages).toBe(22);
    expect(r.fields.every((f) => f.inventedConfirmed === 0)).toBe(true);
    expect(r.lineCountAgrees).toBe(22);
    expect(r.needsPersonAgrees).toBe(22);
  });

  it("a reader that reads nothing scores zero right and is not rewarded for it", async () => {
    const r = await evaluate("Silent reader", () => [], file.messages, known);
    expect(r.fields.every((f) => f.right === 0)).toBe(true);
    expect(r.lineCountAgrees).toBeLessThan(22);
  });

  it("a reader that invents confirmed values is caught by grounding and counted", async () => {
    const liar = (m: { text: string }) =>
      linesFromModel(
        IntakeOutputSchema.parse({
          kind: "order",
          lines: [
            {
              customer: { value: "Quvana Park", evidence: "Quvana Park", status: "stated", reason: "" },
              product: { value: "AAC block 100 mm", evidence: "AAC", status: "stated", reason: "" },
              volumeM3: { value: 777, evidence: "777 m3", status: "stated", reason: "" },
              neededBy: { value: "2026-11-30", evidence: "30 Nov", status: "stated", reason: "" },
              reference: { value: "PO 999", evidence: "PO 999", status: "stated", reason: "" },
            },
          ],
        }),
        m.text,
      );
    const r = await evaluate("Liar", liar, file.messages, known);
    expect(r.groundingDemotions).toBeGreaterThan(0);
    expect(r.fields.find((f) => f.field === "volumeM3")!.inventedConfirmed).toBe(0);
  });

  it("pairs lines by content, so a reader that lists the right lines in another order scores the same", async () => {
    expect(file.messages.some((m) => m.gold.lines.length > 1)).toBe(true); // the case below means something only with multi-line samples
    const forward = await evaluate("Rules reader", (m) => extractWithRules(m, known), file.messages, known);
    const reversed = await evaluate("Rules reader, reversed", (m) => [...extractWithRules(m, known)].reverse(), file.messages, known);
    expect(reversed.fields).toEqual(forward.fields);
  });

  it("works out the cost from the published price, and says nothing for an unknown model", () => {
    expect(costUsd("claude-haiku-5-5", 1_000_000, 1_000_000)).toBeCloseTo(0.6);
    expect(costUsd("claude-haiku-5-5", 20_000, 4_000)).toBeCloseTo(0.004);
    expect(costUsd("some-other-model", 10, 10)).toBeNull();
  });

  it("the report names the number to watch and states its limits", async () => {
    const md = reportMarkdown(await evaluate("Rules reader", (m) => extractWithRules(m, known), file.messages, known));
    expect(md).toMatch(/Invented and confirmed/);
    expect(md).toMatch(/not accuracy on real ones/);
  });
});
