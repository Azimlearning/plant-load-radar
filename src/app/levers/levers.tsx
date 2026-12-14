// "Commercial levers" (ADR D-33). A synchronous, hook-free component: it receives a finished LeversModel and only lays it
// out. It performs no arithmetic and formats no numbers (see levers.test.tsx).

import type { LeversModel } from "@/data/levers";
import { Bars, Columns, Method } from "../charts";
import { Intro } from "../intro";
import { Shell, type NavCounts } from "../shell";

export function Levers({ model, counts }: { model: LeversModel; counts?: NavCounts }) {
  const { sell, patience, terms } = model;
  return (
    <Shell counts={counts} current="/levers" banner={model.banner} title={model.title} lede={<Intro text={model.intro} />}>
      <section className="card" aria-labelledby="sell-title">
        <h2 id="sell-title" className="card-title">
          Saleable spare capacity
        </h2>
        <p className="flag">{sell.summary}</p>
        <Columns label="Free capacity by week: placed, kept for programmes, sellable" data={sell.chart} legend={[{ name: "Placed by the rule", tone: "muted" }, { name: "Kept for programmes", tone: "s1" }, { name: "Sellable", tone: "s2" }]} />
        <details className="method">
          <summary>Show as a table</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Spare capacity by week">
          <table>
            <thead>
              <tr>
                <th scope="col">Week</th>
                <th scope="col">Free</th>
                <th scope="col">Placed by the rule</th>
                <th scope="col">Kept for programmes</th>
                <th scope="col">Sellable</th>
                <th scope="col">Margin if sold</th>
              </tr>
            </thead>
            <tbody>
              {sell.rows.map((row) => (
                <tr key={row.week} className={row.open ? "result-row" : undefined}>
                  <th scope="row">{row.week}</th>
                  <td>{row.free}</td>
                  <td>{row.placed}</td>
                  <td>{row.expected}</td>
                  <td>{row.open ? <span className="badge badge-success">{row.sellable}</span> : row.sellable}</td>
                  <td>{row.worth}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
        <Method text={sell.method} />
      </section>

      <section className="card" aria-labelledby="patience-title">
        <h2 id="patience-title" className="card-title">
          Rescheduling incentive
        </h2>
        {patience.rows.length === 0 ? (
          <p>{patience.empty}</p>
        ) : (
          <>
            <p className="flag">{patience.summary}</p>
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Offers to customers asked to wait">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Asked for</th>
                    <th scope="col">Moved to</th>
                    <th scope="col">Lost if it walks</th>
                    <th scope="col">Chance it walks</th>
                    <th scope="col">Deferral offer recommended</th>
                    <th scope="col">Rule still ahead by</th>
                  </tr>
                </thead>
                <tbody>
                  {patience.rows.map((row) => (
                    <tr key={`${row.customer}-${row.request}`}>
                      <th scope="row">{row.customer}</th>
                      <td>{row.request}</td>
                      <td>{row.movedTo}</td>
                      <td>{row.atRisk}</td>
                      <td>
                        {row.walk}
                        <div className="muted">{row.fromRecord ? "from its record" : "assumed: no record"}</div>
                      </td>
                      <td>
                        <strong>{row.offer}</strong>
                        <div className="muted">{row.perM3} per m³</div>
                      </td>
                      <td>{row.advantage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <Method text={patience.method} />
      </section>

      <section className="card" aria-labelledby="terms-title">
        <h2 id="terms-title" className="card-title">
          Margin after payment terms
        </h2>
        <p className="flag">{terms.summary}</p>
        <Bars label="Share of margin eaten by payment terms, by customer" data={terms.chart} />
        <details className="method">
          <summary>Show as a table</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Margin after payment terms by customer">
          <table>
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Pays in</th>
                <th scope="col">Margin per m³</th>
                <th scope="col">Deferral financing, per m³</th>
                <th scope="col">Margin left, per m³</th>
                <th scope="col">Share of margin eaten</th>
              </tr>
            </thead>
            <tbody>
              {terms.rows.map((row) => (
                <tr key={row.customer}>
                  <th scope="row">{row.customer}</th>
                  <td>{row.days}</td>
                  <td>{row.margin}</td>
                  <td>{row.financing}</td>
                  <td>{row.left}</td>
                  <td>{row.eaten}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </details>
        <Method text={terms.method} />
      </section>
    </Shell>
  );
}
