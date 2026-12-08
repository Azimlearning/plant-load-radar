// "Beyond the brief" (deck slide 5; ADR D-31). A synchronous, hook-free component: it receives a finished AddonsModel and
// only lays it out. It performs no arithmetic and formats no numbers (see addons.test.tsx).

import { Glossary } from "../glossary";
import { Bars, Columns, Method } from "../charts";
import { Intro } from "../intro";
import type { AddonsModel } from "@/data/addons";
import { Shell, type NavCounts } from "../shell";

export function Addons({ model, counts }: { model: AddonsModel; counts?: NavCounts }) {
  const w = model.warning;
  const r = model.reliability;
  return (
    <Shell counts={counts} current="/addons" banner={model.banner} title={model.title} lede={<Intro text={model.intro} />}>
      <Glossary terms={["free", "walk", "stake"]} />
      <section className="card" aria-labelledby="ew-title">
        <h2 id="ew-title" className="card-title">
          1 · Demand early warning
        </h2>
        <p>{w.summary}</p>
        <p className="flag">{w.story}</p>
        <Columns label="Requested and expected volume by week, against free capacity" data={w.chart} legend={[{ name: "Requested", tone: "s1" }, { name: "Expected from programmes", tone: "s2" }, { name: "Free capacity", tone: "line" }]} />
        <details className="method">
          <summary>Show as a table, with what to do</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Week-by-week outlook">
          <table>
            <thead>
              <tr>
                <th scope="col">Week</th>
                <th scope="col">Free</th>
                <th scope="col">Requested</th>
                <th scope="col">Expected from programmes</th>
                <th scope="col">Left over</th>
                <th scope="col">Status</th>
                <th scope="col">What to do</th>
              </tr>
            </thead>
            <tbody>
              {w.rows.map((row) => (
                <tr key={row.week} className={row.status === "ok" ? undefined : "result-row"}>
                  <th scope="row">
                    {row.week}
                    <div className="muted">{row.starts}</div>
                  </th>
                  <td>{row.free}</td>
                  <td>{row.requested}</td>
                  <td>{row.expected}</td>
                  <td>{row.margin}</td>
                  <td>
                    <span className={`badge ${row.status === "short" ? "badge-critical" : row.status === "warning" ? "badge-warning" : "badge-success"}`}>{row.statusText}</span>
                  </td>
                  <td>{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
        <h3>Programme demand not yet ordered</h3>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Expected demand by project">
          <table>
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Week</th>
                <th scope="col">Programme needs</th>
                <th scope="col">Ordered, requested or reserved</th>
                <th scope="col">Expected, not allocated</th>
                <th scope="col">Warning given</th>
              </tr>
            </thead>
            <tbody>
              {w.expected.map((e) => (
                <tr key={`${e.project}-${e.week}`}>
                  <th scope="row">{e.project}</th>
                  <td>{e.week}</td>
                  <td>{e.programme}</td>
                  <td>{e.known}</td>
                  <td>{e.expected}</td>
                  <td>{e.warnedWeeks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {w.noProgramme ? <p className="muted">{w.noProgramme}</p> : null}
        <Method text={w.method} />
      </section>

      <section className="card" aria-labelledby="rel-title">
        <h2 id="rel-title" className="card-title">
          2 · Customer reliability profile
        </h2>
        <p>{r.summary}</p>
        <Bars label="Chance each customer walks if asked to wait, as a range" data={r.chart} legend={[{ name: "From its record", tone: "s1" }, { name: "Assumed: no record", tone: "muted" }]} />
        <details className="method">
          <summary>Show as a table, with the cost of a week&apos;s wait</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Reliability by customer">
          <table>
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Record, last 12 months</th>
                <th scope="col">Chance it walks if asked to wait</th>
                <th scope="col">Open request</th>
                <th scope="col">Cost of a week&apos;s wait, from record</th>
                <th scope="col">Same, on the assumed range</th>
                <th scope="col">Range</th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((row) => (
                <tr key={row.customer}>
                  <th scope="row">{row.customer}</th>
                  <td>{row.record}</td>
                  <td>
                    {row.walk}
                    <div className="muted">{row.fromRecord ? "from its record" : "assumed: no record"}</div>
                  </td>
                  <td>{row.pending}</td>
                  <td>{row.waitCost}</td>
                  <td>{row.assumedCost}</td>
                  <td>{row.tighter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
        <Method text={r.method} />
      </section>
    </Shell>
  );
}
