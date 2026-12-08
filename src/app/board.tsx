// The board screen. A synchronous, hook-free component: it receives a finished BoardModel and only lays it out.
// It performs no arithmetic and formats no numbers; every figure it prints is a string from src/data/board.ts,
// which records them (see board.test.tsx, the "every figure comes from the model" check).

import { Glossary } from "./glossary";
import Link from "next/link";
import { SlotTable } from "./calloffs/calloffs";
import { Shell, type NavCounts } from "./shell";
import { FocusStrip } from "./load-strip";
import { Tabs } from "./tabs";
import type { Bar, BoardModel, Chart, Line, RecommendationView } from "@/data/board";

// ---- chart geometry (pixels in the SVG's own coordinate system; not data) ----------------------------
const VIEW_W = 760;
const VIEW_H = 288;
const MARGIN = { left: 56, right: 12, top: 28, bottom: 52 };
const MAX_BAR = 24; // dataviz spec: bars are at most 24px thick
const BAR_FILL = 0.55; // share of a slot a bar may occupy
const CORNER = 4; // rounded data end, square at the baseline

function barPath(x: number, w: number, y0: number, yTip: number): string {
  const up = yTip < y0;
  const h = Math.abs(y0 - yTip);
  const r = Math.min(CORNER, h / 2);
  if (h === 0) return "";
  return up
    ? `M${x},${y0} L${x},${yTip + r} Q${x},${yTip} ${x + r},${yTip} L${x + w - r},${yTip} Q${x + w},${yTip} ${x + w},${yTip + r} L${x + w},${y0} Z`
    : `M${x},${y0} L${x},${yTip - r} Q${x},${yTip} ${x + r},${yTip} L${x + w - r},${yTip} Q${x + w},${yTip} ${x + w},${yTip - r} L${x + w},${y0} Z`;
}

