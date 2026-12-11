// The decisions page. A synchronous, hook-free server component: it lays out a finished DecisionsModel and a plain
// <form> that posts to a server action passed in by the page. It performs no arithmetic and formats no numbers.
// The form carries text fields only (week, mode, chosen request, reason, name, note): no figure is ever sent to the server.
// The Change fields appear only when Change is chosen (CSS :has(), so it works without JavaScript); the server still
// refuses a change with no reason (ADR D-26).

import { Glossary } from "../glossary";
import { Intro } from "../intro";
import { NameInput } from "../name-input";
import Link from "next/link";
import { LineItem } from "../board";
import { FocusStrip } from "../load-strip";
import type { DecisionsModel, PendingView } from "@/data/decisions";
import { CHANGE_REASONS, MAX_NAME, MAX_NOTE } from "@/ledger/decide";
import { MAX_DRAFT_CHARS } from "@/ledger/outbox";
import { Shell, type NavCounts } from "../shell";
import type { SyntheticScenario } from "@/data/schema";
import { YourNumbers } from "./your-numbers";

type FormAction = (formData: FormData) => void | Promise<void>;

function Pending({ p, action, huddleAction, approverNote, scenario }: { p: PendingView; action: FormAction; huddleAction?: FormAction; approverNote: string; scenario?: SyntheticScenario }) {
  return (
    <section className="card" aria-labelledby={`pending-${p.week}`}>
      <p className="eyebrow">Decision needed</p>
      <h2 id={`pending-${p.week}`} className="card-title big">
        {p.headline}
      </h2>
      {p.flagged ? (
        <p className="flag" role="status">
          Sent to the huddle by {p.flagged.by} on {p.flagged.when}. The decision is still open: the huddle settles it, and a named person still records it here.
        </p>
      ) : null}
      <p className="muted">
        {p.freeText} · {p.wantedText}
      </p>
      <FocusStrip strip={p.strip} caption="The recommendation on free capacity after confirmed orders" />
      <h3 className="section-title">Review the recommendation</h3>
      <div className="two-col">
        <div>
          <h3 className="col-title">Recommended: serve this week</h3>
          <ul className="lines">{p.served.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={i + 1} />)}</ul>
        </div>
        <div>
          <h3 className="col-title">Recommended: move to the next free week</h3>
          <ul className="lines">{p.moved.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={p.served.length + i + 1} />)}</ul>
        </div>
      </div>

      <p className="rule-note">
        Ranked by the ringgit lost if each request waited one more week. <Link href="/board#method-title">How the ranking works</Link>
      </p>
      {p.inputs.length > 0 ? (
        <details className="method">
          <summary>Could an input be gamed? How far each one would have to move</summary>
          <div className="table-scroll wrap-cells" tabIndex={0} role="region" aria-label="How far each input would have to move to change the call">
            <table>
              <thead>
                <tr>
                  <th scope="col">Request</th>
                  <th scope="col">Ringgit at stake</th>
                  <th scope="col">To change the call</th>
                  <th scope="col">Who states it, who checks it (proposed)</th>
                </tr>
              </thead>
              <tbody>
                {p.inputs.map((i) => (
                  <tr key={i.who}>
                    <th scope="row">{i.who}</th>
                    <td>{i.value}</td>
                    <td>{i.flip}</td>
                    <td>{i.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">A small change that flips the call deserves a second look at the input behind it before approving.</p>
        </details>
      ) : null}
      {scenario ? <YourNumbers scenario={scenario} week={p.week} /> : null}
      {p.sister ? (
        <section className="sister" aria-labelledby={`sister-${p.week}`}>
          <h3 id={`sister-${p.week}`} className="section-title">
            Before moving anyone: make, move or buy
          </h3>
          <ul className="lines">
            {p.sister.rows.map((r) => (
              <li key={r.who} className={r.worthIt ? "sister-yes" : undefined}>
                <strong>{r.who}</strong> {r.text}
              </li>
            ))}
          </ul>
          <p className="muted">Advice only: the haul cost, the sister plant&apos;s spare and the buy-in premium are illustrative inputs, and no transfer price is charged between plants. Approve or change below as usual.</p>
        </section>
      ) : null}
      {p.walls && p.walls.rows.length > 0 ? (
        <section className="sister" aria-labelledby={`walls-${p.week}`}>
          <h3 id={`walls-${p.week}`} className="section-title">
            What these blocks unlock for the developer
          </h3>
          <ul className="lines">
            {p.walls.rows.map((r) => (
              <li key={r.who}>
                <strong>{r.who}</strong> {r.text}
              </li>
            ))}
          </ul>
          <p className="muted">{p.walls.note}</p>
        </section>
      ) : null}
      {p.offPeak && p.offPeak.rows.length > 0 ? (
        <section className="sister" aria-labelledby={`offpeak-${p.week}`}>
          <h3 id={`offpeak-${p.week}`} className="section-title">
            Offer the later week
          </h3>
          <ul className="lines">
            {p.offPeak.rows.map((r) => (
              <li key={r.who}>
                <strong>{r.who}</strong> {r.text}
                <label className="offpeak-draft">
                  Draft offer to {r.who} (edit before sending)
                  <textarea defaultValue={r.draft} rows={3} />
                </label>
              </li>
            ))}
          </ul>
          <p className="muted">{p.offPeak.note}</p>
        </section>
      ) : null}
      <form className="form" action={action}>
        <input type="hidden" name="week" value={p.week} />
        <fieldset>
          <legend className="section-title">Approve or override</legend>
          <div className="choices">
            <label className="choice">
              <input type="radio" name="mode" value="approve" defaultChecked />
              <span>
                <strong>Approve</strong>
                <span>Serve the requests the rule recommends</span>
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="mode" value="change" />
              <span>
                <strong>Change</strong>
                <span>Serve a different request first, with a reason</span>
              </span>
            </label>
          </div>
          <div className="change-only">
            {p.changeOptions.length > 0 ? (
              <div className="row">
                <label>
                  Serve this request first
                  <select name="chosenRequestId" defaultValue="">
                    <option value="">Choose a request</option>
                    {p.changeOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Reason for the change
                  <select name="reason" defaultValue="">
                    <option value="">Choose a reason</option>
                    {CHANGE_REASONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <span className="field-help">Finance reviews every change by its reason.</span>
                </label>
              </div>
            ) : null}
            {p.changeOptions.length > 0 ? (
              <p className="callout callout-warn">
                What an override records: the rule&apos;s original recommendation and its ringgit stay in the record, next to the request you chose, your reason and your name. The ledger is append-only, so nothing earlier is overwritten.
              </p>
            ) : (
              <p className="muted">No pushed-back request fits this week&apos;s free capacity, so there is nothing to change to.</p>
            )}
          </div>
        </fieldset>
        <div className="row">
          <label>
            Your name (required)
            <NameInput name="approvedBy" maxLength={MAX_NAME} />
          </label>
          <label>
            Note (needed when the reason is Other)
            <input type="text" name="note" maxLength={MAX_NOTE} />
          </label>
        </div>
        <p className="muted">{approverNote}</p>
        <div className="alt">
          <h3 className="section-title">Check the drafts, then record</h3>
          <label>
            Huddle brief for the plant manager
            <textarea name="draft:brief" className="draft-edit" rows={9} maxLength={MAX_DRAFT_CHARS} defaultValue={p.drafts.brief} />
          </label>
          {p.drafts.replies.map((r, i) => (
            <label key={r.to}>
              Reply to {r.to}
              <textarea name={`draft:reply:${i}`} className="draft-edit" rows={5} maxLength={MAX_DRAFT_CHARS} defaultValue={r.text} />
            </label>
          ))}
          <p className="muted">
            Approve and send puts these in the simulated outbox, under your name. Only the words can change; who they go to is fixed by the rule. If you choose Change, the decision is recorded and nothing is queued, because these drafts describe the recommendation.
          </p>
        </div>
        <div className="actions">
          <button type="submit" name="send" value="1">
            Approve and send
          </button>
          <button type="submit" name="send" value="0" className="secondary">
            Record decision only
          </button>
          {p.flagged || !huddleAction ? (
            <Link className="button secondary" href={`/huddle#week-${p.week}`}>
              {p.flagged ? "Open it in the huddle" : "Send to the huddle"}
            </Link>
          ) : (
            <button type="submit" formAction={huddleAction} className="secondary">
              Send to the huddle
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export function Decisions({ model, action, huddleAction, resetAction, counts, scenario }: { model: DecisionsModel; action: FormAction; huddleAction?: FormAction; resetAction?: () => void | Promise<void>; counts?: NavCounts; scenario?: SyntheticScenario }) {
  return (
    <Shell counts={counts} current="/decisions" banner={model.banner} title={model.title} lede={<>
        <Intro text={model.intro} />
      </>}>
      <Glossary terms={["free", "stake", "float", "closeCall"]} />
      {model.error ? (
        <p className="error" role="alert">
          {model.error}
        </p>
      ) : null}
      {model.pending.length === 0 ? (
        <section className="card">
          <p className="muted">{model.emptyNote}</p>
        </section>
      ) : (
        model.pending.map((p) => <Pending key={p.week} p={p} action={action} huddleAction={huddleAction} approverNote={model.approverNote} scenario={scenario} />)
      )}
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
      <footer className="footer">
        <p>{model.draftNote}</p>
      </footer>
    </Shell>
  );
}
