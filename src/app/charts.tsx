// The chart kit (ADR D-34): columns, bars with ranges, a segmented bar, a legend. HTML and CSS, no library and no
// script. Components lay out strings and percentages from the view-model; they compute nothing. Every chart has a
// text equivalent: each mark carries its figures as hover text and as screen-reader text, and the page keeps its table.

import type { CSSProperties } from "react";
import type { BarDatum, BulletDatum, ColumnDatum, LegendItem, SegmentDatum } from "@/data/chart";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function Legend({ items }: { items: readonly LegendItem[] }) {
  return (
    <ul className="chart-legend">
      {items.map((i) => (
        <li key={i.name}>
          <i className={`lg lg-${i.tone}`} aria-hidden="true" />
          {i.name}
        </li>
      ))}
    </ul>
  );
}

/** Columns on one scale, stacked parts, an optional reference line per column (e.g. free capacity). */
export function Columns({ label, data, legend }: { label: string; data: readonly ColumnDatum[]; legend?: readonly LegendItem[] }) {
  return (
    <figure className="chart">
      {legend ? <Legend items={legend} /> : null}
      <div className="chart-scroll" role="region" aria-label={label} tabIndex={0}>
        <ol className="cols" aria-label={label}>
          {data.map((d, i) => (
            <li key={d.key} className={`col${d.strong ? " col-strong" : ""}`} title={d.tip}>
              <span className="col-value">{d.value}</span>
              <span className="col-plot" aria-hidden="true">
                <span className="col-stack" style={{ "--i": i } as Vars}>
                  {d.parts.map((p) => (
                    <span key={p.name} className={`col-part t-${p.tone}`} style={{ "--h": `${p.pct}%` } as Vars} />
                  ))}
                </span>
                {d.markerPct !== undefined ? <span className="col-marker" style={{ "--m": `${d.markerPct}%` } as Vars} /> : null}
              </span>
              <span className="col-label">{d.label}</span>
              {d.sub ? <span className="col-sub">{d.sub}</span> : null}
              <span className="sr-only">{d.tip}</span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}

/** Horizontal bars on one scale; a bar with `fromPct` is a range (low to high). */
export function Bars({ label, data, legend }: { label: string; data: readonly BarDatum[]; legend?: readonly LegendItem[] }) {
  return (
    <figure className="chart">
      {legend ? <Legend items={legend} /> : null}
      <ol className="hbars" aria-label={label}>
        {data.map((d) => (
          <li key={d.key} className="hbar" title={d.tip}>
            <span className="hbar-label">
              {d.label}
              {d.sub ? <span className="hbar-sub">{d.sub}</span> : null}
            </span>
            <span className="hbar-track" aria-hidden="true">
              <span className={`hbar-fill t-${d.tone}${d.fromPct !== undefined ? " is-range" : ""}`} style={{ "--from": `${d.fromPct ?? 0}%`, "--w": `${d.pct}%` } as Vars} />
            </span>
            <span className="hbar-value">{d.value}</span>
            <span className="sr-only">{d.tip}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** One whole split into parts: a tall segmented bar with its legend. */
export function Segments({ label, parts }: { label: string; parts: readonly SegmentDatum[] }) {
  return (
    <figure className="chart">
      <div className="segbar" aria-hidden="true">
        {parts.map((p) => (p.pct > 0 ? <span key={p.name} className={`segbar-part t-${p.tone}`} style={{ "--w": `${p.pct}%` } as Vars} /> : null))}
      </div>
      <ul className="chart-legend" aria-label={label}>
        {parts.map((p) => (
          <li key={p.name}>
            <i className={`lg lg-${p.tone}`} aria-hidden="true" />
            {p.name} <strong>{p.value}</strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** A method paragraph, folded: the page shows the result, the working is one click away. */
export function Method({ text }: { text: string }) {
  return (
    <details className="method">
      <summary>How this is worked out</summary>
      <p className="muted">{text}</p>
    </details>
  );
}

/** Weeks as bullet bars (L30): free capacity is the track, what is asked fills it, anything over runs on in red. */
export function Bullets({ label, data }: { label: string; data: readonly BulletDatum[] }) {
  return (
    <figure className="chart bullets">
      <div className="legend" aria-hidden="true">
        <span><i className="lg bl-track" /> Available capacity</span>
        <span><i className="lg bl-fit" /> Requested demand</span>
        <span><i className="lg bl-over" /> Shortfall</span>
      </div>
      <ol className="bullet-rows" aria-label={label}>
        {data.map((d) => (
          <li key={d.key} className={`bullet-row${d.short ? " is-short" : ""}`} title={d.tip}>
            <span className="bullet-label">
              <strong>{d.label}</strong>
              {d.sub ? <span>{d.sub}</span> : null}
            </span>
            <span className="bullet-plot" aria-hidden="true">
              <span className="bullet-track" style={{ "--w": `${d.freePct}%` } as Vars} />
              <span className="bullet-fit" style={{ "--w": `${d.fitPct}%` } as Vars} />
              {d.overPct > 0 ? <span className="bullet-over" style={{ "--from": `${d.freePct}%`, "--w": `${d.overPct}%` } as Vars} /> : null}
            </span>
            <span className="bullet-value">
              <strong>{d.value}</strong>
              <span>{d.asked}</span>
            </span>
            <span className="sr-only">{d.tip}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
