// The overview dashboard's view-model (ADR D-28). Everything is computed from the same scenario, ledger and seeded
// history every other page uses, through the same calculator, and every figure is formatted by `Figures` so the
// honesty test can account for it. The component only lays out these strings.

import { formatDayShort, addDays } from "@/core/dates";
import { coveredByPrebuild, recommend, weekBalances } from "@/core/planner";
import { buildBoard, Figures, lineFormatter, type Chart, type Line } from "./board";
import { financeRows } from "./finance";
import { buildLoadRows, buildStrip, gaugeOf, type Gauge, type LoadRow, type LoadStatus, type Strip } from "./load";
import { weekStart } from "@/core/weeks";
import { toPlannedWeekCapacities, toPricedRequests, toWeekCapacities } from "./scenario";
import type { Week } from "@/core/types";
import { pctOf, type BarDatum, type BulletDatum } from "./chart";
import type { DemoHistory, LedgerRow, SyntheticScenario } from "./schema";


export interface OverviewKpi {
  id: string;
  label: string;
  value: string;
  unit: string;
  note: string;
  tone: "alert" | "neutral";
  help: string;
}

export interface AttentionItem {
  tone: "critical" | "warning" | "ok";
  title: string;
  detail: string;
  href: string;
  cta: string;
}

export interface DecisionItem {
  id: string;
  when: string;
  week: string;
  served: string;
  pushed: string;
  value: string;
  by: string;
  yours: boolean;
}

export interface OverviewModel {
  banner: string;
  title: string;
  subtitle: string;
  planningDate: string;
  historyTo: string;
  range: string;
  kpis: OverviewKpi[];
  chart: Chart;
  chartNote: string;
  attention: AttentionItem[];
  /** The first open decision: the ranked requests, or null when nothing is waiting. */
  ranking: { weekName: string; headline: string; free: string; wanted: string; served: Line[]; moved: Line[]; strip: Strip; lead: string } | null;
  /** The hero: what the plant's situation is this planning week, in words and one strip. */
  hero: { status: string; tone: "critical" | "ok"; headline: string; line: string; context: string; gauge: Gauge | null };
  /** Every week in the horizon as a load row, on one scale. */
  load: LoadRow[];
  /** Demand by week, internal and external stacked, against free capacity (the brief's "viewed together"). */
  demand: BulletDatum[];
  /** The first open decision's requests as bars of ringgit at stake. */
  queue: BarDatum[];
  recent: DecisionItem[];
  dataset: { label: string; value: string }[];
  allowedFigures: string[];
}

const RECENT_COUNT = 5;
const year = (iso: string): string => iso.slice(0, 4);

