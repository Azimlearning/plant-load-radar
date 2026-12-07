"use client";

// Per-browser conveniences: bring back the getting-started guide, and reset the sidebar and what-if scenario.

import { useState } from "react";
import { writeStore } from "../client-store";
import { GUIDE_KEY } from "../getting-started";

const KEYS = { guide: GUIDE_KEY, sidebar: "plr.sidebar", whatif: "plr.whatif" } as const;

export function BrowserSettings() {
  const [done, setDone] = useState<string | null>(null);
  const clear = (k: keyof typeof KEYS, msg: string) => {
    setDone(writeStore(KEYS[k], null) ? msg : "This browser blocks site storage, so there is nothing to reset.");
  };
  return (
    <section className="card" aria-labelledby="pref-title">
      <h2 id="pref-title" className="card-title">
        This browser
      </h2>
      <ul className="attention">
        <li>
          <div className="a-body">
            <span className="a-title">Getting-started guide</span>
            <span className="muted">Show the seven-step guide on the overview again.</span>
          </div>
          <button type="button" className="button secondary small" onClick={() => clear("guide", "The guide will show on the overview.")}>
            Show the guide again
          </button>
        </li>
        <li>
          <div className="a-body">
            <span className="a-title">Sidebar</span>
            <span className="muted">Return the sidebar to its full width.</span>
          </div>
          <button type="button" className="button secondary small" onClick={() => clear("sidebar", "The sidebar is back to full width.")}>
            Reset sidebar
          </button>
        </li>
        <li>
          <div className="a-body">
            <span className="a-title">Saved what-if scenario</span>
            <span className="muted">Discard the scenario kept in this browser. The demo dataset is not affected.</span>
          </div>
          <button type="button" className="button secondary small" onClick={() => clear("whatif", "Your saved scenario was discarded.")}>
            Discard scenario
          </button>
        </li>
      </ul>
      {done ? (
        <p className="callout" role="status">
          {done}
        </p>
      ) : null}
    </section>
  );
}
