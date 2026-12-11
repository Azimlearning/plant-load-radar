// Supply Assurance contracts (ADR D-38). Pure: no I/O, no clock. A contract's volume is held like a reserved slot
// (`scenario.assured`), so the rule never takes it back and no rule changes. Only outside customers can sign one.

import { weekBalances } from "@/core/planner";
import { earliestReservableWeek } from "./calloffs";
import { toPricedRequests, toWeekCapacities } from "./scenario";
import type { AssuranceContract, SyntheticScenario } from "./schema";

export type AssuranceRefusal = "name-required" | "unknown-customer" | "bad-week" | "too-soon" | "bad-weeks" | "past-horizon" | "bad-volume" | "no-room" | "already-signed" | "no-policy";
export type AssuranceOutcome = { ok: true; contract: AssuranceContract } | { ok: false; error: AssuranceRefusal };

const MAX_M3_PER_WEEK = 100_000; // a sanity bound on typed input, not a business figure
const clean = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const int = (v: unknown): number | null => {
  const raw = clean(v);
  const n = Number(raw);
  return raw !== "" && Number.isInteger(n) ? n : null;
};

/** The weeks a contract covers, in plan order. */
export function contractWeeks(s: SyntheticScenario, startWeek: string, weeks: number): string[] {
  const all = s.capacity.map((c) => c.week).sort();
  const i = all.indexOf(startWeek);
  return i < 0 ? [] : all.slice(i, i + weeks);
}

/** The scenario with signed contracts held as committed volume. */
export function applyAssurance(s: SyntheticScenario, contracts: readonly AssuranceContract[]): SyntheticScenario {
  if (contracts.length === 0) return s;
  const held = contracts.flatMap((c) => contractWeeks(s, c.startWeek, c.weeks).map((week) => ({ id: `${c.id}-${week}`, customerId: c.customerId, week, m3: c.m3PerWeek })));
  return { ...s, assured: [...(s.assured ?? []), ...held] };
}

/** Check a typed contract. Every refusal is a code; the page prints fixed text for it. */
export function checkAssurance(s: SyntheticScenario, input: { customerId: unknown; startWeek: unknown; weeks: unknown; m3PerWeek: unknown; signedBy: unknown }, maxWeeks: number, existing: readonly AssuranceContract[], now: () => Date = () => new Date()): AssuranceOutcome {
  const refuse = (error: AssuranceRefusal): AssuranceOutcome => ({ ok: false, error });
  const earliest = earliestReservableWeek(s);
  if (!earliest) return refuse("no-policy");
  const signedBy = clean(input.signedBy);
  if (signedBy === "") return refuse("name-required");
  const customerId = clean(input.customerId);
  if (!s.customers.some((c) => c.customerId === customerId)) return refuse("unknown-customer");
  const startWeek = clean(input.startWeek);
  if (!s.capacity.some((c) => c.week === startWeek)) return refuse("bad-week");
  if (startWeek < earliest) return refuse("too-soon");
  const weeks = int(input.weeks);
  if (weeks === null || weeks <= 0 || weeks > maxWeeks) return refuse("bad-weeks");
  const covered = contractWeeks(s, startWeek, weeks);
  if (covered.length < weeks) return refuse("past-horizon");
  const m3PerWeek = int(input.m3PerWeek);
  if (m3PerWeek === null || m3PerWeek <= 0 || m3PerWeek > MAX_M3_PER_WEEK) return refuse("bad-volume");
  const id = `assure-${customerId}-${startWeek}`;
  if (existing.some((c) => c.id === id)) return refuse("already-signed");
  const spare = new Map(weekBalances(toWeekCapacities(s), toPricedRequests(s)).map((b) => [b.week, b.spareM3] as const));
  if (covered.some((w) => m3PerWeek > (spare.get(w) ?? 0))) return refuse("no-room");
  return { ok: true, contract: { id, createdAt: now().toISOString(), customerId, startWeek, weeks, m3PerWeek, signedBy } };
}

export const ASSURANCE_REFUSAL_TEXT: Record<AssuranceRefusal | "unknown", string> = {
  "name-required": "Nothing was signed: type the name of the person agreeing the contract.",
  "unknown-customer": "Nothing was signed: choose an outside customer from the list. Internal projects are never charged.",
  "bad-week": "Nothing was signed: choose a start week from the list.",
  "too-soon": "Nothing was signed: a contract must start as far ahead as a reserved slot, so it never takes a week that is already short.",
  "bad-weeks": "Nothing was signed: choose how many weeks it covers, within the plan's horizon.",
  "past-horizon": "Nothing was signed: the contract runs past the last week on the plan.",
  "bad-volume": "Nothing was signed: type a whole number of cubic metres a week, more than zero.",
  "no-room": "Nothing was signed: at least one of those weeks has less spare than that after confirmed orders, reservations and other contracts.",
  "already-signed": "Nothing was signed: that customer already has a contract starting that week.",
  "no-policy": "Nothing was signed: this scenario has no lead-time policy.",
  unknown: "Nothing was signed.",
};
