// The board's view-model: everything the screen shows, already computed and formatted.
//
// Honesty mechanism (CLAUDE.md hard constraint #1): the React component only lays out strings from this
// model. Every number in those strings is produced through `Figures`, which also records it, so a test
// can render the page and fail if any figure on screen is missing from `allowedFigures`.

import { marginSensitivity, type Sensitivity } from "./sensitivity";
import { dailyDelayRateRM } from "@/core/costs";
import { formatDayShort } from "@/core/dates";
import { pctOf, type BulletDatum } from "./chart";
import { coveredByPrebuild, prebuildAlternative, recommend, weekBalances, type Recommendation, type WeekBalance } from "@/core/planner";
import type { Week } from "@/core/types";
import { weekNumberOf, weekStart, type WeekLabel } from "@/core/weeks";
import { toPlannedWeekCapacities, toPricedRequests, toWeekCapacities, withProjectFloat } from "./scenario";
import type { CallOff, SyntheticScenario } from "./schema";
import { slotViews, type SlotView } from "./slots";
import { buildStrip, type Strip } from "./load";

const MINUS = "−"; // a real minus sign, so "-" is never read as a hyphen
const TICK_TARGET = 4; // roughly how many gridlines per side

/** Formats numbers and remembers every one it formats. */
export class Figures {
  private readonly seen = new Set<string>();

  /** `weekLabel`: the plan's own week numbering (ADR D-36); without it, weeks are named by their ISO number. */
  constructor(private readonly weekLabel?: WeekLabel) {}