export function ChartSvg({ chart }: { chart: Chart }) {
  const plotW = VIEW_W - MARGIN.left - MARGIN.right;
  const plotH = VIEW_H - MARGIN.top - MARGIN.bottom;
  const yFor = (m3: number) => MARGIN.top + ((chart.extentM3 - m3) / (2 * chart.extentM3)) * plotH;
  const y0 = yFor(0);
  const slot = plotW / chart.bars.length;
  const barW = Math.min(MAX_BAR, slot * BAR_FILL);

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={chart.summary} className="chart-svg">
      <title>{chart.summary}</title>
      <defs>
        <pattern id="hatch-short" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" className="hatch-bg" />
          <line x1="0" y1="0" x2="0" y2="6" className="hatch-line" />
        </pattern>
      </defs>

      {chart.ticks.map((t) => (
        <g key={t.m3}>
          <line x1={MARGIN.left} x2={VIEW_W - MARGIN.right} y1={yFor(t.m3)} y2={yFor(t.m3)} className={t.m3 === 0 ? "axis-zero" : "grid"} />
          <text x={MARGIN.left - 8} y={yFor(t.m3) + 4} textAnchor="end" className="tick">
            {t.label}
          </text>
        </g>
      ))}

      {chart.bars.map((b: Bar, i) => {
        const cx = MARGIN.left + slot * i + slot / 2;
        const x = cx - barW / 2;
        const tip = yFor(b.spareM3);
        const labelY = b.spareM3 < 0 ? tip + 16 : tip - 6;
        return (
          <g key={b.week}>
            {b.contested && <rect x={MARGIN.left + slot * i + 2} y={MARGIN.top} width={slot - 4} height={plotH} className="wash" />}
            <path d={barPath(x, barW, y0, tip)} className={b.kind === "short" ? "bar-short" : "bar-spare"}>
              <title>{b.aria}</title>
            </path>
            {b.label && (
              <text x={cx} y={labelY} textAnchor="middle" className="value-label">
                {b.label}
              </text>
            )}
            <text x={cx} y={VIEW_H - MARGIN.bottom + 18} textAnchor="middle" className="tick">
              {b.short}
            </text>
            {b.contested && (
              <text x={Math.min(Math.max(cx, 52), VIEW_W - 52)} y={VIEW_H - 10} textAnchor="middle" className="decision-tag">
                Decision needed
              </text>
            )}
            {b.covered && (
              <text x={Math.min(Math.max(cx, 52), VIEW_W - 52)} y={VIEW_H - 10} textAnchor="middle" className="covered-tag">
                Covered by build-ahead
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function Legend() {
  return (
    <ul className="legend" aria-label="Legend">
      <li>
        <span className="swatch swatch-spare" aria-hidden="true" /> Spare capacity (above the line)
      </li>
      <li>
        <span className="swatch swatch-short" aria-hidden="true" /> Short (below the line)
      </li>
    </ul>
  );
}

export function LineItem({ line, rank }: { line: Line; rank?: number }) {
  return (
    <li className="line-item">
      <div className="line-main">
        {rank !== undefined ? <span className="rank" data-rank={rank} aria-hidden="true" /> : null}
        <span className="line-who">{line.who}</span>
        <span className="tag">{line.side === "internal" ? "Internal" : "Outside"}</span>
      </div>
      <div className="line-sub">
        {line.volume}
        {line.to ? <> · moves to {line.to}</> : null}
      </div>
      <div className="line-value">
        <span className="rm">{line.value}</span> <span className="meaning">{line.valueMeaning}</span>
      </div>
    </li>
  );
}

function RecommendationPanel({ rec, actionsNote }: { rec: RecommendationView; actionsNote: string }) {
  return (
    <>
      {rec.strip ? <FocusStrip strip={rec.strip} caption="The recommendation on free capacity after confirmed orders" /> : null}
      <div className="two-col">
        <div>
          <h3 className="col-title">Recommended: serve this week</h3>
          <ul className="lines">{rec.served.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={i + 1} />)}</ul>
        </div>
        <div>
          <h3 className="col-title">Recommended: move to the next free week</h3>
          <ul className="lines">{rec.moved.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={rec.served.length + i + 1} />)}</ul>
        </div>
      </div>
      <p className="rule-note">
        The rule serves whichever request has more ringgit at stake. Nothing confirmed is bumped, and a request that
        loses is offered the next week with room rather than refused. This is a recommendation for a person to review,
        not an optimum: it is only as good as the inputs in &quot;How the ranking works&quot; below.
      </p>
      {rec.decided ? (
        <p className="actions-note" role="status">
          Decided by {rec.decided.by} on {rec.decided.when}: {rec.decided.mode}. See the ledger.
        </p>
      ) : (
        <div className="actions">
          <Link className="button" href="/decisions">
            Review and decide
          </Link>
          <span className="actions-note">{actionsNote}</span>
        </div>
      )}
    </>
  );
}

function PrebuildPanel({ rec }: { rec: RecommendationView }) {
  const p = rec.prebuild;
  return (
    <>
      {p.possible ? (
        <>
          <p className="muted">
            AAC can be stocked. With a stock limit of {p.stockCap}, the quiet weeks before this one can cover {p.covers};{" "}
            {p.dissolves ? "that removes the shortage." : `${p.stillShort} would still be short, so the rule still has to choose.`}
          </p>
          <ul className="moves">{p.moves.map((m) => <li key={m}>{m}</li>)}</ul>
          {!p.dissolves && (
            <div className="two-col">
              <div>
                <h4 className="sub-title">Then served</h4>
                <ul className="lines">{p.served.map((l) => <LineItem key={l.who + l.volume} line={l} />)}</ul>
              </div>
              <div>
                <h4 className="sub-title">Then moved</h4>
                <ul className="lines">{p.moved.map((l) => <LineItem key={l.who + l.volume} line={l} />)}</ul>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="muted">No earlier week has spare capacity to build ahead.</p>
      )}
      <p className="rule-note">
        The stock limit is an assumption, set by the team: a larger limit can make the shortage disappear, and stock
        ties up cash. Yard space and the autoclave&apos;s curing cycle are not modelled; a plant would replace this single
        limit with its real constraints.
      </p>
    </>
  );
}

function WhatIfPanel({ model }: { model: BoardModel }) {
  const w = model.whatIf;
  if (!w) return null;
  return (
    <>
      <p className="muted">
        <strong>{w.title}</strong> {w.intro} {w.headline}.
      </p>
      <div className="two-col">
        <div>
          <h3 className="col-title">Serve this week</h3>
          <ul className="lines">{w.served.map((l) => <LineItem key={l.who + l.volume} line={l} />)}</ul>
        </div>
        <div>
          <h3 className="col-title">Move to the next free week</h3>
          <ul className="lines">{w.moved.map((l) => <LineItem key={l.who + l.volume} line={l} />)}</ul>
        </div>
      </div>
      <p className="rule-note">{w.note}</p>
    </>
  );
}

/** The decision card: the recommendation first, the alternatives one tab away (ADR D-26). */
function DecisionCard({ rec, model, withWhatIf }: { rec: RecommendationView; model: BoardModel; withWhatIf: boolean }) {
  const labels = ["Recommendation"];
  const panels = [<RecommendationPanel key="rec" rec={rec} actionsNote={model.actionsNote} />];
  if (!rec.decided) {
    labels.push("Build ahead");
    panels.push(<PrebuildPanel key="pre" rec={rec} />);
  }
  if (withWhatIf && model.whatIf) {
    labels.push("What if");
    panels.push(<WhatIfPanel key="what" model={model} />);
  }
  if (withWhatIf && model.sensitivity && !rec.decided) {
    labels.push("How sure");
    panels.push(
      <div key="sure" className="stack">
        <p className="col-title">{model.sensitivity.title}</p>
        {model.sensitivity.lines.map((l) => (
          <p key={l} className="muted">
            {l}
          </p>
        ))}
      </div>,
    );
  }
  return (
    <section className="card" aria-labelledby={`rec-${rec.week}`}>
      <p className={`eyebrow ${rec.decided ? "eyebrow-done" : ""}`}>{rec.decided ? "Decided" : "Decision needed"}</p>
      <h2 id={`rec-${rec.week}`} className="card-title big">
        {rec.headline}
      </h2>
      <p className="muted">
        {rec.freeText} · {rec.wantedText}
      </p>
      {labels.length > 1 ? <Tabs label={`Options for ${rec.headline}`} labels={labels} panels={panels} /> : panels}
    </section>
  );
}

/** How the ranking is made: inputs, hard constraints and limits, one click away (progressive disclosure). */
function Methodology() {
  return (
    <section className="card" aria-labelledby="method-title">
      <h2 id="method-title" className="card-title">
        How the ranking works
      </h2>
      <p className="muted">Open any part to see the inputs and assumptions behind the recommendation.</p>
      <details className="more">
        <summary>The rule, in one line</summary>
        <p className="muted">
          For each short week, every competing request is priced as the ringgit lost if it waits one more week. The
          request with more at stake is served first; the others are offered the next week that has room. Within about
          the close-call band the call is treated as a tie, and whoever confirmed first goes first.
        </p>
      </details>
      <details className="more">
        <summary>Hard constraints (never traded off)</summary>
        <ul className="reasons">
          <li>Confirmed orders and reserved call-off slots are committed volume: they are never bumped.</li>
          <li>A request that loses is moved to a later week with room, never silently refused.</li>
          <li>Nothing is recorded or sent until a named person approves it.</li>
        </ul>
      </details>
      <details className="more">
        <summary>Economic inputs and what they mean</summary>
        <ul className="reasons">
          <li>
            Internal project: estimated late-handover cost (purchase price × the late-delivery damages rate, spread over a year, per
            day of handover slip), only once the project is past its deadline and buffer. This is an exposure estimate, not an
            attributable loss.
          </li>
          <li>
            Outside order: contribution margin at risk (order value × margin), plus a loss-risk amount for key accounts.
            Order value is revenue; only the margin is counted.
          </li>
          <li>Every figure is illustrative and computed from the synthetic project and customer cards.</li>
        </ul>
        <p className="muted">
          See <Link href="/sources">Sources & assumptions</Link> for every input, or test your own numbers in{" "}
          <Link href="/scenarios">Dataset & what-if</Link>.
        </p>
      </details>
      <details className="more">
        <summary>What it does not do</summary>
        <ul className="reasons">
          <li>It does not forecast demand and does not decide on its own.</li>
          <li>Yard space, curing cycles and transport are not modelled; a plant would add its real constraints.</li>
          <li>Approval limits and escalation rules shown in this demo are proposed, not Chin Hin policy.</li>
        </ul>
      </details>
    </section>
  );
}

const TONE: Record<string, string> = { "weeks-short": "kpi-alert", "delay-avoided": "kpi-seeded" };

export function Board({ model, counts }: { model: BoardModel; counts?: NavCounts }) {
  const [first, ...others] = model.recommendations;
  return (
    <Shell
      counts={counts}
      current="/board"
      banner={model.banner}
      title="Capacity & ranking"
      lede={
        <>
          <p>{`${model.plant} · ${model.product} · ${model.range}`}</p>
          <p>Where a week is short, the rule ranks requests by the ringgit at stake.</p>
        </>
      }
      actions={
        first && !first.decided ? (
          <Link className="button" href="/decisions">
            Review & decide
          </Link>
        ) : undefined
      }
    >
      <section aria-label="Headline figures" className="kpis">
        {model.kpis.map((k) => (
          <div key={k.id} className={`kpi ${TONE[k.id] ?? ""}`}>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-note">{k.note}</div>
          </div>
        ))}
      </section>
      <Glossary terms={["free", "stake", "float", "buildAhead", "closeCall"]} />

      <div className="split">
        <section className="card" aria-labelledby="chart-title">
          <h2 id="chart-title" className="card-title">
            Spare or short capacity, by week
          </h2>
          <p className="muted">Cubic metres left after confirmed orders and this week&apos;s new requests.</p>
          <p className="scroll-hint">Narrow screen: scroll the chart sideways to see every week, or open the table below.</p>
          <div className="chart-scroll" tabIndex={0} role="group" aria-label="Scrollable chart">
            <ChartSvg chart={model.chart} />
          </div>
          <Legend />
          {model.covered.map((c) => (
            <div key={c.weekName} className="chart-note" aria-labelledby={`covered-${c.weekName}`} role="group">
              <p>
                <span className="eyebrow eyebrow-done" id={`covered-${c.weekName}`}>
                  {c.headline}
                </span>
              </p>
              <ul className="moves">{c.moves.map((m) => <li key={m}>{m}</li>)}</ul>
              <p className="muted">{c.note}</p>
            </div>
          ))}
          <details className="twin">
            <summary>Show as a table</summary>
            <div className="table-scroll" tabIndex={0} role="group" aria-label="Scrollable table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Week</th>
                    <th scope="col">Capacity</th>
                    <th scope="col">Committed</th>
                    <th scope="col">Free</th>
                    <th scope="col">New requests</th>
                    <th scope="col">Spare or short</th>
                  </tr>
                </thead>
                <tbody>
                  {model.weekTable.map((r) => (
                    <tr key={r.week}>
                      <th scope="row">{r.week}</th>
                      <td>{r.capacity}</td>
                      <td>{r.committed}</td>
                      <td>{r.free}</td>
                      <td>{r.wanted}</td>
                      <td>{r.spare}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          {model.horizon ? (
            <p className="horizon">
              <Link className="button secondary" href={model.horizon.href}>
                {model.horizon.label}
              </Link>
            </p>
          ) : null}
        </section>
        {first ? (
          <DecisionCard rec={first} model={model} withWhatIf />
        ) : (
          <section className="card">
            <h2 className="card-title">No week needs a decision</h2>
            <p className="muted">Every request fits in the capacity left after confirmed orders.</p>
          </section>
        )}
      </div>

      {others.map((rec) => (
        <DecisionCard key={rec.week} rec={rec} model={model} withWhatIf={false} />
      ))}

      {model.slots ? (
        <section className="card" aria-labelledby="slots-title">
          <h2 id="slots-title" className="card-title">
            Reserved slots
          </h2>
          <p className="muted">{model.slots.note}</p>
          <SlotTable slots={model.slots.rows} />
          <div className="actions">
            <Link className="button secondary" href="/calloffs">
              Confirm a call-off
            </Link>
          </div>
        </section>
      ) : null}

      {model.orders && (
        <section className="card" aria-labelledby="orders-title">
          <h2 id="orders-title" className="card-title">
            {model.orders.title}
          </h2>
          <p className="muted">{model.orders.note}</p>
          <div className="table-scroll" tabIndex={0} role="group" aria-label="Scrollable table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Order</th>
                  <th scope="col">Tier</th>
                  <th scope="col">Why it needs a person</th>
                </tr>
              </thead>
              <tbody>
                {model.orders.rows.map((r) => (
                  <tr key={r.who + r.what + r.why}>
                    <th scope="row">{r.who}</th>
                    <td>{r.what}</td>
                    <td>
                      <span className="tag">{r.tier}</span>
                    </td>
                    <td className="wrap">{r.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="actions">
            <Link className="button secondary" href="/inbox">
              Open the orders inbox
            </Link>
          </div>
        </section>
      )}

      {model.focus && (
        <section className="card" aria-labelledby="focus-title">
          <h2 id="focus-title" className="card-title">
            Requests competing in {model.focus.weekName}
          </h2>
          <p className="muted">{model.focus.committed}</p>
          <div className="table-scroll" tabIndex={0} role="group" aria-label="Scrollable table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Who</th>
                  <th scope="col">Side</th>
                  <th scope="col">Volume</th>
                  <th scope="col">Confirmed</th>
                </tr>
              </thead>
              <tbody>
                {model.focus.rows.map((r) => (
                  <tr key={r.who + r.volume + r.detail}>
                    <th scope="row">{r.who}</th>
                    <td>{r.side}</td>
                    <td>{r.volume}</td>
                    <td>{r.detail.replace("confirmed ", "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Methodology />

      <footer className="footer">
        <p>{model.notBuilt}</p>
      </footer>
    </Shell>
  );
}
