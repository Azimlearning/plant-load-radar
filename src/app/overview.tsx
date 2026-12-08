// The overview dashboard (ADR D-28, art direction D-29): the landing page. It answers, in order: what is the capacity
// situation this planning week, is there a shortage, which request goes first, what is at stake, and what was decided
// before. A synchronous component laying out a finished OverviewModel; it formats no numbers.

import Link from "next/link";
import type { ColumnDatum } from "@/data/chart";
import type { OverviewModel } from "@/data/overview";
import { GettingStarted } from "./getting-started";
import { Icon } from "./icons";
import { Bars, Columns } from "./charts";
import { FocusStrip } from "./load-strip";
import { Shell, type NavCounts } from "./shell";

const ICON = { critical: "alert", warning: "clock", ok: "check" } as const;

function Hero({ model }: { model: OverviewModel }) {
  const h = model.hero;
  const r = model.ranking;
  const g = h.gauge;
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className={`hero-alarm ${h.tone === "ok" ? "is-ok" : ""}`}>
        <div className="hero-top">
          <p className={`status-tag status-tag-${h.tone}`}>{h.status}</p>
          <p className="hero-kicker">
            <span className="hero-page">{model.title}</span>
            <span className="hero-context">{h.context}</span>
          </p>
        </div>
        <div className="hero-text">
          <h1 id="hero-title" className="hero-title">
            {h.headline}
          </h1>
          <p className="hero-line">{h.line}</p>
          {r ? <p className="hero-lead">{r.lead}</p> : null}
        </div>
        <div className="hero-actions">
          <Link className="button" href={r ? "/decisions" : "/board"}>
            {r ? "Review & decide" : "Open allocation"} <Icon name="arrow" size={16} />
          </Link>
          <Link className="button on-dark" href="/requests">
            View requests
          </Link>
        </div>
      </div>
      {r && g ? (
        <div className="hero-gauge">
          <p className="gauge-head label">
            <span>{r.weekName} load</span>
            <span>Free capacity after confirmed orders</span>
          </p>
          <div className="gauge">
            <svg viewBox="0 0 60 60" aria-hidden="true">
              <circle className="g-track" cx="30" cy="30" r="25" fill="none" strokeWidth="7" />
              <circle className="g-fits" cx="30" cy="30" r="25" fill="none" strokeWidth="7" pathLength={1} strokeDasharray={`${g.fits} 1`} />
              <circle className="g-short" cx="30" cy="30" r="25" fill="none" strokeWidth="7" pathLength={1} strokeDasharray={`${g.short} 1`} strokeDashoffset={-g.fits} />
            </svg>
            <div className="gauge-center">
              <span className="gauge-pct">{g.pct}</span>
              <span className="gauge-cap">of free capacity requested</span>
              <span className="gauge-over">{g.over}</span>
            </div>
          </div>
          <ul className="gauge-key">
            <li>
              <i style={{ background: "var(--steel)" }} /> Fits
            </li>
            <li>
              <i style={{ background: "var(--red)" }} /> Past capacity
            </li>
          </ul>
          <dl className="hero-readout">
            <div>
              <dt>Free</dt>
              <dd>{r.strip.free}</dd>
            </div>
            <div>
              <dt>Requested</dt>
              <dd>{r.strip.wanted}</dd>
            </div>
            <div className="hero-readout-short">
              <dt>Short by</dt>
              <dd>{r.strip.short}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </section>
  );
}

export function Overview({ model, counts, spare }: { model: OverviewModel; counts?: NavCounts; spare?: { summary: string; chart: ColumnDatum[] } }) {
  return (
    <Shell current="/" counts={counts} banner={model.banner} title={model.title} hero={<Hero model={model} />}>
      <section aria-label="Headline figures" className="readout">
        {model.kpis.map((k) => (
          <div key={k.id} className={`readout-cell ${k.tone === "alert" ? "is-alert" : ""}`}>
            <p className="label">{k.label}</p>
            <p className="readout-value">
              {k.value}
              {k.unit ? <span className="readout-unit">{k.unit}</span> : null}
            </p>
            <p className="readout-note">{k.note}</p>
            <details className="more">
              <summary>What is this?</summary>
              <p className="muted">{k.help}</p>
            </details>
          </div>
        ))}
      </section>

      {model.ranking ? (
        <section className="panel" aria-labelledby="ov-strip">
          <div className="panel-head">
            <div>
              <p className="label">The load strip · {model.ranking.weekName}</p>
              <h2 id="ov-strip" className="panel-title">
                How the rule fills {model.ranking.weekName}
              </h2>
            </div>
            <p className="label">To scale · point at a request</p>
          </div>
          <FocusStrip strip={model.ranking.strip} caption="Free capacity after confirmed orders; the dashed line is capacity, red is what moves" />
        </section>
      ) : null}

      <GettingStarted />

      <div className="editorial">
        <section className="panel panel-wide" aria-labelledby="ov-load">
          <div className="panel-head">
            <div>
              <p className="label">Horizon · {model.range}</p>
              <h2 id="ov-load" className="panel-title">
                Demand by week
              </h2>
            </div>
            <Link className="text-link" href="/board">
              Full allocation view <Icon name="arrow" size={16} />
            </Link>
          </div>
          <Columns label="Requested volume by week, internal and outside, against free capacity" data={model.demand} legend={[{ name: "Internal projects", tone: "s1" }, { name: "Outside customers", tone: "s2" }, { name: "Free capacity", tone: "line" }]} />
        </section>

        <section className="panel panel-rail" aria-labelledby="ov-attention">
          <p className="label">Queue</p>
          <h2 id="ov-attention" className="panel-title">
            Needs attention
          </h2>
          {model.attention.length === 0 ? (
            <div className="empty">
              <span className="empty-mark" aria-hidden="true">
                <Icon name="check" size={18} />
              </span>
              <strong>Nothing needs a decision</strong>
              <span>Every request fits the capacity left after confirmed orders.</span>
            </div>
          ) : (
            <ul className="attention">
              {model.attention.map((a) => (
                <li key={a.title} className={`att att-${a.tone}`}>
                  <span className="a-icon" aria-hidden="true">
                    <Icon name={ICON[a.tone]} size={16} />
                  </span>
                  <div className="a-body">
                    <span className="a-title">{a.title}</span>
                    <span className="a-detail">{a.detail}</span>
                    <Link className="a-link" href={a.href}>
                      {a.cta} <Icon name="arrow" size={14} />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <details className="more-detail">
        <summary>More detail: priority queue, recent decisions, spare capacity, the dataset</summary>
      <div className="editorial editorial-flip">
        <section className="panel panel-wide" aria-labelledby="ov-ranking">
          <p className="label">{model.ranking ? `Priority queue · ${model.ranking.weekName}` : "Priority queue"}</p>
          <h2 id="ov-ranking" className="panel-title">
            {model.ranking ? "Who the rule serves first" : "No week needs a decision"}
          </h2>
          {model.ranking ? (
            <>
              <p className="panel-sub">
                {model.ranking.free} free · {model.ranking.wanted} requested · ranked by ringgit at stake if it waits a week
              </p>
              <Bars label="Ringgit at stake by request" data={model.queue} legend={[{ name: "Served", tone: "s1" }, { name: "Moved", tone: "muted" }]} />
              <div className="actions">
                <Link className="button" href="/decisions">
                  Review & decide
                </Link>
                <span className="actions-note">A named person approves or overrides it.</span>
              </div>
            </>
          ) : (
            <div className="empty">
              <span className="empty-mark" aria-hidden="true">
                <Icon name="check" size={18} />
              </span>
              <strong>Every competing week has been decided</strong>
              <span>The decision log holds the record of who decided and why.</span>
            </div>
          )}
        </section>

        <section className="panel panel-rail" aria-labelledby="ov-recent">
          <div className="panel-head">
            <div>
              <p className="label">Audit trail</p>
              <h2 id="ov-recent" className="panel-title">
                Recent decisions
              </h2>
            </div>
            <Link className="text-link" href="/ledger">
              Decision log <Icon name="arrow" size={16} />
            </Link>
          </div>
          {model.recent.length === 0 ? (
            <div className="empty">
              <span className="empty-mark" aria-hidden="true">
                <Icon name="history" size={18} />
              </span>
              <strong>No decisions yet</strong>
              <span>Decisions appear here once a person records one.</span>
            </div>
          ) : (
            <ol className="timeline">
              {model.recent.map((d) => (
                <li key={d.id} className={d.yours ? "t-you" : undefined}>
                  <span className="t-when">{d.when}</span>
                  <div className="t-body">
                    <p className="t-head">
                      <strong>{d.week}</strong> · {d.served} served
                    </p>
                    <p className="t-sub">
                      {d.value} at stake · moved {d.pushed} · {d.by}
                    </p>
                    <span className={`t-src ${d.yours ? "is-you" : ""}`}>{d.yours ? "Your decision" : "Seeded history"}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {spare ? (
        <section className="panel" aria-labelledby="ov-spare">
          <div className="panel-head">
            <div>
              <p className="label">Commercial levers</p>
              <h2 id="ov-spare" className="panel-title">
                Spare capacity to sell
              </h2>
              <p className="panel-sub">{spare.summary}</p>
            </div>
            <Link className="text-link" href="/levers">
              All levers <Icon name="arrow" size={16} />
            </Link>
          </div>
          <Columns label="Free capacity by week: placed, kept for programmes, sellable" data={spare.chart} legend={[{ name: "Placed by the rule", tone: "muted" }, { name: "Kept for programmes", tone: "s1" }, { name: "Sellable", tone: "s2" }]} />
        </section>
      ) : null}

      <section className="spec" aria-labelledby="ov-data">
        <div className="spec-head">
          <p className="label">Dataset</p>
          <h2 id="ov-data" className="panel-title">
            About this data
          </h2>
          <p className="panel-sub">Synthetic demonstration data. Every party is fictional; it is not Chin Hin operational data, and no ERP is connected.</p>
          <Link className="button secondary small" href="/scenarios">
            Dataset & what-if
          </Link>
        </div>
        <dl className="spec-grid">
          {model.dataset.map((d) => (
            <div key={d.label}>
              <dt>{d.label}</dt>
              <dd>{d.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      </details>
    </Shell>
  );
}
