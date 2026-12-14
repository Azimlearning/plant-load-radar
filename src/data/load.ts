// The load strip (ADR D-29): the app's signature view of one week's free capacity. The rule's recommendation is laid out
// as segments on one scale: the requests it serves, any capacity left unallocated, then a capacity tick, then the
// requests it pushes to a later week hanging past the tick. Geometry (percentages) is computed here so the components do
// no arithmetic; every label is a Figures string, so the honesty tests can account for it.

import type { Recommendation, WeekBalance } from "@/core/planner";
import type { Figures, Line } from "./board";

export interface StripSegment {
  kind: "served" | "free" | "moved";
  who: string;
  volume: string;
  /** Width as a percentage of the strip, for layout only. */
  pct: number;
  rank?: number;
  value?: string;
  note: string;
}

export interface Strip {
  /** Where the capacity tick sits, as a percentage of the strip. */
  capPct: number;
  free: string;
  wanted: string;
  short: string;
  unallocated: string | null;
  segments: StripSegment[];
}

const pct = (part: number, whole: number): number => (whole <= 0 ? 0 : Math.round((part / whole) * 1000) / 10);

/** One contested week as a strip. `served` and `moved` are the already formatted lines, in the rule's order. */
export function buildStrip(r: Recommendation, served: readonly Line[], moved: readonly Line[], fig: Figures): Strip {
  const used = r.served.reduce((t, e) => t + e.volumeM3, 0);
  const left = Math.max(0, r.freeM3 - used);
  const pushed = r.deferred.reduce((t, e) => t + e.volumeM3, 0);
  const scale = Math.max(1, r.freeM3, used + left + pushed);
  const segments: StripSegment[] = [
    ...r.served.map((e, i) => ({ kind: "served" as const, who: served[i]!.who, volume: served[i]!.volume, value: served[i]!.value, pct: pct(e.volumeM3, scale), rank: i + 1, note: i === 0 ? "Serve first" : "Allocate this week" })),
    ...(left > 0 ? [{ kind: "free" as const, who: "Unallocated", volume: fig.m3(left), pct: pct(left, scale), note: "Less than any request that waits" }] : []),
    ...r.deferred.map((e, i) => ({ kind: "moved" as const, who: moved[i]!.who, volume: moved[i]!.volume, value: moved[i]!.value, pct: pct(e.volumeM3, scale), rank: r.served.length + i + 1, note: `Moves to ${moved[i]!.to ?? "a later week"}` })),
  ];
  return {
    capPct: pct(r.freeM3, scale),
    free: fig.m3(r.freeM3),
    wanted: fig.m3(r.demandM3),
    short: fig.m3(r.shortM3),
    unallocated: left > 0 ? fig.m3(left) : null,
    segments,
  };
}

export type LoadStatus = "decide" | "decided" | "covered" | "fits";

export interface LoadRow {
  key: string;
  week: string;
  starts: string;
  status: LoadStatus;
  statusText: string;
  /** Requested volume that fits, capacity left over, and requested volume past capacity: percentages of one shared scale. */
  usedPct: number;
  leftPct: number;
  overPct: number;
  /** For the skyline: requested volume and free capacity as percentages of the same scale. */
  askPct: number;
  freePct: number;
  free: string;
  wanted: string;
  delta: string;
}

const STATUS_TEXT: Record<LoadStatus, string> = {
  decide: "Decision needed",
  decided: "Decided",
  covered: "Covered by build-ahead",
  fits: "Fits",
};

/** Every week in the horizon on one scale, so a short week looks short next to the others. */
export function buildLoadRows(balances: readonly WeekBalance[], statusOf: (week: string) => LoadStatus, startsOf: (week: string) => string, fig: Figures): LoadRow[] {
  const scale = Math.max(1, ...balances.map((b) => Math.max(b.freeM3, b.requestedM3)));
  return balances.map((b) => {
    const status = statusOf(b.week);
    const fits = Math.min(b.freeM3, b.requestedM3);
    return {
      key: b.week,
      week: fig.week(b.week),
      starts: fig.text(startsOf(b.week)),
      status,
      statusText: STATUS_TEXT[status],
      usedPct: pct(fits, scale),
      leftPct: pct(Math.max(0, b.freeM3 - b.requestedM3), scale),
      overPct: pct(Math.max(0, b.requestedM3 - b.freeM3), scale),
      askPct: pct(b.requestedM3, scale),
      freePct: pct(b.freeM3, scale),
      free: fig.m3(b.freeM3),
      wanted: fig.m3(b.requestedM3),
      delta: b.spareM3 < 0 ? `${fig.m3(-b.spareM3)} shortfall` : `${fig.m3(b.spareM3)} available`,
    };
  });
}

/** The hero's capacity gauge for one contested week: how much was asked against what the plant can make. */
export interface Gauge {
  /** Requested volume as a share of free capacity, e.g. "211%". */
  pct: string;
  over: string;
  /** Ring geometry, as fractions of a full ring: the share of the request that fits, and the share past capacity. */
  fits: number;
  short: number;
}

const FULL = 100;

export function gaugeOf(freeM3: number, demandM3: number, fig: Figures): Gauge {
  const fits = demandM3 <= 0 ? 1 : Math.min(1, freeM3 / demandM3);
  return {
    pct: `${fig.n(freeM3 <= 0 ? 0 : (demandM3 / freeM3) * FULL)}%`,
    over: `${fig.m3(Math.max(0, demandM3 - freeM3))} shortfall`,
    fits: Math.round(fits * FULL * 10) / (FULL * 10),
    short: Math.round((1 - fits) * FULL * 10) / (FULL * 10),
  };
}