export function buildOverview(s: SyntheticScenario, ledger: readonly LedgerRow[], history: DemoHistory, capture?: { needsPerson: number }, earlyWarning: readonly string[] = []): OverviewModel {
  const fig = new Figures(s.weekLabel);
  const board = buildBoard(s, undefined, ledger);
  const weeks = toWeekCapacities(s);
  const reqs = toPricedRequests(s);
  const all = weekBalances(weeks, reqs);
  const shown = s.displayWeeks === undefined ? all : all.slice(0, s.displayWeeks);
  const recs = recommend(toPlannedWeekCapacities(s), reqs);
  const covered = coveredByPrebuild(weeks, reqs, s.plannerSettings.stockCapM3);
  const decided = new Map(ledger.map((r) => [r.week, r] as const));
  const waiting = recs.filter((r) => !decided.has(r.week));
  const fmt = lineFormatter(s, fig);

  const free = shown.reduce((t, b) => t + b.freeM3, 0);
  const wanted = shown.reduce((t, b) => t + b.requestedM3, 0);
  const shortWeeks = shown.filter((b) => b.spareM3 < 0);
  const shortfall = shortWeeks.reduce((t, b) => t + -b.spareM3, 0);
  const coveredShown = covered.filter((c) => shown.some((b) => b.week === c.week));
  const openRequests = s.requests.filter((r) => shown.some((b) => b.week === r.week)).length;
  // What the requests the rule serves first would cost if they waited one more week, over every open decision.
  const atStake = waiting.reduce((t, r) => t + r.served.reduce((u, e) => u + e.valueRM, 0), 0);

  const planningDate = s.asOf ? `${formatDayShort(s.asOf)} ${year(s.asOf)}` : "not set";
  const lastDay = s.asOf ? addDays(s.asOf, -1) : null;
  const historyTo = lastDay ? `${formatDayShort(lastDay)} ${year(lastDay)}` : "not set";
  // The plan's own week numbers (ADR D-36) run on across the year end, so they carry no year.
  const weekYear = (w: string) => (s.weekLabel ? fig.week(w) : `${fig.week(w)}, ${w.slice(0, 4)}`);
  const range = `${weekYear(shown[0]!.week)} to ${weekYear(shown.at(-1)!.week)}`;

  const kpis: OverviewKpi[] = [
    {
      id: "available",
      label: "Available capacity",
      value: fig.n(free),
      unit: "m³",
      note: `available after confirmed orders, ${fig.n(shown.length)} weeks`,
      tone: "neutral",
      help: "Plant capacity minus volume already committed to confirmed orders and reserved slots, summed over the weeks shown.",
    },
    {
      id: "requested",
      label: "Requested capacity",
      value: fig.n(wanted),
      unit: "m³",
      note: `${fig.n(openRequests)} new ${openRequests === 1 ? "request" : "requests"} competing for those weeks`,
      tone: "neutral",
      help: "New, not yet allocated requests that ask for a week in this horizon.",
    },
    {
      id: "shortfall",
      label: "Capacity shortfall",
      value: fig.n(shortfall),
      unit: "m³",
      note: `${fig.n(shortWeeks.length)} ${shortWeeks.length === 1 ? "week" : "weeks"} short · ${fig.n(coveredShown.length)} covered by build-ahead`,
      tone: shortfall > 0 ? "alert" : "neutral",
      help: "How far requests exceed free capacity, added up over the short weeks. A week that stock built earlier can cover is still counted here.",
    },
    {
      id: "waiting-cost",
      label: "Estimated waiting cost",
      value: fig.rm(atStake),
      unit: "",
      note: waiting.length > 0 ? "if the requests ranked first waited one more week (estimate, not a loss)" : "no decision is waiting",
      tone: atStake > 0 ? "alert" : "neutral",
      help: "Calculator estimate: the late-handover cost or margin at risk if the requests the rule ranks first were pushed back one week. An exposure on illustrative inputs, not a realised loss.",
    },
  ];

  const attention: AttentionItem[] = [
    ...waiting.map((r) => ({
      tone: "critical" as const,
      title: `${fig.week(r.week)}: ${fig.m3(r.shortM3)} capacity shortfall`,
      detail: `${fig.n(r.served.length + r.deferred.length)} requests compete for ${fig.m3(r.freeM3)}. Review the ranking and record who goes first.`,
      href: "/decisions",
      cta: "Allocation approval",
    })),
    ...coveredShown.map((c) => ({
      tone: "warning" as const,
      title: `${fig.week(c.week)} is covered by build-ahead`,
      detail: "No allocation call needed, but the build-ahead plan should be confirmed at the weekly planning review.",
      href: "/huddle",
      cta: "Open planning review",
    })),
    ...(earlyWarning.length > 0
      ? [
          {
            tone: "warning" as const,
            title: `${fig.n(earlyWarning.length)} week${earlyWarning.length === 1 ? " is" : "s are"} heading short`,
            detail: `Project programmes show walls not yet ordered in ${earlyWarning.map((w) => (s.weekLabel || w.slice(0, 4) === (s.asOf ?? s.capacity[0]!.week).slice(0, 4) ? fig.week(w as Week) : `${fig.week(w as Week)} (${fig.text(w.slice(0, 4))})`)).join(", ")}. Build ahead or ask the project early.`,
            href: "/addons",
            cta: "Open early warning",
          },
        ]
      : []),
    ...(capture && capture.needsPerson > 0
      ? [{ tone: "warning" as const, title: `${fig.n(capture.needsPerson)} order ${capture.needsPerson === 1 ? "line needs" : "lines need"} a person`, detail: "Messages the reader could not fully confirm: missing volume, date or customer.", href: "/inbox", cta: "Check orders" }]
      : []),
    ...[...decided.values()].map((r) => ({ tone: "ok" as const, title: `${fig.week(r.week)} decided by ${r.approvedBy}`, detail: "Recorded in the decision log with its rationale.", href: "/ledger", cta: "View record" })),
  ];

  const first = waiting[0];
  const ranking = first
    ? (() => {
        const served = fmt.servedLines(first);
        const moved = fmt.movedLines(first);
        const top = served[0];
        return {
          weekName: fig.week(first.week),
          headline: `${fig.week(first.week)}: ${fig.m3(first.shortM3)} shortfall`,
          free: fig.m3(first.freeM3),
          wanted: fig.m3(first.demandM3),
          served,
          moved,
          strip: buildStrip(first, served, moved, fig),
          lead: top ? `Recommended priority: ${top.who}, with ${top.value} cost of a one-week delay.` : "",
        };
      })()
    : null;

  const coveredWeeks = new Set(coveredShown.map((c) => c.week));
  const waitingWeeks = new Set(waiting.map((r) => r.week));
  const statusOf = (w: string): LoadStatus => (waitingWeeks.has(w) ? "decide" : decided.has(w) ? "decided" : coveredWeeks.has(w) ? "covered" : "fits");
  const load = buildLoadRows(shown, statusOf, (w) => formatDayShort(weekStart(w)), fig);

  const sideOf = (w: Week, side: "internal" | "external") => reqs.filter((r) => r.requestedWeek === w && r.side === side).reduce((t, r) => t + r.volumeM3, 0);
  const top = Math.max(...shown.map((b) => Math.max(b.requestedM3, b.freeM3)), 1);
  const demand: BulletDatum[] = shown.map((b) => {
    const internal = sideOf(b.week, "internal");
    const external = sideOf(b.week, "external");
    const short = b.spareM3 < 0;
    const gap = short ? `${fig.m3(-b.spareM3)} shortfall` : `${fig.m3(b.spareM3)} available`;
    return {
      key: b.week,
      label: fig.week(b.week),
      sub: fig.text(formatDayShort(weekStart(b.week))),
      freePct: pctOf(b.freeM3, top),
      fitPct: pctOf(Math.min(b.requestedM3, b.freeM3), top),
      overPct: pctOf(Math.max(0, b.requestedM3 - b.freeM3), top),
      short,
      value: gap,
      asked: b.requestedM3 > 0 ? `${fig.m3(b.requestedM3)} requested of ${fig.m3(b.freeM3)} available` : `${fig.m3(b.freeM3)} available, no demand`,
      tip: `${fig.week(b.week)}: ${fig.m3(internal)} internal, ${fig.m3(external)} outside, ${fig.m3(b.freeM3)} free, ${gap}`,
    };
  });

  const names = new Map<string, string>([...s.projects.map((p) => [p.projectId, p.name] as const), ...s.customers.map((c) => [c.customerId, c.name] as const)]);
  const partyOf = new Map(s.requests.map((r) => [r.id, r.partyId] as const));
  const queue: BarDatum[] = first
    ? (() => {
        const entries = [...first.served.map((e) => ({ e, serve: true })), ...first.deferred.map((e) => ({ e, serve: false }))];
        const most = Math.max(...entries.map(({ e }) => e.valueRM), 1);
        return entries.map(({ e, serve }, i) => {
          const who = names.get(partyOf.get(e.requestId) ?? "") ?? e.requestId;
          const verdict = i === 0 ? "Serve first" : serve ? "Serve" : "Move";
          return {
            key: e.requestId,
            label: who,
            sub: `${verdict} · ${fig.m3(e.volumeM3)}`,
            pct: pctOf(e.valueRM, most),
            tone: serve ? ("s1" as const) : ("muted" as const),
            value: fig.rm(e.valueRM),
            tip: `${who}: ${fig.rm(e.valueRM)} cost of a one-week delay; ${verdict.toLowerCase()}`,
          };
        });
      })()
    : [];

  const hero: OverviewModel["hero"] = first
    ? {
        status: waiting.length > 1 ? `${fig.n(waiting.length)} decisions needed` : "Decision needed",
        tone: "critical",
        headline: `${fig.week(first.week)}: ${fig.m3(first.shortM3)} capacity shortfall`,
        line: `${fig.n(first.served.length + first.deferred.length)} requests compete for ${fig.m3(first.freeM3)} of available capacity, with ${fig.m3(first.demandM3)} requested.`,
        context: `Planning date ${planningDate} · data through ${historyTo}`,
        gauge: gaugeOf(first.freeM3, first.demandM3, fig),
      }
    : s.requests.length === 0
      ? {
          // An empty board (ADR D-48): say what to do next, not that everything is decided.
          status: "No requests yet",
          tone: "ok",
          headline: "The board is empty",
          line: "Add an order from Order capture (type, paste, a photo or a voice note) or book one directly, and the board, the ranking and the decisions fill up as you go.",
          context: `Planning date ${planningDate} · data through ${historyTo}`,
          gauge: null,
        }
    : {
        status: "No decision waiting",
        tone: "ok",
        headline: "Every short week is decided",
        line: `${fig.n(shortWeeks.length)} short ${shortWeeks.length === 1 ? "week" : "weeks"} in the horizon; each has a recorded decision or is covered by build-ahead.`,
        context: `Planning date ${planningDate} · data through ${historyTo}`,
        gauge: null,
      };

  const rows = financeRows(s, history, ledger);
  const recent: DecisionItem[] = rows
    .slice(-RECENT_COUNT)
    .reverse()
    .map((r) => ({
      id: r.id,
      when: fig.text(formatDayShort(r.decidedOn)),
      week: fig.week(r.week),
      served: r.served,
      pushed: r.pushed,
      value: fig.rm(r.servedRM),
      by: r.approvedBy,
      yours: r.source === "Your decision",
    }));

  const dataset = [
    { label: "Data type", value: "Synthetic demo (seeded)" },
    { label: "History through", value: historyTo },
    { label: "Planning date", value: planningDate },
    { label: "Plant", value: `${s.plant.name} · ${s.plant.product}` },
    { label: "Horizon in data", value: `${fig.n(s.capacity.length)} weeks` },
    { label: "Parties", value: `${fig.n(s.projects.length)} projects, ${fig.n(s.customers.length)} outside customers` },
    { label: "Past decisions", value: `${fig.n(history.entries.length)} seeded${ledger.length > 0 ? `, ${fig.n(ledger.length)} yours` : ""}` },
  ];
  for (const d of dataset) fig.text(d.value);

  return {
    banner: board.banner,
    title: "Plant overview",
    subtitle: `${s.plant.name} · ${s.plant.product} · ${range}`,
    planningDate: fig.text(planningDate),
    historyTo: fig.text(historyTo),
    range: fig.text(range),
    kpis,
    chart: board.chart,
    chartNote: "Each bar is free capacity minus new requests for that week. Bars below the line are short: demand exceeds what the plant can still make.",
    attention,
    ranking,
    hero: { ...hero, context: fig.text(hero.context) },
    load,
    demand,
    queue,
    recent,
    dataset,
    allowedFigures: [...new Set([...fig.all(), ...board.allowedFigures])].sort(),
  };
}
