"use client";

// Tabs inside a card (ADR D-26). Every panel is rendered on the server and only hidden, so the page's figures stay in the
// markup the honesty tests read, and the content works with JavaScript off (all panels hidden but the first). Arrow keys
// move between tabs, as the WAI-ARIA tabs pattern expects.

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export function Tabs({ labels, panels, label }: { labels: readonly string[]; panels: readonly ReactNode[]; label: string }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + labels.length) % labels.length;
    setActive(next);
    refs.current[next]?.focus();
  };
  return (
    <>
      <div className="tablist" role="tablist" aria-label={label}>
        {labels.map((l, i) => (
          <button
            key={l}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => move(e, i)}
          >
            {l}
          </button>
        ))}
      </div>
      {panels.map((p, i) => (
        <div key={labels[i]} className="tabpanel" role="tabpanel" id={`${base}-panel-${i}`} aria-labelledby={`${base}-tab-${i}`} hidden={i !== active}>
          {p}
        </div>
      ))}
    </>
  );
}
