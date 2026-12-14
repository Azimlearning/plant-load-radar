// Shared shapes for the chart kit (src/app/charts.tsx; ADR D-34). The view-models compute every width as a percentage
// here, below the UI, so the components only lay strings and percentages out. Every printed label is a Figures string.

export type Tone = "s1" | "s2" | "short" | "muted" | "good";

export interface ColumnPart {
  name: string;
  pct: number;
  tone: Tone;
}
export interface ColumnDatum {
  key: string;
  label: string;
  sub?: string;
  parts: ColumnPart[];
  /** Height of the reference line (e.g. free capacity), as a percentage of the plot. */
  markerPct?: number;
  value: string;
  /** Hover and screen-reader text: the figures behind the column. */
  tip: string;
  strong?: boolean;
}
export interface BarDatum {
  key: string;
  label: string;
  sub?: string;
  /** Where the bar starts (a range's low end), as a percentage of the track. 0 for a plain bar. */
  fromPct?: number;
  pct: number;
  tone: Tone;
  value: string;
  tip: string;
}
export interface SegmentDatum {
  name: string;
  pct: number;
  tone: Tone;
  value: string;
}
export interface LegendItem {
  name: string;
  tone: Tone | "line";
}

const FULL = 100;
/** `value` as a percentage of `max`, clamped to 0–100. */
export const pctOf = (value: number, max: number): number => (max > 0 ? Math.max(0, Math.min(FULL, (value / max) * FULL)) : 0);

/** One week as a bullet bar (L30): the track is free capacity, the fill what is asked, anything over runs on in red. */
export interface BulletDatum {
  key: string;
  label: string;
  sub?: string;
  freePct: number;
  /** Asked, up to free capacity. */
  fitPct: number;
  /** Asked beyond free capacity; 0 when it fits. */
  overPct: number;
  short: boolean;
  value: string;
  asked: string;
  tip: string;
}
