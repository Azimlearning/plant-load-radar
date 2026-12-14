// The five visual roles (UI makeover, refdocs/plans/ui-makeover-proposal.md): info, control, action needed, draft to
// send, note. Layout only: every string and figure arrives ready-made from the view-models.

import type { ReactNode } from "react";
import { Icon } from "./icons";

/** A note: one grey line with an info mark; anything longer opens on click, so assumptions never become a wall. */
// Supplementary notes were removed system-wide (L30, refdocs/plans/ui-ux-audit.md S3): the one global banner labels the
// figures; a page shows only what the person needs to act. Kept as a no-op so call sites stay simple.
export function Note(props: { children?: ReactNode; more?: ReactNode }) {
  void props;
  return null;
}

/** Text a person will send: a message bubble with who it goes to, so it never reads as analysis. */
export function DraftBubble({ to, channel, children, actions }: { to: string; channel?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="draft-bubble">
      <div className="draft-bubble-head">
        <span className="draft-to">Draft to {to}</span>
        {channel ? <span className="tag">{channel}</span> : null}
        <span className="draft-unsent">not sent</span>
      </div>
      {children}
      {actions ? <div className="actions">{actions}</div> : null}
    </div>
  );
}

export type VerdictTone = "go" | "wait" | "move";
/** A status chip: a pill, never clickable. */
export function Verdict({ tone, children }: { tone: VerdictTone; children: ReactNode }) {
  return <span className={`verdict verdict-${tone}`}>{children}</span>;
}

/** A numbered step in a longer flow, in its own bordered panel. `action` marks the step that needs a person. */
export function Step({ n, title, action, id, children }: { n: number; title: string; action?: boolean; id?: string; children: ReactNode }) {
  return (
    <section className={`step-panel${action ? " step-action" : ""}`} aria-labelledby={id}>
      <h3 id={id} className="step-title">
        <span className="step-n" data-n={n} aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

/** The part of a page you fill in or change, marked so it is never mistaken for a read-only figure. */
export function ControlPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="control-panel">
      <p className="control-title">
        <span className="control-badge">Your input</span> {title}
      </p>
      {children}
    </div>
  );
}

/** A primary action with the reason it is blocked directly under it. */
export function BlockedAction({ label, why }: { label: string; why: string }) {
  return (
    <div className="add-row">
      <button type="button" className="button" disabled aria-describedby={undefined}>
        {label}
      </button>
      <p className="warn-line" role="note">
        <Icon name="alert" size={14} /> Can&apos;t add yet: {why}
      </p>
    </div>
  );
}
