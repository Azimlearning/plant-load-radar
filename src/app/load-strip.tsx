// The load strip (ADR D-29), the app's signature visual. A server component with no script: hover and keyboard focus
// on a key item light up its segment through CSS (:has), so read-only pages stay free of buttons and forms. It prints
// model strings only; widths come from the model as percentages.

import type { CSSProperties } from "react";
import type { LoadRow, Strip } from "@/data/load";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** One week's free capacity, sliced into the requests the rule ranks, with what does not fit past the capacity tick. */
export function FocusStrip({ strip, tone = "light", caption }: { strip: Strip; tone?: "light" | "dark"; caption?: string }) {
  return (
    <figure className={`strip strip-${tone}`}>
      {caption ? <figcaption className="strip-caption">{caption}</figcaption> : null}
      <div className="strip-track" aria-hidden="true">
        {strip.segments.map((s, i) => (
          <span key={s.who + s.volume} className={`seg seg-${s.kind}`} data-i={i + 1} style={{ "--w": `${s.pct}%`, "--i": i } as Vars}>
            {s.rank ? <span className="seg-rank" data-rank={s.rank} /> : null}
          </span>
        ))}
        <span className="strip-cap" style={{ "--at": `${strip.capPct}%` } as Vars}>
          <span className="strip-cap-label">Capacity · {strip.free}</span>
        </span>
      </div>
      <ol className="strip-key">
        {strip.segments.map((s, i) => (
          <li key={s.who + s.volume} className={`key key-${s.kind}`} data-i={i + 1} tabIndex={0}>
            <span className="key-mark" aria-hidden="true" />
            <span className="key-who">{s.who}</span>
            <span className="key-vol">{s.volume}</span>
            <span className="key-note">
              {s.note}
              {s.value ? <> · {s.value} at stake</> : null}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Every week in the horizon on one scale: requested volume that fits, capacity left over, and the overhang past it. */
export function LoadRows({ rows, label }: { rows: readonly LoadRow[]; label: string }) {
  return (
    <ol className="load-rows" aria-label={label}>
      {rows.map((r, i) => (
        <li key={r.key} className={`load-row load-${r.status}`} style={{ "--i": i } as Vars}>
          <span className="load-week">
            <span className="load-week-name">{r.week}</span>
            <span className="load-week-date">{r.starts}</span>
          </span>
          <span className="load-bar" aria-hidden="true">
            <span className="lb lb-used" style={{ "--w": `${r.usedPct}%` } as Vars} />
            <span className="lb lb-left" style={{ "--w": `${r.leftPct}%` } as Vars} />
            <span className="lb lb-over" style={{ "--w": `${r.overPct}%` } as Vars} />
          </span>
          <span className="load-figs">
            <span className="load-delta">{r.delta}</span>
            <span className="load-sub">
              {r.wanted} requested · {r.free} available
            </span>
            <span className={`load-status status-${r.status}`}>{r.statusText}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The overview's load skyline: one column per week on a shared scale. The bar is requested volume; the white line is
 *  free capacity after confirmed orders. The week that needs a decision is the red column. */
export function LoadSkyline({ rows, label }: { rows: readonly LoadRow[]; label: string }) {
  return (
    <div className="sky-scroll" role="region" aria-label={`${label}, scrolls sideways`} tabIndex={0}>
      <ol className="sky" aria-label={label}>
        {rows.map((r, i) => (
          <li key={r.key} className={`sky-col load-${r.status}`}>
            <span className="sky-plot" aria-hidden="true">
              <span className="sky-bar" style={{ "--ask": `${r.askPct}%`, "--i": i } as Vars} />
              <span className="sky-free" style={{ "--free": `${r.freePct}%` } as Vars}>
                <span>{r.free}</span>
              </span>
            </span>
            <span className="sky-week">
              <span className="load-week-name">{r.week}</span>
              <span className="load-week-date">{r.starts}</span>
              <span className="sky-delta">{r.delta}</span>
              <span className={`load-status status-${r.status}`}>{r.statusText}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
