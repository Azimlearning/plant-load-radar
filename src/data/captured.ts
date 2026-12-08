// Order lines a person adds to the board from a read message (L14, ADR D-31). Pure: no I/O, no clock.
// The form carries only the message text, which line, and the person's name. The server re-reads the text with the
// rules reader through the same pipeline as the inbox, so no figure is ever taken from the form. Only a firm line (it has
// a PO or call-off reference: the rule's eligibility step) with a matched party and a week inside the horizon is accepted.

import { processInbox, type ProcessedLine } from "@/capture/pipeline";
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
  "not-matched": "The customer or project is not matched to a known party. A person must confirm who it is first.",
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

export function readLines(message: InboxMessage, known: KnownParty[]): ProcessedLine[] {
  return processInbox([message], known).messages[0]?.lines.slice(0, MAX_LINES) ?? [];
}

/** Check one read line. Returns the request it would add, or the reason it cannot. */
export function checkLine(s: SyntheticScenario, line: ProcessedLine | undefined, confirmedOn: string): CaptureOutcome {
  if (!line) return { ok: false, error: "no-line" };
  const partyId = line.party.chosen;
  if (!partyId) return { ok: false, error: "not-matched" };
  const volume = line.line.volumeM3.value;
  if (volume === null || !Number.isFinite(volume) || volume <= 0) return { ok: false, error: "no-volume" };
  const by = line.line.neededBy.value;
  if (!by) return { ok: false, error: "no-date" };
  const reference = line.line.reference.value;
  if (line.line.tier !== "firm" || !reference) return { ok: false, error: "not-firm" };
  return place(s, partyId, weekOfDate(by), Math.round(volume), reference, confirmedOn);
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
export function checkCaptured(s: SyntheticScenario, known: KnownParty[], message: InboxMessage, lineIndex: unknown, name: unknown, now: string): CaptureOutcome {
  const addedBy = clean(name);
  if (!addedBy || addedBy.length > 80) return { ok: false, error: "name-required" };
  const index = Number(clean(lineIndex));
  const lines = readLines(message, known);
  const out = checkLine(s, Number.isInteger(index) && index >= 0 ? lines[index] : undefined, message.receivedAt.slice(0, 10));
  return out.ok ? { ok: true, request: { ...out.request, addedBy, createdAt: now } } : out;
}

/** The scenario with a visitor's captured lines added as requests. A line already present (same id) is not added twice. */
export function applyCaptured(s: SyntheticScenario, captured: readonly CapturedRequest[]): SyntheticScenario {
  if (captured.length === 0) return s;
  const ids = new Set(s.requests.map((r) => r.id));
  const added = captured.filter((c) => !ids.has(c.id) && ids.add(c.id)).map((c) => ({ id: c.id, week: c.week, side: c.side, partyId: c.partyId, volumeM3: c.volumeM3, confirmedOn: c.confirmedOn }));
  return { ...s, requests: [...s.requests, ...added] };
}
