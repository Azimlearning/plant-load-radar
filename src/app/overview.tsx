// The overview dashboard (ADR D-28): the landing page. It answers, in order: what is the capacity situation, is there a
// shortage, which requests need attention, what is at stake, and what to review next. A synchronous component laying out
// a finished OverviewModel; it formats no numbers.

import Link from "next/link";
import type { OverviewModel } from "@/data/overview";
import { ChartSvg, Legend, LineItem } from "./board";
import { GettingStarted } from "./getting-started";
import { Icon } from "./icons";
import { Shell, type NavCounts } from "./shell";

const ICON = { critical: "alert", warning: "clock", ok: "check" } as const;

export function Overview({ model, counts }: { model: OverviewModel; counts?: NavCounts }) {
  return (
    <Shell
      current="/"
      counts={counts}
      banner={model.banner}
      title={model.title}
      lede={
        <p>
          {model.subtitle}. Data through <strong>{model.historyTo}</strong> · planning date <strong>{model.planningDate}</strong>
        </p>
      }
      actions={
        <>
          <Link className="button secondary" href="/requests">
            View requests
          </Link>
          <Link className="button" href={model.ranking ? "/decisions" : "/board"}>
            {model.ranking ? "Review allocation" : "Open allocation"}
          </Link>
        </>
      }
    >
      <GettingStarted />

      <section aria-label="Headline figures" className="kpis">
        {model.kpis.map((k) => (
          <div key={k.id} className={`kpi ${k.tone === "alert" ? "kpi-alert" : ""}`}>
            <div className="kpi-label" title={k.help}>
              {k.label}
            </div>
            <div className="kpi-value">
              {k.value}
              {k.unit ? <span className="kpi-unit">{k.unit}</span> : null}
            </div>
            <div className="kpi-note">{k.note}</div>
            <details className="more">
              <summary>What is this?</summary>
              <p className="muted">{k.help}</p>
            </details>
          </div>
        ))}
      </section>

      <div className="split">
        <section className="card" aria-labelledby="ov-chart">
          <div className="card-head">
            <div>
              <h2 id="ov-chart" className="card-title">
                Capacity against demand, by week
              </h2>
              <p className="card-sub">{model.chartNote}</p>
            </div>
            <Link className="text-link" href="/board">
              Full allocation view <Icon name="arrow" size={16} />
            </Link>
          </div>
          <div className="chart-scroll" tabIndex={0} role="group" aria-label="Scrollable chart">
            <ChartSvg chart={model.chart} />
          </div>
          <Legend />
        </section>

        <section className="card" aria-labelledby="ov-attention">
          <h2 id="ov-attention" className="card-title">
            Needs attention
          </h2>
          {model.attention.length === 0 ? (
            <div className="empty">
              <strong>Nothing needs a decision</strong>Every request fits the capacity left after confirmed orders.
            </div>
          ) : (
            <ul className="attention">
              {model.attention.map((a) => (
                <li key={a.title}>
                  <span className={`a-icon ${a.tone === "critical" ? "" : a.tone === "ok" ? "ok" : "warn"}`}>
                    <Icon name={ICON[a.tone]} size={16} />
                  </span>
                  <div className="a-body">
                    <span className="a-title">{a.title}</span>
                    <span className="muted">{a.detail}</span>
                  </div>
                  <Link className="button secondary small" href={a.href}>
                    {a.cta}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="split">
        <section className="card" aria-labelledby="ov-ranking">
          <div className="card-head">
            <div>
              <p className="eyebrow">{model.ranking ? "Decision needed" : "Up to date"}</p>
              <h2 id="ov-ranking" className="card-title">
                {model.ranking ? `Recommended priority for ${model.ranking.headline}` : "No week needs a decision"}
              </h2>
              {model.ranking ? (
                <p className="card-sub">
                  {model.ranking.free} free · {model.ranking.wanted} requested. Ranked by the ringgit lost if each request waited one more week.
                </p>
              ) : null}
            </div>
          </div>
          {model.ranking ? (
            <>
              <ul className="lines">
                {model.ranking.served.map((l, i) => (
                  <LineItem key={l.who + l.volume} line={l} rank={i + 1} />
                ))}
                {model.ranking.moved.map((l, i) => (
                  <LineItem key={l.who + l.volume} line={l} rank={model.ranking!.served.length + i + 1} />
                ))}
              </ul>
              <div className="actions">
                <Link className="button" href="/decisions">
                  Review & decide
                </Link>
                <span className="actions-note">A recommendation, not a decision. A named person approves it or overrides it with a reason.</span>
              </div>
            </>
          ) : (
            <p className="muted">Every competing week has been decided. See the decision log for the record.</p>
          )}
        </section>

        <section className="card" aria-labelledby="ov-recent">
          <div className="card-head">
            <h2 id="ov-recent" className="card-title">
              Recent decisions
            </h2>
            <Link className="text-link" href="/ledger">
              Decision log <Icon name="arrow" size={16} />
            </Link>
          </div>
          {model.recent.length === 0 ? (
            <div className="empty">
              <strong>No decisions yet</strong>Decisions appear here once a person records one.
            </div>
          ) : (
            <ul className="timeline">
              {model.recent.map((d) => (
                <li key={d.id} className={d.yours ? "t-you" : undefined}>
                  <div className="t-head">
                    <strong>
                      {d.week}: {d.served} served
                    </strong>
                    <span className="muted">{d.when}</span>
                  </div>
                  <p className="t-sub">
                    {d.value} at stake · moved: {d.pushed} · by {d.by} {d.yours ? <span className="badge badge-info">Your decision</span> : <span className="badge badge-neutral">Seeded history</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card" aria-labelledby="ov-data">
        <div className="card-head">
          <div>
            <h2 id="ov-data" className="card-title">
              About this data
            </h2>
            <p className="card-sub">Synthetic demonstration data. Every party is fictional; it is not Chin Hin operational data, and no ERP is connected.</p>
          </div>
          <Link className="button secondary small" href="/scenarios">
            Dataset & what-if
          </Link>
        </div>
        <dl className="facts">
          {model.dataset.map((d) => (
            <div key={d.label} style={{ display: "contents" }}>
              <dt>{d.label}</dt>
              <dd>{d.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Shell>
  );
}