  /** A whole number with thousands separators. Signs are not part of the recorded figure. */
  n(x: number): string {
    const s = String(Math.round(Math.abs(x))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    this.seen.add(s);
    return s;
  }
  /** A number with up to `digits` decimals, trailing zeros dropped ("0.5", "1"). Every part is recorded. */
  dec(x: number, digits = 1): string {
    const s = Number(x.toFixed(digits)).toString();
    return this.text(s);
  }
  m3(x: number): string {
    return `${this.n(x)} m³`;
  }
  rm(x: number): string {
    return `RM${this.n(x)}`;
  }
  signed(x: number): string {
    return `${x < 0 ? MINUS : ""}${this.n(x)}`;
  }
  /** "Week 43" from "2026-W43", or from the plan's own numbering when it has one. */
  week(w: Week): string {
    return `Week ${this.n(weekNumberOf(w, this.weekLabel))}`;
  }
  /** The "W43" form used on chart axes (pattern-stripped by the honesty test as a week label). */
  shortWeek(w: Week): string {
    return `W${String(weekNumberOf(w, this.weekLabel)).padStart(2, "0")}`;
  }
  /** Text read out of a message (a quantity, a PO number, a thickness). These are data we quoted, not calculator
   *  output; registering them lets the honesty test tell them apart from a number nobody can account for. */
  text(s: string): string {
    for (const m of s.matchAll(/\d{1,3}(?:,\d{3})+|\d+/g)) this.seen.add(m[0]);
    return s;
  }
  all(): string[] {
    return [...this.seen].sort();
  }
}


export interface Kpi {
  id: string;
  label: string;
  value: string;
  note: string;
}

export interface Bar {
  week: Week;
  short: string;
  spareM3: number;
  kind: "spare" | "short";
  contested: boolean;
  /** A short week that building ahead covers completely: shown red (it is short) but not a decision. */
  covered: boolean;
  /** Direct label: only on short weeks and the largest spare week (never on every bar). */
  label: string | null;
  /** Plain-language description for screen readers and the table twin. */
  aria: string;
}

export interface Chart {
  /** The axis runs from -extent to +extent, in m3. */
  extentM3: number;
  ticks: { m3: number; label: string }[];
  bars: Bar[];
  summary: string;
}

export interface Line {
  who: string;
  side: "internal" | "external";
  volume: string;
  value: string;
  /** What the ringgit figure means for this party. */
  valueMeaning: string;
  /** Where a moved request ends up. */
  to?: string;
  /** The Monday that week starts, "Mon 26 Oct", for a reply that promises a date. */
  toDate?: string;
}

export interface PrebuildView {
  stockCap: string;
  covers: string;
  stillShort: string;
  moves: string[];
  /** False when no earlier week has spare capacity to build ahead. */
  possible: boolean;
  dissolves: boolean;
  served: Line[];
  moved: Line[];
}

export interface RecommendationView {
  week: Week;
  weekName: string;
  /** Set once a person has decided this week; the board then shows who, not a button. */
  decided: { by: string; when: string; mode: string } | null;
  headline: string;
  freeText: string;
  wantedText: string;
  served: Line[];
  moved: Line[];
  prebuild: PrebuildView;
  /** The signature load strip for this week (ADR D-29). Optional so hand-built views (tests, drafts) can leave it out. */
  strip?: Strip;
}

export interface TableRow {
  who: string;
  side: string;
  volume: string;
  detail: string;
}

export interface CoveredView {
  weekName: string;
  headline: string;
  moves: string[];
  note: string;
}

export interface WhatIfView {
  title: string;
  intro: string;
  headline: string;
  served: Line[];
  moved: Line[];
  note: string;
}

export interface BoardModel {
  title: string;
  plant: string;
  product: string;
  range: string;
  banner: string;
  kpis: Kpi[];
  chart: Chart;
  /** The same weeks as bullet bars (L30). */
  bullets: BulletDatum[];
  recommendations: RecommendationView[];
  /** Short weeks that building ahead covers completely (slide 9): no decision, a plan the huddle confirms. */
  covered: CoveredView[];
  /** Read-only: what the rule would do if a project had float (slide 7's second example), or null. */
  whatIf: WhatIfView | null;
  /** How much the first open week's call depends on the outside margin assumption, or null (ADR D-26). */
  sensitivity: Sensitivity | null;
  /** The requests competing in the first contested week, plus the committed volume beneath them. */
  focus: { weekName: string; committed: string; rows: TableRow[] } | null;
  weekTable: { week: string; capacity: string; committed: string; free: string; wanted: string; spare: string }[];
  /** The weeks beyond the default view (slide 9 draws six): a link to show or hide them, or null when there are none. */
  horizon: { showingAll: boolean; hidden: string; href: string; label: string } | null;
  /** Capacity held for projects that confirmed call-offs ahead (slide 7, guardrail 2), seeded and the visitor's own. */
  slots: { rows: SlotView[]; note: string } | null;
  /** Shown beside the Approve and Change buttons. */
  actionsNote: string;
  /** The orders-to-check strip under the chart, or null when no capture source is given. */
  orders: { title: string; note: string; rows: { who: string; what: string; tier: string; why: string }[] } | null;
  notBuilt: string;
  /** Every figure that may appear on screen, as formatted ("2,000"). */
  allowedFigures: string[];
}

/** A tick step of 1, 2 or 5 x 10^k that gives about `target` ticks across `max`. */
export function niceStep(max: number, target: number = TICK_TARGET): number {
  if (max <= 0) return 1;
  const raw = max / target;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * pow; // standard 1-2-5 rounding
}

/** Names and the formatted ringgit lines for a recommendation: shared by the board and the decisions page. */
export function lineFormatter(s: SyntheticScenario, fig: Figures) {
  const names = new Map<string, string>([...s.projects.map((p) => [p.projectId, p.name] as const), ...s.customers.map((c) => [c.customerId, c.name] as const)]);
  const requestById = new Map(s.requests.map((r) => [r.id, r]));
  const who = (requestId: string): string => names.get(requestById.get(requestId)!.partyId) ?? requestId;
  const lossRisk = new Map(s.customers.map((c) => [c.customerId, c.lossRiskRM] as const));
  const cards = new Map(s.projects.map((p) => [p.projectId, p] as const));

  /** What the ringgit figure means for this particular request (it differs for zero-cost and key-account cases). */
  const meaning = (e: { requestId: string; side: "internal" | "external"; valueRM: number }): string => {
    if (e.side === "internal") {
      if (e.valueRM === 0) return "no extra cost: the project has float to absorb a week";
      // Show the working (slide 7: "RM145k a day × 3 days"): the daily late-handover rate, and the days of slip it is charged for.
      const card = cards.get(requestById.get(e.requestId)!.partyId);
      const rate = card ? dailyDelayRateRM(card) : 0;
      const working = rate > 0 ? ` (${fig.rm(rate)} a day × ${fig.dec(e.valueRM / rate)} days of slip)` : "";
      return `extra late-handover cost of one more week's wait${working}`;
    }
    return (lossRisk.get(requestById.get(e.requestId)!.partyId) ?? 0) > 0 ? "margin plus the risk of losing a key account" : "margin at risk";
  };

  const line = (e: { requestId: string; side: "internal" | "external"; volumeM3: number; valueRM: number }, to?: Week | null): Line => ({
    who: who(e.requestId),
    side: e.side,
    volume: fig.m3(e.volumeM3),
    value: fig.rm(e.valueRM),
    valueMeaning: meaning(e),
    ...(to === undefined ? {} : { to: to === null ? "no free week in this horizon" : fig.week(to) }),
    ...(to ? { toDate: fig.text(formatDayShort(weekStart(to))) } : {}),
  });
  const servedLines = (r: Recommendation): Line[] => r.served.map((e) => line(e));
  const movedLines = (r: Recommendation): Line[] => r.deferred.map((e) => line(e, e.movedTo));
  return { names, who, line, servedLines, movedLines };
}

/** What the capture pipeline found, for the board's "Orders to check" tile. */
export interface CaptureSummary {
  needsPerson: number;
  lines: number;
  /** A few order lines a person has to check, as read by the capture pipeline (raw values; the board formats them). */
  preview?: { who: string | null; product: string | null; volumeM3: number | null; tier: string; why: string }[];
}

/** What the ledger holds, for the board: decided weeks and who decided them. */
export interface LedgerSummaryInput {
  rows: readonly { week: string; approvedBy: string; decidedAt: string; mode: string; servedValueRM: number }[];
}

/** Slide 7's second example: the same week with a project given float. Read-only; same rule, same calculator. */
function whatIfView(s: SyntheticScenario, fig: Figures, week: Week | undefined): WhatIfView | null {
  if (!s.whatIf || !week) return null;
  const { projectId, floatDays } = s.whatIf;
  const card = s.projects.find((p) => p.projectId === projectId)!;
  const changed = withProjectFloat(s, projectId, floatDays);
  const rec = recommend(toPlannedWeekCapacities(changed), toPricedRequests(changed)).find((r) => r.week === week);
  if (!rec) return null;
  const fmt = lineFormatter(changed, fig);
  return {
    title: `What if ${card.name} had ${fig.n(floatDays)} days of float?`,
    intro: "Same week, same rule, same calculator. Only the project's float changes. Nothing here is recorded.",
    headline: `${fig.week(rec.week)}: ${fig.m3(rec.shortM3)} shortfall remaining`,
    served: fmt.servedLines(rec),
    moved: fmt.movedLines(rec),
    note: `A project with float can absorb a short wait, so its cost of delay is ${fig.rm(0)} and an outside order can go first. The rule protects outside margin too.`,
  };
}

/** The seeded demo history, summed (see src/data/history.ts): shown as a labelled tile, never as a measured result. */
export interface HistoryInput {
  count: number;
  totalRM: number;
}

/** What the visitor chose to see: all the weeks in the data, and the call-offs they confirmed (for the slot list). */
export interface BoardView {
  allWeeks?: boolean;
  callOffs?: readonly CallOff[];
}

export function buildBoard(s: SyntheticScenario, capture?: CaptureSummary, ledger: LedgerSummaryInput["rows"] = [], history?: HistoryInput, view: BoardView = {}): BoardModel {
  const fig = new Figures(s.weekLabel);
  const weeks = toWeekCapacities(s);
  const reqs = toPricedRequests(s);
  const allBalances = weekBalances(weeks, reqs);
  const hiddenCount = s.displayWeeks === undefined ? 0 : Math.max(0, allBalances.length - s.displayWeeks);
  const showingAll = view.allWeeks === true || hiddenCount === 0;
  // The chart and the table show the first `displayWeeks` weeks (slide 9) unless asked for more; the rule, the decisions and the KPIs always use every week.
  const balances = showingAll ? allBalances : allBalances.slice(0, s.displayWeeks);
  const planned = toPlannedWeekCapacities(s); // the rule runs on the weeks with covered shortages already built ahead (ADR D-20)
  const recs = recommend(planned, reqs);
  const coveredWeeks = coveredByPrebuild(weeks, reqs, s.plannerSettings.stockCapM3);
  const coveredSet = new Set(coveredWeeks.map((c) => c.week));
  const decidedBy = new Map(ledger.map((r) => [r.week, r] as const));
  const waiting = recs.filter((r) => !decidedBy.has(r.week));

  const { names, servedLines, movedLines } = lineFormatter(s, fig);

  // Chart ---------------------------------------------------------------------------------------------
  const maxAbs = Math.max(1, ...balances.map((b) => Math.abs(b.spareM3)));
  const step = niceStep(maxAbs);
  const extent = Math.ceil(maxAbs / step) * step;
  const ticks: Chart["ticks"] = [];
  for (let m3 = -extent; m3 <= extent; m3 += step) ticks.push({ m3, label: fig.signed(m3) });

  const contestedWeeks = new Set(waiting.map((r) => r.week));
  const biggestSpare = balances.filter((b) => b.spareM3 > 0).sort((a, b) => b.spareM3 - a.spareM3)[0];
  const bars: Bar[] = balances.map((b: WeekBalance) => {
    const isShort = b.spareM3 < 0;
    return {
      week: b.week,
      short: fig.shortWeek(b.week),
      spareM3: b.spareM3,
      kind: isShort ? "short" : "spare",
      contested: contestedWeeks.has(b.week),
      covered: coveredSet.has(b.week),
      label: isShort || b.week === biggestSpare?.week ? fig.signed(b.spareM3) : null,
      aria: `${fig.week(b.week)}: ${fig.m3(b.spareM3)} ${isShort ? "short" : "spare"}`,
    };
  });
  const shortWeeks = allBalances.filter((b) => b.spareM3 < 0);
  const shownShort = balances.filter((b) => b.spareM3 < 0);
  const bulletTop = Math.max(...balances.map((b) => Math.max(b.requestedM3, b.freeM3)), 1);
  const bullets: BulletDatum[] = balances.map((b) => {
    const short = b.spareM3 < 0;
    const gap = short ? `${fig.m3(-b.spareM3)} shortfall` : `${fig.m3(b.spareM3)} available`;
    return {
      key: b.week,
      label: fig.week(b.week),
      sub: fig.text(formatDayShort(weekStart(b.week))),
      freePct: pctOf(b.freeM3, bulletTop),
      fitPct: pctOf(Math.min(b.requestedM3, b.freeM3), bulletTop),
      overPct: pctOf(Math.max(0, b.requestedM3 - b.freeM3), bulletTop),
      short,
      value: gap,
      asked: b.requestedM3 > 0 ? `${fig.m3(b.requestedM3)} requested of ${fig.m3(b.freeM3)} available` : `${fig.m3(b.freeM3)} available, no demand`,
      tip: `${fig.week(b.week)}: ${fig.m3(b.requestedM3)} requested, ${fig.m3(b.freeM3)} available, ${gap}`,
    };
  });
  const chart: Chart = {
    extentM3: extent,
    ticks,
    bars,
    summary:
      shownShort.length === 0
        ? "Available capacity by week. No week carries a shortfall."
        : `Capacity position by week. ${shownShort.map((b) => `${fig.week(b.week)}: ${fig.m3(b.spareM3)} capacity shortfall`).join("; ")}.`,
  };

  // Recommendations -------------------------------------------------------------------------------------
  const recommendations: RecommendationView[] = recs.map((r) => {
    const alt = prebuildAlternative(weeks, reqs, r.week, s.plannerSettings.stockCapM3);
    const prebuild: PrebuildView = {
      stockCap: fig.m3(alt.stockCapM3),
      covers: fig.m3(alt.coveredM3),
      stillShort: fig.m3(alt.residualShortM3),
      moves: alt.moves.filter((m) => m.toWeek === alt.targetWeek).map((m) => `Build ${fig.m3(m.m3)} in ${fig.week(m.fromWeek)} to hold for ${fig.week(m.toWeek)}`),
      possible: alt.moves.length > 0,
      dissolves: alt.outcome === null,
      served: alt.outcome ? servedLines(alt.outcome) : [],
      moved: alt.outcome ? movedLines(alt.outcome) : [],
    };
    return {
      week: r.week,
      weekName: fig.week(r.week),
      decided: decidedBy.has(r.week)
        ? { by: decidedBy.get(r.week)!.approvedBy, when: decidedBy.get(r.week)!.decidedAt.slice(0, 10), mode: decidedBy.get(r.week)!.mode === "changed-by-scheduler" ? "changed by the scheduler" : "approved as recommended" }
        : null,
      headline: `${fig.week(r.week)}: ${fig.m3(r.shortM3)} capacity shortfall`,
      freeText: `${fig.m3(r.freeM3)} available after confirmed orders`,
      wantedText: `${fig.m3(r.demandM3)} requested`,
      served: servedLines(r),
      moved: movedLines(r),
      prebuild,
      strip: buildStrip(r, servedLines(r), movedLines(r), fig),
    };
  });

  // The week in focus ---------------------------------------------------------------------------------
  const firstRec = recs[0];
  let focus: BoardModel["focus"] = null;
  if (firstRec) {
    const committed = weeks.find((w) => w.week === firstRec.week)!.committedM3;
    focus = {
      weekName: fig.week(firstRec.week),
      committed: `${fig.m3(committed)} already committed to confirmed orders`,
      rows: s.requests
        .filter((r) => r.week === firstRec.week)
        .map((r) => ({
          who: names.get(r.partyId) ?? r.partyId,
          side: r.side === "internal" ? "Internal" : "External",
          volume: fig.m3(r.volumeM3),
          detail: `confirmed ${r.confirmedOn}`,
        })),
    };
  }

  // KPIs, in the order slide 9 shows them: weeks short, orders to check, decisions waiting, delay cost avoided.
  const kpis: Kpi[] = [
    { id: "weeks-short", label: "Shortfall weeks", value: fig.n(shortWeeks.length), note: "demand exceeds available capacity" },
    ...(capture
      ? [
          {
            id: "orders-to-check",
            label: "Orders to check",
            value: fig.n(capture.needsPerson),
            note: `of ${fig.n(capture.lines)} order lines read from the sample messages (rules reader); see the orders inbox`,
          },
        ]
      : []),
    { id: "decisions", label: "Decisions waiting", value: fig.n(waiting.length), note: "no person has decided yet" },
    ...(history
      ? [
          {
            id: "delay-avoided",
            label: "Delay cost avoided, earlier weeks",
            value: fig.rm(history.totalRM),
            note: `seeded demo history of ${fig.n(history.count)} invented decisions, where a project went first; not measured`,
          },
        ]
      : []),
    ...(ledger.length > 0
      ? [
          {
            id: "at-stake",
            label: "Ringgit at stake, decided",
            value: fig.rm(ledger.reduce((t, r) => t + r.servedValueRM, 0)),
            note: `on the side allocated first across ${fig.n(ledger.length)} logged decision${ledger.length === 1 ? "" : "s"}; what waiting a week would have cost, not a saving`,
          },
        ]
      : []),
  ];

  // Table twin of the chart ---------------------------------------------------------------------------
  const weekTable = balances.map((b) => ({
    week: s.weekLabel ? fig.week(b.week) : b.week,
    capacity: fig.m3(b.capacityM3),
    committed: fig.m3(b.committedM3),
    free: fig.m3(b.freeM3),
    wanted: fig.m3(b.requestedM3),
    spare: `${b.spareM3 < 0 ? MINUS : ""}${fig.m3(b.spareM3)}`,
  }));

  const first = balances[0]!.week;
  const last = balances[balances.length - 1]!.week;
  return {
    title: "Plant Load Radar",
    plant: s.plant.name,
    product: s.plant.product,
    range: s.weekLabel ? `${fig.week(first)} to ${fig.week(last)}` : `${first} to ${last}`,
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.",
    kpis,
    chart,
    bullets,
    recommendations,
    covered: coveredWeeks.map((c) => ({
      weekName: fig.week(c.week),
      headline: `${fig.week(c.week)}: ${fig.m3(c.shortM3)} shortfall, covered by build-ahead`,
      moves: c.moves.map((m) => `Build ${fig.m3(m.m3)} in ${fig.week(m.fromWeek)} to hold for ${fig.week(m.toWeek)}`),
      note: `Stock limit ${fig.m3(s.plannerSettings.stockCapM3)}. No request has to wait. This is a proposed production plan for the planning review to confirm; this screen changes nothing.`,
    })),
    whatIf: whatIfView(s, fig, recs[0]?.week),
    sensitivity: marginSensitivity(s, fig),
    focus,
    weekTable,
    horizon:
      hiddenCount === 0
        ? null
        : {
            showingAll,
            hidden: fig.n(hiddenCount),
            href: showingAll ? "/board" : "/board?weeks=all",
            label: showingAll ? "Show the first weeks only" : `Show ${fig.n(hiddenCount)} more weeks`,
          },
    slots:
      (s.reservations ?? []).length === 0
        ? null
        : {
            rows: slotViews(s, fig, view.callOffs ?? []),
            note: "Reserved capacity counts as committed, so it is already off the free capacity above. An unused slot is released on its date, so nobody can hoard the plant.",
          },
    orders: capture?.preview
      ? {
          title: "Orders to check",
          note: `The first few of ${fig.n(capture.needsPerson)} order lines the rules reader could not settle on its own. Open the orders inbox for all of them.`,
          rows: capture.preview.map((p) => ({
            who: p.who ?? "Customer not named",
            what: [p.volumeM3 === null ? "Volume missing" : fig.m3(p.volumeM3), p.product ? fig.text(p.product) : null].filter(Boolean).join(" · "),
            tier: p.tier,
            why: fig.text(p.why),
          })),
        }
      : null,
    actionsNote: "A named person approves or changes this on the decisions page. Nothing is recorded until they do, and nothing is sent.",
    notBuilt: "Approving records a decision in the ledger; it sends nothing, because this demo has no WhatsApp or email connection.",
    allowedFigures: fig.all(),
  };
}
