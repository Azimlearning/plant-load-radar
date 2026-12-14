// The requests table's view-model (ADR D-28): every new request competing for capacity, plus the confirmed orders
// already holding it, each with its status from the same rule the allocation page runs. All money comes from the
// calculator via toPricedRequests; every displayed figure goes through `Figures`. Sort keys are raw numbers used only
// for ordering, never displayed.

import { pctOf, type SegmentDatum, type Tone } from "./chart";
import { formatDayShort } from "@/core/dates";
import { coveredByPrebuild, recommend } from "@/core/planner";
import { weekStart } from "@/core/weeks";
import { Figures } from "./board";
import { toPlannedWeekCapacities, toPricedRequests, toWeekCapacities } from "./scenario";
import type { LedgerRow, SyntheticScenario } from "./schema";

export type RequestStatus = "Decision needed" | "Decided" | "Fits" | "Covered by build-ahead" | "Confirmed order";

export interface RequestRow {
  id: string;
  kind: "request" | "confirmed";
  party: string;
  side: "Internal project" | "Outside customer";
  week: string;
  weekKey: string;
  weekStarts: string;
  volume: string;
  volumeM3: number;
  /** Ringgit lost if this request waits one more week (calculator), or "—" for confirmed orders. */
  waitCost: string;
  waitCostRM: number;
  waitMeaning: string;
  /** Revenue for an outside order (not margin), shown separately so the two are not conflated. */
  orderValue: string;
  confirmedOn: string;
  status: RequestStatus;
  /** Rank within its contested week (1 = allocated first), or "" outside contested weeks. */
  priority: string;
  recommendation: string;
  href: string;
}

export interface RequestsModel {
  banner: string;
  title: string;
  intro: string;
  rows: RequestRow[];
  weeks: { key: string; label: string }[];
  counts: { open: string; contested: string; confirmed: string };
  /** New requested volume split by status, as one segmented bar. */
  byStatus: SegmentDatum[];
  allowedFigures: string[];
}

const DASH = "—";

export function buildRequests(s: SyntheticScenario, ledger: readonly LedgerRow[]): RequestsModel {
  const fig = new Figures(s.weekLabel);
  const priced = new Map(toPricedRequests(s).map((r) => [r.id, r] as const));
  const recs = recommend(toPlannedWeekCapacities(s), [...priced.values()]);
  const covered = new Set(coveredByPrebuild(toWeekCapacities(s), [...priced.values()], s.plannerSettings.stockCapM3).map((c) => c.week));
  const decided = new Map(ledger.map((r) => [r.week, r] as const));
  const names = new Map<string, string>([...s.projects.map((p) => [p.projectId, p.name] as const), ...s.customers.map((c) => [c.customerId, c.name] as const)]);
  const customers = new Map(s.customers.map((c) => [c.customerId, c] as const));

  // Rank and outcome per request, from the rule's answer for its week.
  const outcome = new Map<string, { rank: number; text: string }>();
  for (const r of recs) {
    r.served.forEach((e, i) => outcome.set(e.requestId, { rank: i + 1, text: `Serve in ${fig.week(r.week)}` }));
    r.deferred.forEach((e, i) => outcome.set(e.requestId, { rank: r.served.length + i + 1, text: e.movedTo ? `Move to ${fig.week(e.movedTo)}` : "No free week in horizon" }));
  }
  const contestedWeeks = new Set(recs.map((r) => r.week));

  const requestRows: RequestRow[] = s.requests.map((r) => {
    const p = priced.get(r.id)!;
    const cost = p.deferralCostRM(0);
    const o = outcome.get(r.id);
    const status: RequestStatus = contestedWeeks.has(r.week) ? (decided.has(r.week) ? "Decided" : "Decision needed") : covered.has(r.week) ? "Covered by build-ahead" : "Fits";
    const customer = r.side === "external" ? customers.get(r.partyId) : undefined;
    return {
      id: r.id,
      kind: "request",
      party: names.get(r.partyId) ?? r.partyId,
      side: r.side === "internal" ? "Internal project" : "Outside customer",
      week: fig.week(r.week),
      weekKey: r.week,
      weekStarts: fig.text(formatDayShort(weekStart(r.week))),
      volume: fig.m3(r.volumeM3),
      volumeM3: r.volumeM3,
      waitCost: fig.rm(cost),
      waitCostRM: cost,
      waitMeaning:
        r.side === "internal"
          ? cost === 0
            ? "No extra cost: the project still has float to absorb a week."
            : "Estimated extra late-handover cost if the project waits one more week (exposure, not an attributable loss)."
          : "Contribution margin at risk if the order waits (plus key-account risk where set). Not revenue.",
      orderValue: customer ? fig.rm(customer.pricePerM3RM * r.volumeM3) : DASH,
      confirmedOn: fig.text(formatDayShort(r.confirmedOn)),
      status,
      priority: o ? fig.n(o.rank) : "",
      recommendation: o ? o.text : status === "Covered by build-ahead" ? "Fulfil from build-ahead stock" : "Fulfil: within capacity",
      href: status === "Decision needed" ? "/decisions" : status === "Decided" ? "/ledger" : "/board",
    };
  });

  const confirmedRows: RequestRow[] = s.firmOrders.map((o) => ({
    id: o.id,
    kind: "confirmed",
    party: names.get(o.partyId) ?? o.partyId,
    side: o.side === "internal" ? "Internal project" : "Outside customer",
    week: fig.week(o.week),
    weekKey: o.week,
    weekStarts: fig.text(formatDayShort(weekStart(o.week))),
    volume: fig.m3(o.volumeM3),
    volumeM3: o.volumeM3,
    waitCost: DASH,
    waitCostRM: -1,
    waitMeaning: "Confirmed orders are committed volume: never bumped, so no waiting cost is computed.",
    orderValue: DASH,
    confirmedOn: DASH,
    status: "Confirmed order",
    priority: "",
    recommendation: "Committed: produce as booked",
    href: "/board",
  }));

  const STATUS_TONE: [RequestStatus, Tone][] = [["Decision needed", "short"], ["Decided", "muted"], ["Covered by build-ahead", "s1"], ["Fits", "s2"]];
  const totalNew = requestRows.reduce((t, r) => t + r.volumeM3, 0);
  const byStatus: SegmentDatum[] = STATUS_TONE.map(([status, tone]) => {
    const v = requestRows.filter((r) => r.status === status).reduce((t, r) => t + r.volumeM3, 0);
    return { name: status, pct: pctOf(v, totalNew), tone, value: fig.m3(v) };
  }).filter((x) => x.pct > 0);
  const weeks = [...new Set([...requestRows, ...confirmedRows].map((r) => r.weekKey))].sort().map((k) => ({ key: k, label: s.weekLabel ? fig.week(k) : `${fig.week(k)} (${k.slice(0, 4)})` }));
  return {
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.",
    title: "Capacity requests",
    intro: (() => { const contested = requestRows.filter((r) => r.status === "Decision needed").length; return `${fig.n(requestRows.length)} open ${requestRows.length === 1 ? "request" : "requests"}${contested ? ` · ${fig.n(contested)} in a shortfall week require approval` : " · all fit"}.`; })(),
    rows: [...requestRows, ...confirmedRows],
    weeks,
    counts: {
      open: fig.n(requestRows.length),
      contested: fig.n(requestRows.filter((r) => r.status === "Decision needed").length),
      confirmed: fig.n(confirmedRows.length),
    },
    byStatus,
    allowedFigures: fig.all(),
  };
}
