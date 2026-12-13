"use client";

// The guided demo's step bar (ADR D-45). Shown only while a tour is on in this browser (started from /tour) and only on
// the tour's own pages. Words and links only; nothing is sent or stored on a server.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOUR, TOUR_KEY } from "@/data/tour";
import { useStored, writeStore } from "./client-store";

export function TourBar() {
  const on = useStored(TOUR_KEY) === "on";
  const path = usePathname();
  const i = TOUR.findIndex((s) => s.href === path);
  if (!on || i < 0) return null;
  const stop = TOUR[i]!;
  const next = TOUR[i + 1];
  return (
    <nav className="tour-bar" aria-label="Guided demo">
      <span className="tour-step">
        Step {i + 1} of {TOUR.length} · about {stop.seconds} s
      </span>
      <span className="tour-say">{stop.say}</span>
      <span className="tour-actions">
        {next ? (
          <Link className="button" href={next.href}>
            Next: {next.label}
          </Link>
        ) : (
          <Link className="button" href="/" onClick={() => writeStore(TOUR_KEY, null)}>
            Finish
          </Link>
        )}
        <button type="button" className="view-button" onClick={() => writeStore(TOUR_KEY, null)}>
          End tour
        </button>
      </span>
    </nav>
  );
}
