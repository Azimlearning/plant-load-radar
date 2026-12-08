"use client";

// Demo path or every page (ADR D-35). The sidebar shows the four-step story by default; "Show all pages" reveals the
// rest. A per-browser convenience in localStorage, applied before first paint by layout.tsx. Every page stays
// reachable by its address either way: this only hides sidebar links.

import { useEffect } from "react";
import { useHydrated, useStored, writeStore } from "./client-store";

const KEY = "plr.view";

export function ViewToggle() {
  const all = useStored(KEY) === "all";
  const ready = useHydrated();

  useEffect(() => {
    if (all) document.documentElement.dataset.view = "all";
    else delete document.documentElement.dataset.view;
  }, [all]);

  if (!ready) return null;
  return (
    <button type="button" className="view-button" aria-pressed={all} onClick={() => writeStore(KEY, all ? null : "all")}>
      {all ? "Show the demo path only" : "Show all pages"}
    </button>
  );
}
