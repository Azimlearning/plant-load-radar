// "Fill the line" (ADR D-38). A synchronous, hook-free component apart from the slider: it lays out strings from the view-model.

import { Intro } from "../intro";
import { NameInput } from "../name-input";
import { MAX_NAME } from "@/ledger/decide";
import { Shell, type NavCounts } from "../shell";
import type { FillModel } from "@/data/fill";
import { LineSlider } from "./line-slider";

const Select = ({ name, label, options, placeholder }: { name: string; label: string; options: { value: string; label: string }[]; placeholder: string }) => (
  <label>
    {label}
    <select name={name} required defaultValue="">
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </label>
);

export function Fill({ model, action, counts }: { model: FillModel; action?: (formData: FormData) => void | Promise<void>; counts?: NavCounts }) {
  const { line, assure, offers } = model;
  return (
    <Shell counts={counts} current="/fill" banner={model.banner} title={model.title} lede={<Intro text={model.intro} />}>
      <section className="card" aria-labelledby="line-title">
        <h2 id="line-title" className="card-title">
          The new line: what an empty week costs
        </h2>
        <p className="fill-headline">{line.headline}</p>
        <LineSlider line={line} />
        <p className="muted">{line.compare}</p>
        <div className="table-scroll" tabIndex={0} role="group" aria-label="Public facts behind the new-line figures">
          <table>
            <thead>
              <tr>
                <th scope="col">Public fact</th>
                <th scope="col">Value</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {line.facts.map((f) => (
                <tr key={f.label}>
                  <th scope="row" className="wrap">
                    {f.label}
                  </th>
                  <td>{f.value}</td>
                  <td className="wrap">
                    <a className="text-link" href={f.url} target="_blank" rel="noreferrer">
                      {f.source}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{line.method}</p>
      </section>

      <section className="card" id="contract" aria-labelledby="assure-title">
        <h2 id="assure-title" className="card-title">
          Supply Assurance: sell the empty weeks forward
        </h2>
        <ul className="fill-how">
          {assure.how.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        {assure.error ? (
          <p className="error" role="alert">
            {assure.error}
          </p>
        ) : null}
        {assure.signed ? (
          <p className="answer card" role="status">
            Contract signed. Its volume is now held in every week it covers, on the board and on every page.
          </p>
        ) : null}
        <form className="form" action={action}>
          <div className="row">
            <Select name="customerId" label="Outside customer" options={assure.customerOptions} placeholder="Choose a customer" />
            <Select name="startWeek" label="First week" options={assure.weekOptions} placeholder="Choose a week" />
            <Select name="weeks" label="For how long" options={assure.weeksOptions} placeholder="Choose a length" />
            <label>
              Cubic metres a week
              <input type="number" name="m3PerWeek" min={1} step={1} required inputMode="numeric" />
            </label>
            <label>
              Your name (required)
              <NameInput name="signedBy" maxLength={MAX_NAME} />
            </label>
          </div>
          <div className="actions">
            <button type="submit">Sign the contract</button>
          </div>
        </form>

        <h3 className="fill-h3">Signed contracts</h3>
        {assure.rows.length === 0 ? (
          <p className="muted">No contracts signed in this browser yet.</p>
        ) : (
          <div className="table-scroll" tabIndex={0} role="group" aria-label="Signed contracts">
            <table>
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Weeks</th>
                  <th scope="col">A week</th>
                  <th scope="col">Volume</th>
                  <th scope="col">Order value</th>
                  <th scope="col">Deposit in</th>
                  <th scope="col">Credit owed if missed</th>
                  <th scope="col">Signed by</th>
                </tr>
              </thead>
              <tbody>
                {assure.rows.map((r) => (
                  <tr key={r.customer + r.weeks}>
                    <th scope="row">{r.customer}</th>
                    <td>{r.weeks}</td>
                    <td>{r.perWeek}</td>
                    <td>{r.volume}</td>
                    <td>{r.orderValue}</td>
                    <td>{r.deposit}</td>
                    <td>{r.credit}</td>
                    <td>{r.signedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p>
          Deposits in before a block is made: <strong>{assure.deposits}</strong>
        </p>

        <h3 className="fill-h3">Committed demand, week by week</h3>
        <div className="table-scroll" tabIndex={0} role="group" aria-label="Committed demand by week">
          <table>
            <thead>
              <tr>
                <th scope="col">Week</th>
                <th scope="col">Capacity</th>
                <th scope="col">Confirmed and reserved</th>
                <th scope="col">Under contract</th>
                <th scope="col">Requests waiting</th>
                <th scope="col">Not yet committed</th>
              </tr>
            </thead>
            <tbody>
              {assure.commit.map((c) => (
                <tr key={c.week}>
                  <th scope="row">{c.week}</th>
                  <td>{c.capacity}</td>
                  <td>{c.firm}</td>
                  <td>{c.assured}</td>
                  <td>{c.waiting}</td>
                  <td>{c.open}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{assure.note}</p>
      </section>

      <section className="card" aria-labelledby="offers-title">
        <h2 id="offers-title" className="card-title">
          Who to offer the idle weeks to
        </h2>
        <p>{offers.summary}</p>
        <div className="table-scroll" tabIndex={0} role="group" aria-label="Idle capacity by week">
          <table>
            <thead>
              <tr>
                <th scope="col">Week</th>
                <th scope="col">Nobody is asking for</th>
                <th scope="col">Margin if sold</th>
              </tr>
            </thead>
            <tbody>
              {offers.weeks.map((w) => (
                <tr key={w.week}>
                  <th scope="row">{w.week}</th>
                  <td>{w.sellable}</td>
                  <td>{w.worth}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {offers.rows.length === 0 ? (
          <p className="muted">{offers.empty}</p>
        ) : (
          <ol className="fill-offers">
            {offers.rows.map((o) => (
              <li key={o.customer}>
                <p>
                  <strong>{o.customer}</strong>. {o.why}
                </p>
                <label>
                  Draft offer (edit before sending)
                  <textarea defaultValue={o.draft} rows={4} />
                </label>
              </li>
            ))}
          </ol>
        )}
        {offers.cash ? (
          <p className="callout" data-testid="deposit-cash">
            {offers.cash}
          </p>
        ) : null}
        <p className="muted">{offers.note}</p>
      </section>
    </Shell>
  );
}
