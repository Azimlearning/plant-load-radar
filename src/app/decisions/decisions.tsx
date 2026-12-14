// The decisions page. A synchronous, hook-free server component: it lays out a finished DecisionsModel and a plain
// <form> that posts to a server action passed in by the page. It performs no arithmetic and formats no numbers.
// The form carries text fields only (week, mode, chosen request, reason, name, note): no figure is ever sent to the server.
// The Change fields appear only when Change is chosen (CSS :has(), so it works without JavaScript); the server still
// refuses a change with no reason (ADR D-26).

import { Intro } from "../intro";
import { NameInput } from "../name-input";
import Link from "next/link";
import { Suspense } from "react";
import type { Drafts } from "@/writer/drafter";
import type { DecisionsModel, PendingView } from "@/data/decisions";
import { CHANGE_REASONS, MAX_NAME, MAX_NOTE } from "@/ledger/decide";
import { MAX_DRAFT_CHARS } from "@/ledger/outbox";
import { Shell, type NavCounts } from "../shell";
import type { SyntheticScenario } from "@/data/schema";
import { DraftBubble, Verdict } from "../roles";
import type { Line } from "@/data/board";

type FormAction = (formData: FormData) => void | Promise<void>;

function DecideCard({ line, rank, moved }: { line: Line; rank: number; moved?: boolean }) {
  return (
    <li className={`decide-card ${moved ? "tone-wait" : "tone-ok"}`}>
      <span className="rank" data-rank={rank} aria-hidden="true" />
      <div className="decide-who">
        <strong>{line.who}</strong>
        <span className="tag">{line.side === "internal" ? "Internal" : "External"}</span>
      </div>
      <div className="decide-vol">
        {line.volume}
        {moved && line.to ? <span className="decide-to"> → {line.to}</span> : null}
      </div>
      <div className="decide-rm">
        <span className="rm">{line.value}</span>
        <span className="meaning">cost of delay</span>
      </div>
    </li>
  );
}

/** The model-reworded drafts, when the model writer is on: a promise, so the page shows at once with the template
 * drafts and the reworded ones stream in (a cold model call took seconds and made the page look unresponsive). */
export type RefinedDrafts = Promise<{ drafts: Record<string, Drafts>; note: string }>;

function DraftFields({ drafts, note }: { drafts: Drafts; note: string }) {
  return (
    <>
      <p className="option-none">{note}</p>
      <DraftBubble to="the plant manager" channel="Planning review brief">
        <textarea name="draft:brief" className="draft-edit" rows={7} maxLength={MAX_DRAFT_CHARS} defaultValue={drafts.brief} aria-label="Planning review brief for the plant manager" />
      </DraftBubble>
      {drafts.replies.map((r, i) => (
        <DraftBubble key={r.to} to={r.to} channel="Reply">
          <textarea name={`draft:reply:${i}`} className="draft-edit" rows={5} maxLength={MAX_DRAFT_CHARS} defaultValue={r.text} aria-label={`Reply to ${r.to}`} />
        </DraftBubble>
      ))}
    </>
  );
}

async function RefinedDrafts({ refined, week }: { refined: RefinedDrafts; week: string }) {
  const r = await refined;
  const drafts = r.drafts[week];
  return drafts ? <DraftFields drafts={drafts} note={r.note} /> : null;
}

