"use client";

// First-visit guide (ADR D-28): the seven-step workflow, each step a link. Dismissed per browser; "Show the guide
// again" in Settings brings it back. Storage can be blocked, so every access is wrapped and the guide shows by default.

import Link from "next/link";
import { useStored, writeStore } from "./client-store";

export const GUIDE_KEY = "plr.guide";

const STEPS = [
  { href: "/", label: "See capacity", text: "Free capacity against demand, by week." },
  { href: "/requests", label: "Review requests", text: "Who is asking for which week." },
  { href: "/board", label: "Inspect the ranking", text: "Requests ranked by ringgit at stake." },
  { href: "/board#method-title", label: "Check the economics", text: "Inputs, constraints and assumptions." },
  { href: "/decisions", label: "Approve or override", text: "A named person; a reason for any change." },
  { href: "/decisions", label: "Record the decision", text: "Nothing is sent or saved without you." },
  { href: "/ledger", label: "See the audit trail", text: "Every decision, who made it and why." },
] as const;

export function GettingStarted() {
  // Hidden on the server, so a dismissed guide never flashes; shown in the browser unless dismissed.
  const hidden = useStored(GUIDE_KEY, "dismissed") === "dismissed";
  if (hidden) return null;
  const dismiss = () => writeStore(GUIDE_KEY, "dismissed");
  return (
    <section className="card guide" aria-labelledby="guide-title">
      <div className="card-head">
        <div>
          <h2 id="guide-title" className="card-title">
            How to use Plant Load Radar
          </h2>
          <p className="card-sub">Seven steps from capacity to an auditable decision. The system recommends; people decide.</p>
        </div>
        <button type="button" className="button ghost small" onClick={dismiss}>
          Hide guide
        </button>
      </div>
      <ol className="steps-guide">
        {STEPS.map((s) => (
          <li key={s.label}>
            <Link href={s.href}>{s.label}</Link>
            <span className="muted">{s.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
