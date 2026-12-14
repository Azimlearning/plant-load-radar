// Order lines a person adds to the board from a read message (L14, ADR D-31). Pure: no I/O, no clock.
// The form carries only the message text, which line, and the person's name. The server re-reads the text with the
// rules reader through the same pipeline as the inbox, so no figure is ever taken from the form. Only a firm line (it has
// a PO or call-off reference: the rule's eligibility step) with a matched party and a week inside the horizon is accepted.

import { processInbox, type Extractor, type ProcessedLine } from "@/capture/pipeline";
import type { KnownParty } from "@/capture/matching";
import type { InboxMessage } from "@/capture/types";
import { weekOfDate } from "@/core/weeks";
import type { CapturedRequest, SyntheticScenario } from "./schema";

export type CaptureRefusal = "name-required" | "no-line" | "not-matched" | "no-volume" | "no-date" | "not-firm" | "outside-horizon" | "already-on-board" | "full";

export type CaptureOutcome = { ok: true; request: CapturedRequest } | { ok: false; error: CaptureRefusal };

/** Why a line cannot go on the board, in words for the screen. */
export const CAPTURE_REFUSAL_TEXT: Record<CaptureRefusal, string> = {
  "name-required": "Type your name: every addition to the board is signed.",
  "no-line": "That line is not in the message any more. Read the message again.",
  "not-matched": "The customer or project is not matched to a known party. Type the customer's name to add them as a new outside customer, or ask who it is first.",
  "no-volume": "No volume was read, so there is nothing to allocate.",
  "no-date": "No needed-by date was read, so there is no week to put it in.",
  "not-firm": "Not a confirmed order: there is no PO or call-off reference. Only confirmed orders compete for capacity; ask the customer to confirm.",
  "outside-horizon": "The week it needs is before today's week or beyond the plan's horizon.",
  "already-on-board": "This order is already on the board for that week.",
  full: "This browser's demo storage is full. Reset the demo data in Settings.",
};

/** Is `code` one of the refusals above? For reading an error code back from an address. */
export const isCaptureRefusal = (code: unknown): code is CaptureRefusal => typeof code === "string" && code in CAPTURE_REFUSAL_TEXT;

const MAX_LINES = 50; // a sanity bound on typed input, not a business figure
const clean = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** The lines of a message, read the way the page read them (the model reader when it ran, else the rules reader). */
export function readLines(message: InboxMessage, known: KnownParty[], extract?: Extractor): ProcessedLine[] {
  return processInbox([message], known, extract).messages[0]?.lines.slice(0, MAX_LINES) ?? [];
}

const MAX_CUSTOMER_NAME = 60;
/** A new outside customer's id, from the name a person typed. */
export const newPartyId = (name: string): string => `new-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}`;

/** A name a person typed for a new outside customer, or null if it is not usable. A known party's name is that party. */
export function newCustomerFor(known: KnownParty[], raw: unknown): { partyId: string; name: string | null } | null {
  const name = clean(raw).replace(/\s+/g, " ");
  if (name.length < 2 || name.length > MAX_CUSTOMER_NAME || newPartyId(name) === "new-") return null;
  const lower = name.toLowerCase();
  const existing = known.find((k) => k.name.toLowerCase() === lower || (k.aliases ?? []).some((a) => a.toLowerCase() === lower));
  return existing ? { partyId: existing.id, name: null } : { partyId: newPartyId(name), name };
}

/** Check one read line. Returns the request it would add, or the reason it cannot. */
export function checkLine(s: SyntheticScenario, line: ProcessedLine | undefined, confirmedOn: string, newCustomer: { partyId: string; name: string | null } | null = null): CaptureOutcome {
  if (!line) return { ok: false, error: "no-line" };
  const partyId = line.party.chosen ?? newCustomer?.partyId ?? null;
  if (!partyId) return { ok: false, error: "not-matched" };
  const volume = line.line.volumeM3.value;
  if (volume === null || !Number.isFinite(volume) || volume <= 0) return { ok: false, error: "no-volume" };
  const by = line.line.neededBy.value;
  if (!by) return { ok: false, error: "no-date" };
  const reference = line.line.reference.value;
  if (line.line.tier !== "firm" || !reference) return { ok: false, error: "not-firm" };
  const out = place(s, partyId, weekOfDate(by), Math.round(volume), reference, confirmedOn);
  return out.ok && !line.party.chosen && newCustomer?.name ? { ok: true, request: { ...out.request, customerName: newCustomer.name } } : out;
}

