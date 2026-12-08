"use client";

// Light or dark (ADR D-32). The choice is a per-browser convenience in localStorage; layout.tsx applies it before first
// paint, and this button keeps <html data-theme> in step when it changes. Dark is the default.

import { useEffect } from "react";
import { useHydrated, useStored, writeStore } from "./client-store";
import { Icon } from "./icons";

const KEY = "plr.theme";

export function ThemeToggle() {
  const light = useStored(KEY) === "light";
  const ready = useHydrated();

  useEffect(() => {
    if (light) document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
  }, [light]);

  if (!ready) return null;
  return (
    <button type="button" className="icon-button theme-button" aria-pressed={light} onClick={() => writeStore(KEY, light ? null : "light")} title={light ? "Switch to dark mode" : "Switch to light mode"}>
      <Icon name={light ? "moon" : "sun"} size={18} />
      <span className="sr-only">Light mode</span>
    </button>
  );
}