function Pending({ p, action, huddleAction, draftNote, refined }: { p: PendingView; action: FormAction; huddleAction?: FormAction; draftNote: string; refined?: RefinedDrafts }) {
  const lead = p.served[0];
  const worth = (p.sister?.rows ?? []).filter((r) => r.tone === "go");
  const offers = p.offPeak?.rows ?? [];
  const drafts = 1 + p.drafts.replies.length + offers.length;
  return (
    <section className="decide" aria-labelledby={`pending-${p.week}`}>
      <header className="verdict-hero tone-short">
        <p className="verdict-week">
          <span className="chip-short">{p.headline}</span>
          <span>
            {p.freeText} · {p.wantedText}
          </span>
        </p>
        {lead ? (
          <>
            <h2 id={`pending-${p.week}`} className="verdict-title">
              Recommended: prioritise {p.served.map((l) => l.who).join(" and ")}
            </h2>
            <p className="verdict-figure">
              {lead.value} <span>cost of a one-week delay to {lead.who}</span>
            </p>
          </>
        ) : (
          <h2 id={`pending-${p.week}`} className="verdict-title">
            {p.headline}
          </h2>
        )}
        {p.flagged ? (
          <p className="flag" role="status">
            Referred to planning review by {p.flagged.by} on {p.flagged.when}. Still open.
          </p>
        ) : null}
      </header>

      <div className="lanes">
        <div className="lane tone-ok">
          <h3 className="lane-title">Allocate in {p.weekName}</h3>
          <ol className="decide-list">{p.served.map((l, i) => <DecideCard key={l.who + l.volume} line={l} rank={i + 1} />)}</ol>
        </div>
        <div className="lane tone-wait">
          <h3 className="lane-title">Reschedule to next available week</h3>
          <ol className="decide-list">{p.moved.map((l, i) => <DecideCard key={l.who + l.volume} line={l} rank={p.served.length + i + 1} moved />)}</ol>
        </div>
      </div>

      {worth.length > 0 || offers.length > 0 ? (
        <div className="options" aria-label="Mitigation options">
          <h3 className="lane-title">Mitigation options</h3>
          <ul className="option-list">
            {worth.map((r) => (
              <li key={r.who} className="option tone-ok">
                <strong>{r.who}</strong> <Verdict tone="go">{r.verdict}</Verdict> {r.option}: {r.optionCost} vs {r.waitCost} at stake
              </li>
            ))}
            {offers.map((r) => (
              <li key={r.who} className="option tone-wait">
                <strong>{r.who}</strong> → {r.movedTo}: offer a rescheduling discount of <strong>{r.offer}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : p.sister ? (
        <p className="option-none">Inter-plant transfer from {p.sister.plant} and third-party sourcing both cost more than the delay.</p>
      ) : null}

      <form className="form decide-bar" action={action}>
        <input type="hidden" name="week" value={p.week} />
        <fieldset className="decide-choice">
          <legend className="sr-only">Approve or change</legend>
          <div className="choices">
            <label className="choice">
              <input type="radio" name="mode" value="approve" defaultChecked />
              <span>
                <strong>Approve</strong>
                <span>Accept the recommended allocation</span>
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="mode" value="change" />
              <span>
                <strong>Change</strong>
                <span>Override with a documented reason</span>
              </span>
            </label>
          </div>
          <div className="change-only">
            {p.changeOptions.length > 0 ? (
              <div className="row">
                <label>
                  Prioritise this request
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
                </label>
                <label>
                  Note (if Other)
                  <input type="text" name="note" maxLength={MAX_NOTE} />
                </label>
              </div>
            ) : (
              <p className="option-none">No moved request fits this week, so there is nothing to change to.</p>
            )}
          </div>
        </fieldset>

        <details className="drafts">
          <summary data-count={drafts}>Outgoing communications</summary>
          {refined ? (
            <Suspense fallback={<DraftFields drafts={p.drafts} note={draftNote} />}>
              <RefinedDrafts refined={refined} week={p.week} />
            </Suspense>
          ) : (
            <DraftFields drafts={p.drafts} note={draftNote} />
          )}
          {offers.map((r) => (
            <DraftBubble key={r.who} to={r.who} channel="Offer">
              <textarea className="draft-edit" defaultValue={r.draft} rows={3} aria-label={`Draft offer to ${r.who} (edit before sending)`} />
            </DraftBubble>
          ))}
        </details>

        <div className="decide-actions">
          <label className="inline-field">
            Your name (required)
            <NameInput name="approvedBy" maxLength={MAX_NAME} />
          </label>
          <button type="submit" name="send" value="1">
            Approve and send
          </button>
          <button type="submit" name="send" value="0" className="secondary">
            Record decision only
          </button>
          {p.flagged || !huddleAction ? (
            <Link className="button secondary" href={`/huddle#week-${p.week}`}>
              {p.flagged ? "Open in planning review" : "Refer to planning review"}
            </Link>
          ) : (
            <button type="submit" formAction={huddleAction} className="secondary">
              Refer to planning review
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

export function Decisions({ model, action, huddleAction, resetAction, counts, refined }: { refined?: RefinedDrafts; model: DecisionsModel; action: FormAction; huddleAction?: FormAction; resetAction?: () => void | Promise<void>; counts?: NavCounts; scenario?: SyntheticScenario }) {
  return (
    <Shell counts={counts} current="/decisions" banner={model.banner} title={model.title} lede={<>
        <Intro text={model.intro} />
      </>}>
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
        model.pending.map((p) => <Pending key={p.week} p={p} action={action} huddleAction={huddleAction} draftNote={model.draftNote} refined={refined} />)
      )}
      {resetAction ? (
        <form className="form" action={resetAction}>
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
