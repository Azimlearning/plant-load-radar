import { describe, expect, it } from "vitest";
import { recommend } from "@/core/planner";
import { applyCaptured, checkBooking, checkCaptured } from "./captured";
import { loadCaptureInputs } from "./inbox";
import { loadJsonDataset } from "./loaders";
import { ACTIVE_SCENARIO_FILE } from "./active";
import { SyntheticScenarioSchema } from "./schema";
import { toPlannedWeekCapacities, toPricedRequests } from "./scenario";
import { demoReceivedAt } from "./try";

const s = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
const { known } = loadCaptureInputs();
const NOW = "2026-12-07T02:00:00.000Z";
const msg = (text: string) => ({ id: "captured", channel: "whatsapp" as const, receivedAt: demoReceivedAt(s), sender: "test", text });

describe("adding a read line to the board", () => {
  it("accepts a firm, matched line in the horizon and re-reads every figure from the text", () => {
    const out = checkCaptured(s, known, msg("Mervandi - 800 m3 AAC 100mm Thu 24 Dec. PO C-118 confirmed, thanks"), "0", "Aina", NOW);
    expect(out).toMatchObject({ ok: true, request: { partyId: "contractor-c", side: "external", volumeM3: 800, week: "2026-W52", addedBy: "Aina", reference: "PO C-118" } });
  });
  it("then the request is on the board and priced like any other", () => {
    const out = checkCaptured(s, known, msg("Mervandi - 800 m3 AAC 100mm Thu 24 Dec. PO C-118 confirmed, thanks"), "0", "Aina", NOW);
    if (!out.ok) throw new Error(out.error);
    const next = applyCaptured(s, [out.request, out.request]);
    expect(next.requests.filter((r) => r.id === out.request.id)).toHaveLength(1);
    const priced = toPricedRequests(next).find((r) => r.id === out.request.id);
    expect(priced?.deferralCostRM(0)).toBeGreaterThan(0);
    expect(() => recommend(toPlannedWeekCapacities(next), toPricedRequests(next))).not.toThrow();
  });
  it("refuses without a name", () => {
    expect(checkCaptured(s, known, msg("Mervandi - 800 m3 AAC 100mm Thu 24 Dec. PO C-118 confirmed"), "0", "  ", NOW)).toEqual({ ok: false, error: "name-required" });
  });
  it("refuses a line with no PO or call-off reference: only confirmed orders compete", () => {
    expect(checkCaptured(s, known, msg("Boss need 500 m3 AAC 100mm for Zelvina by Tue 15 Dec. When can ya?"), "0", "Aina", NOW)).toMatchObject({ ok: false });
  });
  it("refuses an order already on the board", () => {
    expect(checkCaptured(s, known, msg("Pelvoro: please deliver 600 m3 AAC 150mm on Wed 16 Dec. PO B-2231 confirmed."), "0", "Aina", NOW)).toEqual({ ok: false, error: "already-on-board" });
  });
  it("refuses a line index that is not in the message", () => {
    expect(checkCaptured(s, known, msg("Mervandi - 800 m3 AAC 100mm Thu 24 Dec. PO C-118 confirmed"), "7", "Aina", NOW)).toEqual({ ok: false, error: "no-line" });
  });
  it("refuses an unknown party", () => {
    expect(checkCaptured(s, known, msg("Zeta Builders - 800 m3 AAC 100mm Thu 24 Dec. PO Z-1 confirmed"), "0", "Aina", NOW)).toEqual({ ok: false, error: "not-matched" });
  });
});

describe("a booking a person makes or completes (D-34)", () => {
  const ok = { party: "contractor-c", week: "2026-W52", volume: "800", reference: "PO C-900", name: "Aina" };
  it("accepts a known party, a whole volume, a week in the horizon and a reference", () => {
    expect(checkBooking(s, known, ok, NOW)).toMatchObject({ ok: true, request: { partyId: "contractor-c", week: "2026-W52", volumeM3: 800, side: "external", addedBy: "Aina", reference: "PO C-900" } });
  });
  it("takes a date instead of a week", () => {
    expect(checkBooking(s, known, { ...ok, week: "", date: "2026-12-24" }, NOW)).toMatchObject({ ok: true, request: { week: "2026-W52" } });
  });
  it("refuses an unknown party, a bad volume, no week, no reference, no name", () => {
    expect(checkBooking(s, known, { ...ok, party: "zeta" }, NOW)).toEqual({ ok: false, error: "not-matched" });
    expect(checkBooking(s, known, { ...ok, volume: "12.5" }, NOW)).toEqual({ ok: false, error: "no-volume" });
    expect(checkBooking(s, known, { ...ok, week: "" }, NOW)).toEqual({ ok: false, error: "no-date" });
    expect(checkBooking(s, known, { ...ok, reference: " " }, NOW)).toEqual({ ok: false, error: "not-firm" });
    expect(checkBooking(s, known, { ...ok, name: "" }, NOW)).toEqual({ ok: false, error: "name-required" });
  });
  it("refuses a week outside the horizon", () => {
    expect(checkBooking(s, known, { ...ok, week: "2030-W01" }, NOW)).toEqual({ ok: false, error: "outside-horizon" });
  });
});

describe("a new outside customer a person names (ADR D-48)", () => {
  const text = "Zephyr Builders: 120 m3 AAC 100mm on Thu 24 Dec, PO 5521";
  it("is refused without a name, and added with one", () => {
    expect(checkCaptured(s, known, msg(text), "0", "Aina", NOW)).toEqual({ ok: false, error: "not-matched" });
    const out = checkCaptured(s, known, msg(text), "0", "Aina", NOW, undefined, "Zephyr Builders");
    expect(out).toMatchObject({ ok: true, request: { partyId: "new-zephyr-builders", side: "external", customerName: "Zephyr Builders", volumeM3: 120 } });
  });
  it("a typed name that is a known party is that party, not a new one", () => {
    const out = checkCaptured(s, known, msg("Someone: 120 m3 AAC 100mm on Thu 24 Dec, PO 5521"), "0", "Aina", NOW, undefined, "Pelvoro Builders");
    expect(out).toMatchObject({ ok: true, request: { partyId: "contractor-b" } });
    expect(out.ok && out.request.customerName).toBeFalsy();
  });
  it("joins the scenario priced at the dataset's average, and the planner ranks it", () => {
    const out = checkCaptured(s, known, msg(text), "0", "Aina", NOW, undefined, "Zephyr Builders");
    if (!out.ok) throw new Error(out.error);
    const next = applyCaptured(s, [out.request]);
    const card = next.customers.find((c) => c.customerId === "new-zephyr-builders")!;
    const avg = s.customers.reduce((a, c) => a + c.pricePerM3RM, 0) / s.customers.length;
    expect(card.pricePerM3RM).toBeCloseTo(avg);
    expect(SyntheticScenarioSchema.safeParse(next).success).toBe(true);
    expect(toPricedRequests(next).find((r) => r.id === out.request.id)?.deferralCostRM(0)).toBeGreaterThan(0);
  });
  it("a request for a party nobody named is dropped, not crashed on", () => {
    const next = applyCaptured(s, [{ id: "x", createdAt: NOW, week: s.capacity[0]!.week, side: "external", partyId: "new-ghost", volumeM3: 10, confirmedOn: "2026-12-07", addedBy: "A", reference: "PO 1" }]);
    expect(next.requests.some((r) => r.partyId === "new-ghost")).toBe(false);
  });
});