/** The checks every addition shares: the week is in the horizon and not past, and the order is not already there. */
function place(s: SyntheticScenario, partyId: string, week: string, volumeM3: number, reference: string, confirmedOn: string): CaptureOutcome {
  const today = s.asOf ? weekOfDate(s.asOf) : null;
  if (!s.capacity.some((c) => c.week === week) || (today !== null && week < today)) return { ok: false, error: "outside-horizon" };
  if (s.requests.some((r) => r.partyId === partyId && r.week === week && r.volumeM3 === volumeM3)) return { ok: false, error: "already-on-board" };
  const side = s.projects.some((p) => p.projectId === partyId) ? "internal" : "external";
  const id = `cap-${partyId}-${week}-${reference}`.replace(/[^A-Za-z0-9-]/g, "-");
  return { ok: true, request: { id, createdAt: `${confirmedOn}T00:00:00.000Z`, week, side, partyId, volumeM3, confirmedOn, addedBy: "", reference } };
}

const MAX_BOOK_M3 = 100_000; // a sanity bound on typed input, not a business figure
const MAX_REFERENCE = 40;
const WEEK_RE = /^\d{4}-W\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A booking a person makes or completes (Ask the board's "Book it", the inbox's "Complete and add"; ADR D-34). Every
 * field is the person's and every one is checked here: a known party, a whole volume, a week (or a date in it) inside
 * the horizon, and a PO or call-off reference, so only confirmed orders compete.
 */
export function checkBooking(s: SyntheticScenario, known: KnownParty[], f: { party: unknown; week?: unknown; date?: unknown; volume: unknown; reference: unknown; name: unknown }, now: string): CaptureOutcome {
  const addedBy = clean(f.name);
  if (!addedBy || addedBy.length > 80) return { ok: false, error: "name-required" };
  const partyId = clean(f.party);
  if (!known.some((k) => k.id === partyId)) return { ok: false, error: "not-matched" };
  const volume = Number(clean(f.volume));
  if (!Number.isInteger(volume) || volume <= 0 || volume > MAX_BOOK_M3) return { ok: false, error: "no-volume" };
  const week = WEEK_RE.test(clean(f.week)) ? clean(f.week) : DATE_RE.test(clean(f.date)) ? weekOfDate(clean(f.date)) : "";
  if (!week) return { ok: false, error: "no-date" };
  const reference = clean(f.reference);
  if (!reference || reference.length > MAX_REFERENCE) return { ok: false, error: "not-firm" };
  const out = place(s, partyId, week, volume, reference, (s.asOf ?? now).slice(0, 10));
  return out.ok ? { ok: true, request: { ...out.request, addedBy, createdAt: now } } : out;
}

/** The full check the server action runs: name, then the re-read line. */
export function checkCaptured(s: SyntheticScenario, known: KnownParty[], message: InboxMessage, lineIndex: unknown, name: unknown, now: string, extract?: Extractor, newCustomer?: unknown): CaptureOutcome {
  const addedBy = clean(name);
  if (!addedBy || addedBy.length > 80) return { ok: false, error: "name-required" };
  const index = Number(clean(lineIndex));
  const lines = readLines(message, known, extract);
  const out = checkLine(s, Number.isInteger(index) && index >= 0 ? lines[index] : undefined, message.receivedAt.slice(0, 10), newCustomerFor(known, newCustomer));
  return out.ok ? { ok: true, request: { ...out.request, addedBy, createdAt: now } } : out;
}

/** The scenario with a visitor's captured lines added as requests. A line already present (same id) is not added twice. */
export function applyCaptured(s: SyntheticScenario, captured: readonly CapturedRequest[]): SyntheticScenario {
  if (captured.length === 0) return s;
  const ids = new Set(s.requests.map((r) => r.id));
  const fresh = captured.filter((c) => !ids.has(c.id) && ids.add(c.id));
  // A new outside customer a person named (ADR D-48): priced at the dataset's average price and cost per m3, an assumption shown as such.
  const avg = (f: (c: SyntheticScenario["customers"][number]) => number) => s.customers.reduce((a, c) => a + f(c), 0) / s.customers.length;
  const customers = [...s.customers];
  for (const c of fresh) {
    if (c.customerName && !customers.some((k) => k.customerId === c.partyId) && !s.projects.some((p) => p.projectId === c.partyId)) {
      customers.push({ customerId: c.partyId, name: c.customerName, pricePerM3RM: avg((k) => k.pricePerM3RM), variableCostPerM3RM: avg((k) => k.variableCostPerM3RM), keyAccount: false, lossRiskRM: 0 });
    }
  }
  const known = new Set([...customers.map((k) => k.customerId), ...s.projects.map((p) => p.projectId)]);
  const added = fresh.filter((c) => known.has(c.partyId)).map((c) => ({ id: c.id, week: c.week, side: c.side, partyId: c.partyId, volumeM3: c.volumeM3, confirmedOn: c.confirmedOn }));
  return { ...s, customers, requests: [...s.requests, ...added] };
}
