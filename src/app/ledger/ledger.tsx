// The ledger page. A synchronous, hook-free component that lays out a finished LedgerModel. Read-only: there is no
// form, button or action here, so nothing on this page can change a row.

import { Intro } from "../intro";
import { Icon } from "../icons";
import type { Line } from "@/data/board";
import type { LedgerModel } from "@/data/decisions";
import { buildReceipt, receiptText } from "@/data/receipt";
import { Shell, type NavCounts } from "../shell";

/** The receipt preview's size on the page, in CSS pixels (the PNG itself is larger). */
const RECEIPT_PREVIEW_PX = 360;

function Row({ line }: { line: Line }) {
  return (
    <li className="line-item">
      <div className="line-main">
        <span className="line-who">{line.who}</span>
        <span className="tag">{line.side === "internal" ? "Internal" : "External"}</span>
      </div>
      <div className="line-sub">
        {line.volume}
        {line.to ? <> · moved to {line.to}</> : null}
      </div>
      <div className="line-value">
        <span className="rm">{line.value}</span> <span className="meaning">{line.valueMeaning}</span>
      </div>
    </li>
  );
}

export function Ledger({ model, resetAction, counts }: { model: LedgerModel; resetAction?: () => void | Promise<void>; counts?: NavCounts }) {
  return (
    <Shell counts={counts} current="/ledger" banner={model.banner} title={model.title} lede={<>
        <Intro text={model.intro} />
      </>}>

      {model.summary ? (
        <section aria-label="Totals" className="kpis">
          <div className="kpi">
            <div className="kpi-label">Decisions logged</div>
            <div className="kpi-value">{model.summary.count}</div>
          </div>
          <div className="kpi">
            <div className="kpi-label">Ringgit at stake, decided</div>
            <div className="kpi-value">{model.summary.atStake}</div>
            <div className="kpi-note">{model.summary.note}</div>
          </div>
        </section>
      ) : (
        <section className="empty" aria-label="No decisions yet">
          <span className="empty-mark" aria-hidden="true">
            <Icon name="history" size={18} />
          </span>
          <strong>No decision recorded in this browser</strong>
          <span>{model.emptyNote}</span>
        </section>
      )}

      {model.rows.map((r) => (
        <section key={r.id} className="card" aria-label={`Decision for ${r.weekName}`}>
          <h2 className="card-title">{r.weekName}</h2>
          <p className="muted">
            <span className={`badge ${r.recommended ? "badge-warning" : "badge-success"}`}>{r.mode}</span> · by {r.by} · {r.when} · <span className="badge badge-info">Your decision</span>
          </p>
          <div className="two-col">
            <div>
              <h3 className="col-title">Served · {r.servedValue} at stake</h3>
              <ul className="lines">{r.served.map((l) => <Row key={l.who + l.volume} line={l} />)}</ul>
            </div>
            <div>
              <h3 className="col-title">Pushed back · {r.deferredValue} at stake</h3>
              <ul className="lines">{r.deferred.map((l) => <Row key={l.who + l.volume} line={l} />)}</ul>
            </div>
          </div>
          {r.recommended ? (
            <p className="callout callout-warn">
              <strong>Override.</strong> The rule recommended serving {r.recommended}. Kept here beside the change for audit.
            </p>
          ) : null}
          {r.reason ? <p className="muted">Reason: {r.reason}</p> : null}
          {r.note ? <p className="muted">Note: {r.note}</p> : null}
          <details className="receipt">
            <summary>Receipt for the site&apos;s WhatsApp group</summary>
            <p className="muted">Copy the text or save the picture and paste it into the group yourself. Nothing is sent from here.</p>
            <div className="receipt-body">
              {/* eslint-disable-next-line @next/next/no-img-element -- a generated PNG from our own route */}
              <img src={`/receipt/${encodeURIComponent(r.id)}`} alt={`Decision receipt for ${r.weekName}`} width={RECEIPT_PREVIEW_PX} height={RECEIPT_PREVIEW_PX} loading="lazy" />
              <figure className="receipt-text">
                <figcaption>WhatsApp text (select and copy)</figcaption>
                <pre>{receiptText(buildReceipt(r, model.plant))}</pre>
              </figure>
            </div>
            <a href={`/receipt/${encodeURIComponent(r.id)}`} download={`receipt-${r.id}.png`}>
              Download the picture
            </a>
          </details>
        </section>
      ))}
      <section className="card" aria-labelledby="earlier-title">
        <h2 id="earlier-title" className="card-title">
          Earlier decisions <span className="badge badge-warning">Seeded demo history</span>
        </h2>
        <p className="muted">Invented decisions from the weeks before the planning date, so the audit trail has a past. Priced by the same calculator; not measured results.</p>
        <div className="table-wrap" tabIndex={0} role="group" aria-label="Scrollable table of earlier decisions">
          <table>
            <thead>
              <tr>
                <th scope="col">Decided</th>
                <th scope="col">Week</th>
                <th scope="col">Allocated first</th>
                <th scope="col" className="num">Cost of delay (allocated)</th>
                <th scope="col">Moved</th>
                <th scope="col" className="num">At stake (moved)</th>
                <th scope="col">Approved by</th>
              </tr>
            </thead>
            <tbody>
              {model.earlier.map((e) => (
                <tr key={e.id}>
                  <td className="mono">{e.when}</td>
                  <td>{e.weekName}</td>
                  <th scope="row">{e.served}</th>
                  <td className="num">{e.servedValue}</td>
                  <td>{e.pushed}</td>
                  <td className="num">{e.pushedValue}</td>
                  <td>{e.by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {resetAction ? (
        <form className="form" action={resetAction}>
          <p className="muted">This demo keeps your decisions in this browser only, so nobody else sees them. You can clear them and run it again.</p>
          <div className="actions">
            <button type="submit" className="secondary">
              Start the demo again
            </button>
          </div>
        </form>
      ) : null}
    </Shell>
  );
}
