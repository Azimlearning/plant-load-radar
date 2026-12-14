// "Line utilisation" (ADR D-38). A synchronous, hook-free component apart from the slider: it lays out strings from the view-model.

import { Intro } from "../intro";
import { NameInput } from "../name-input";
import { MAX_NAME } from "@/ledger/decide";
import { Shell, type NavCounts } from "../shell";
import type { FillModel } from "@/data/fill";
import { LineSlider } from "./line-slider";
import { Bars, Columns } from "../charts";
import { ControlPanel, DraftBubble, Note, Verdict } from "../roles";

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
          Idle capacity cost: new line
        </h2>
        <ControlPanel title="Move the slider: how full does the new line run?">
          <LineSlider line={line} />
        </ControlPanel>
        <Note more={<><p>{line.headline}</p><p>{line.compare}</p><p>{line.method}</p></>}>Illustrative margin; capacity and the Kota Tinggi ramp-up are public.</Note>
        <details className="method">
          <summary>Sources ({line.facts.length} public facts)</summary>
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
        </details>
      </section>

      <section className="card" id="contract" aria-labelledby="assure-title">
        <h2 id="assure-title" className="card-title">
          Supply Assurance: sell the empty weeks forward
        </h2>
        <ol className="term-cards" aria-label="How a Supply Assurance contract works">
          {assure.terms.map((t, i) => (
            <li key={t.title} className="term-card">
              <span className="step-n" data-n={i + 1} aria-hidden="true" />
              <strong>{t.title}</strong>
              <span>{t.text}</span>
            </li>
          ))}
        </ol>
        <Note more={<ul>{assure.how.map((h) => <li key={h}>{h}</li>)}</ul>}>Outside customers only: internal projects are never charged, so there is no transfer price.</Note>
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
        <ControlPanel title="Sign a contract">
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
        </ControlPanel>

        <div className="kpi-inline">
          <span className="kpi-label">Deposits in before a block is made</span>
          <span className="kpi-value">{assure.deposits}</span>
        </div>
        {assure.rows.length > 0 ? (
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
        ) : (
          <Note>No contracts signed in this browser yet.</Note>
        )}

        <h3 className="fill-h3">Committed demand, week by week</h3>
        <Columns label="Committed demand by week, against capacity" data={assure.commitChart} legend={[{ name: "Confirmed and reserved", tone: "s1" }, { name: "Under contract", tone: "good" }, { name: "Capacity", tone: "line" }]} />
        <details className="method">
          <summary>Show as a table</summary>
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
        </details>
        <Note>{assure.note}</Note>
      </section>

      <section className="card" aria-labelledby="offers-title">
        <h2 id="offers-title" className="card-title">
          Target customers for idle capacity
        </h2>
        <p className="card-sub">{offers.summary}</p>
        <Bars label="Capacity nobody is asking for, by week" data={offers.bars} />
        {offers.rows.length === 0 ? (
          <Note>{offers.empty}</Note>
        ) : (
          <ol className="offer-cards fill-offers">
            {offers.rows.map((o) => (
              <li key={o.customer} className="offer-card">
                <h4>{o.customer}</h4>
                <div className="chip-row">
                  <Verdict tone="go">{o.took}</Verdict>
                  <Verdict tone="wait">{o.pays}</Verdict>
                </div>
                <DraftBubble to={o.customer} channel="WhatsApp">
                  <textarea className="draft-edit" defaultValue={o.draft} rows={6} aria-label={`Draft offer to ${o.customer} (edit before sending)`} />
                </DraftBubble>
              </li>
            ))}
          </ol>
        )}
        {offers.cash ? (
          <p className="callout-big" data-testid="deposit-cash">
            {offers.cash}
          </p>
        ) : null}
        <Note>{offers.note}</Note>
      </section>
    </Shell>
  );
}
