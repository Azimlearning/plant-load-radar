// The orders inbox. A synchronous, hook-free component: it receives a finished InboxModel and only lays it out.
// It performs no arithmetic and formats no numbers; the quoted message words and every figure are strings from
// src/data/inbox.ts, which records them (see inbox.test.tsx).

import { bookRequest } from "../book-actions";
import { Segments } from "../charts";
import { Intro } from "../intro";
import { NameInput } from "../name-input";
import { MAX_NAME } from "@/ledger/decide";
import { Shell, type NavCounts } from "../shell";
import type { Chip, InboxModel, LineView, MessageView } from "@/data/inbox";

function ChipItem({ chip }: { chip: Chip }) {
  const ok = chip.state === "confirmed";
  return (
    <li className={`chip ${ok ? "chip-ok" : "chip-warn"}`}>
      <div className="chip-field">{chip.field}</div>
      <div className="chip-value">{chip.value}</div>
      <div className="chip-state">
        <span className="icon" aria-hidden="true">
          {chip.icon}
        </span>
        {chip.stateLabel}
        {chip.reason ? <> · {chip.reason}</> : null}
      </div>
    </li>
  );
}

function Order({ line, parties }: { line: LineView; parties: InboxModel["parties"] }) {
  return (
    <div className="order">
      <ul className="chips" aria-label="What was read from the message">
        {line.chips.map((c) => (
          <ChipItem key={c.field} chip={c} />
        ))}
      </ul>
      <p className="tierline">
        <span className="tag">{line.tier}</span>
        <span>{line.tierReason}</span>
        <span className="muted">· Matched to: {line.party}</span>
        {line.relation ? <span className="muted">· {line.relation}</span> : null}
      </p>
      {line.needsPerson ? (
        <div>
          <p className="check">Needs a person to check</p>
          <ul className="reasons">
            {line.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {line.fix && parties.length > 0 ? (
            <details className="fix">
              <summary>Complete and add to the board</summary>
              <form className="form" action={bookRequest}>
                <input type="hidden" name="from" value="/inbox" />
                <div className="row">
                  <label>
                    Customer or project
                    <select name="party" required defaultValue={line.fix.party}>
                      <option value="">Choose</option>
                      {parties.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Needed by
                    <input type="date" name="date" required defaultValue={line.fix.date} />
                  </label>
                  <label>
                    Volume, m³
                    <input type="number" name="volume" min={1} step={1} required inputMode="numeric" defaultValue={line.fix.volume} />
                  </label>
                  <label>
                    PO or call-off reference
                    <input type="text" name="reference" required maxLength={40} defaultValue={line.fix.reference} />
                  </label>
                  <label>
                    Your name
                    <NameInput name="name" maxLength={MAX_NAME} />
                  </label>
                </div>
                <div className="actions">
                  <button type="submit">Add to the board</button>
                </div>
              </form>
            </details>
          ) : null}
        </div>
      ) : (
        <p className="muted">Nothing to check: every field is confirmed and a reference is given.</p>
      )}
    </div>
  );
}

export function Message({ m, parties = [] }: { m: MessageView; parties?: InboxModel["parties"] }) {
  return (
    <article className="card msg" aria-label={`Message from ${m.sender}`}>
      <div className="msg-head">
        <span className="tag">{m.channel}</span>
        <span>{m.sender}</span>
        <span>· {m.received}</span>
      </div>
      <blockquote className="msg-text">
        {m.segments.map((s, i) => (s.field ? <mark key={i} title={`Read as: ${s.field}`}>{s.text}</mark> : <span key={i}>{s.text}</span>))}
      </blockquote>
      {m.flags.map((f) => (
        <p key={f} className="flag" role="note">
          {f}
        </p>
      ))}
      {m.ignored ? <p className="muted">No order in this message, so nothing is added to the board.</p> : null}
      {m.lines.map((l, i) => (
        <Order key={i} line={l} parties={parties} />
      ))}
    </article>
  );
}

export function Inbox({ model, counts }: { model: InboxModel; counts?: NavCounts }) {
  return (
    <Shell counts={counts} current="/inbox" banner={model.banner} title={model.title} lede={<>
        <Intro text={model.summary} more={<p>{model.readerNote}</p>} />
      </>}>
      <Segments label="Order lines by state" parts={model.lineSplit} />
      {model.bookError ? (
        <p className="error" role="alert">
          {model.bookError}
        </p>
      ) : null}
      {model.messages.map((m) => (
        <Message key={m.key} m={m} parties={model.parties} />
      ))}
    </Shell>
  );
}
