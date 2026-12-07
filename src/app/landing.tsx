// The overview page, laid out as the product's website (ADR D-26): one claim, the live worked example, why now, the
// people it serves, how it works and what keeps it honest. A synchronous server component laying out a finished
// LandingModel; it formats no numbers.

import Link from "next/link";
import type { LandingModel } from "@/data/landing";
import { Shell, type NavCounts } from "./shell";

type StoryLine = NonNullable<LandingModel["story"]>["served"][number];

function Row({ l }: { l: StoryLine }) {
  return (
    <li className="line-item">
      <div className="line-main">
        <span className="line-who">{l.who}</span>
        <span className="tag">{l.side === "internal" ? "Internal" : "Outside"}</span>
      </div>
      <div className="line-value">
        <span className="rm">{l.value}</span> <span className="meaning">{l.valueMeaning}</span>
      </div>
    </li>
  );
}

export function Landing({ model, counts }: { model: LandingModel; counts?: NavCounts }) {
  return (
    <Shell current="/" banner={model.banner} title={model.title} counts={counts} hero={
      <section className="site-hero" aria-labelledby="hero-title">
        <div>
          <p className="page-for">{model.kicker}</p>
          <h1 id="hero-title" className="site-title">
            {model.title}: decide who gets the plant&apos;s capacity, in ringgit.
          </h1>
          <p className="site-lede">{model.tagline}</p>
          <div className="actions">
            <Link className="button" href="/board">
              Open today&apos;s board
            </Link>
            <Link className="text-link" href="/value">
              See what today costs ›
            </Link>
          </div>
        </div>
        {model.story ? (
          <div className="site-panel" aria-labelledby="story-title">
            <p className="eyebrow eyebrow-done">The rule, on one example</p>
            <h2 id="story-title" className="card-title big">
              {model.story.headline}
            </h2>
            <div>
              <h3 className="col-title">Served first</h3>
              <ul className="lines">{model.story.served.map((l) => <Row key={l.who + l.volume} l={l} />)}</ul>
            </div>
            <div>
              <h3 className="col-title">Moved to the next free week</h3>
              <ul className="lines">{model.story.moved.map((l) => <Row key={l.who + l.volume} l={l} />)}</ul>
            </div>
            <p className="rule-note">{model.story.verdict}</p>
          </div>
        ) : null}
      </section>
    }>
      <section className="site-section" aria-labelledby="why-title">
        <div>
          <h2 id="why-title">Why now.</h2>
          <p className="intro">Chin Hin&apos;s own published figures, with their sources.</p>
        </div>
        <div className="stat-row">
          {model.stats.map((s) => (
            <div key={s.id}>
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
              <span className="stat-source">{s.source}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="site-section" aria-labelledby="how-title">
        <div>
          <h2 id="how-title">Agents do the legwork, tools do the maths, people decide.</h2>
        </div>
        <ol className="steps">
          {model.steps.map((s) => (
            <li key={s.id}>
              <strong>{s.label}</strong>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="site-section" aria-labelledby="people-title">
        <div>
          <h2 id="people-title">Five people touch each allocation.</h2>
          <p className="intro">Each gets one view, built for what they need and free of what they don&apos;t.</p>
        </div>
        <div className="table-scroll" tabIndex={0} role="group" aria-label="Scrollable table">
          <table className="people-table">
            <thead>
              <tr>
                <th scope="col">Who</th>
                <th scope="col">Wants</th>
                <th scope="col">Does not want</th>
                <th scope="col">Their view</th>
              </tr>
            </thead>
            <tbody>
              {model.people.map((p) => (
                <tr key={p.id}>
                  <th scope="row">
                    {p.role}
                    <span className="field-help cell-sub">
                      {p.where}
                    </span>
                  </th>
                  <td>{p.wants}</td>
                  <td>{p.doesNotWant}</td>
                  <td>
                    <Link className="text-link" href={p.href}>
                      {p.cta}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="site-section" aria-labelledby="trust-title">
        <div>
          <h2 id="trust-title">Built to be checked.</h2>
          <p className="intro">Finance can trace every ringgit, and no message leaves without a person.</p>
        </div>
        <ul className="steps single">
          {model.guardrails.map((g) => (
            <li key={g}>
              <strong>{g}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section className="cta-band" aria-label="Open the demo">
        <p>See this week&apos;s decision on the board.</p>
        <Link className="button" href="/board">
          Open today&apos;s board
        </Link>
      </section>

      <footer className="footer">
        <p>{model.note}</p>
      </footer>
    </Shell>
  );
}
