"use client";

// The utilisation slider. Every figure it shows was formatted on the server (src/data/fill.ts); it only picks a row.

import { useState } from "react";
import type { FillModel } from "@/data/fill";

export function LineSlider({ line }: { line: FillModel["line"] }) {
  const [i, setI] = useState(line.startIndex);
  const step = line.steps[i]!;
  return (
    <div className="fill-slider">
      <label>
        Utilisation of the new line: <strong>{step.label}</strong>
        <input type="range" min={0} max={line.steps.length - 1} step={1} value={i} onChange={(e) => setI(Number(e.target.value))} aria-valuetext={step.label} />
      </label>
      <dl className="fill-out" aria-live="polite">
        <div>
          <dt>Blocks made a year</dt>
          <dd>{step.volume}</dd>
        </div>
        <div>
          <dt>Contribution a year</dt>
          <dd>{step.contribution}</dd>
        </div>
        <div>
          <dt>Simple payback</dt>
          <dd>{step.payback}</dd>
        </div>
        <div>
          <dt>Shortfall vs. the {line.planPct} plan, a year</dt>
          <dd>{step.shortfall}</dd>
        </div>
      </dl>
    </div>
  );
}
