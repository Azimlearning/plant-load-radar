import { describe, expect, it } from "vitest";
import { OutboxRowSchema } from "@/data/schema";
import { buildOutbox, whatsappLink } from "@/data/outbox-view";
import { NOT_SENT } from "@/writer/drafter";
import { buildOutboxRows, cleanText, MAX_DRAFT_CHARS } from "./outbox";

const drafts = { brief: "Brief text", replies: [{ to: "Pelvoro Builders", text: "Hi B, week 44?" }] };
const now = new Date("2026-10-12T02:00:00Z");

describe("the simulated outbox", () => {
  it("queues the planning review brief to the plant manager and each reply to its customer, in the order drafted", () => {
    const rows = buildOutboxRows({ week: "2026-W43", approvedBy: "Siti", now, drafts, edited: {} });
    expect(rows.map((r) => [r.channel, r.to, r.text])).toEqual([
      ["teams", "Plant manager (weekly huddle)", "Brief text"],
      ["whatsapp", "Pelvoro Builders", "Hi B, week 44?"],
    ]);
    rows.forEach((r) => expect(OutboxRowSchema.safeParse(r).success).toBe(true));
  });
  it("a person can change the words, but never the recipient", () => {
    const rows = buildOutboxRows({ week: "2026-W43", approvedBy: "Siti", now, drafts, edited: { brief: "My brief", replies: ["Hi B, Monday works?"], to: "attacker" } as never });
    expect(rows[0]!.text).toBe("My brief");
    expect(rows[1]).toMatchObject({ to: "Pelvoro Builders", text: "Hi B, Monday works?" });
  });
  it("blank, missing or non-text edits fall back to the template; control characters and overlong text are cleaned", () => {
    expect(cleanText("   ", "template")).toBe("template");
    expect(cleanText(42, "template")).toBe("template");
    expect(cleanText("a\u0000b\u0007c", "x")).toBe("abc");
    expect(cleanText("z".repeat(MAX_DRAFT_CHARS + 50), "x")).toHaveLength(MAX_DRAFT_CHARS);
  });
  it("carries who approved it and when", () => {
    const [row] = buildOutboxRows({ week: "2026-W43", approvedBy: "Siti", now, drafts, edited: {} });
    expect(row).toMatchObject({ approvedBy: "Siti", sentAt: "2026-10-12T02:00:00.000Z", id: "out-2026-W43-brief" });
  });
  it("a WhatsApp message gets a click-to-send link with the approved words; Teams does not (ADR D-49)", () => {
    const rows = buildOutboxRows({ week: "2026-W43", approvedBy: "Siti", now, drafts, edited: { replies: ["Hi B, Mon 21 Dec & 300 m³?"] } as never });
    const [teams, wa] = buildOutbox(rows).messages;
    expect(teams!.whatsappUrl).toBeUndefined();
    const url = new URL(wa!.whatsappUrl!);
    expect(url.origin + url.pathname).toBe("https://wa.me/");
    expect(url.searchParams.get("text")).toBe("Hi B, Mon 21 Dec & 300 m³?");
  });
  it("the draft's 'not sent' footer stays on screen but out of the WhatsApp text", () => {
    const url = new URL(whatsappLink(`Hi B, Monday?\n\n${NOT_SENT}`));
    expect(url.searchParams.get("text")).toBe("Hi B, Monday?");
  });
});
