"use client";

// "Your numbers" (L20): a judge or a scheduler types their own inputs for the parties in a contested week, and the same
// calculator (src/core via src/data/scenario.ts) re-runs the rule in the browser. Nothing is recorded or sent; the
// decision below still runs on the dataset's numbers.

import { useMemo, useState } from "react";
import { dailyDelayRateRM } from "@/core/costs";
import { addDays, daysBetween } from "@/core/dates";
import { DAYS_PER_WEEK } from "@/core/weeks";
import { recommend } from "@/core/planner";
import { Figures, lineFormatter } from "@/data/board";
import { toPlannedWeekCapacities, toPricedRequests } from "@/data/scenario";
import type { SyntheticScenario } from "@/data/schema";
import { LineItem } from "../board";

const MAX_INPUT = 100_000_000; // a sanity bound on typed input, not a business figure
const CENTS = 100;

type Field = "penalty" | "slip" | "float" | "margin";
interface Party {
  partyId: string;
  name: string;
  side: "internal" | "external";
  defaults: Partial<Record<Field, string>>;
}

const LABEL: Record<Field, string> = {
  penalty: "Late penalty a day (RM)",
  slip: "Days of slip per week of waiting",
  float: "Float before handover is at risk (days)",
  margin: "Margin per m³ (RM)",
};

function partiesOf(s: SyntheticScenario, week: string): Party[] {
  const seen = new Set<string>();
  const out: Party[] = [];
  for (const r of s.requests.filter((x) => x.week === week)) {
    if (seen.has(r.partyId)) continue;
    seen.add(r.partyId);
    const p = s.projects.find((c) => c.projectId === r.partyId);
    if (p) {
      const float = Math.max(0, daysBetween(p.projectedHandover, addDays(p.handoverDeadline, p.bufferDays)));
      out.push({ partyId: r.partyId, name: p.name, side: "internal", defaults: { penalty: String(Math.round(dailyDelayRateRM(p))), slip: String(Math.round(p.scheduleSensitivity * DAYS_PER_WEEK * CENTS) / CENTS), float: String(float) } });
      continue;
    }
    const c = s.customers.find((x) => x.customerId === r.partyId);
    if (c) out.push({ partyId: r.partyId, name: c.name, side: "external", defaults: { margin: (c.pricePerM3RM - c.variableCostPerM3RM).toFixed(2) } });
  }
  return out;
}

const num = (v: string | undefined): number | null => (v !== undefined && /^\d+(\.\d+)?$/.test(v.trim()) && Number(v) <= MAX_INPUT ? Number(v) : null);

/** The scenario with this party's typed inputs in place of the dataset's. */
function withInputs(s: SyntheticScenario, parties: Party[], values: Record<string, Partial<Record<Field, string>>>): SyntheticScenario {
  return {
    ...s,
    projects: s.projects.map((c) => {
      const p = parties.find((x) => x.partyId === c.projectId);
      if (!p) return c;
      const v = values[p.partyId] ?? {};
      const penalty = num(v.penalty) ?? Number(p.defaults.penalty);
      const slip = Math.min(DAYS_PER_WEEK, num(v.slip) ?? Number(p.defaults.slip));
      const float = num(v.float) ?? Number(p.defaults.float);
      const threshold = addDays(c.handoverDeadline, c.bufferDays);
      // A card that prices exactly what was typed: the whole daily rate as one figure, float before the threshold.
      return { ...c, purchasePriceRM: 0, idleSiteCostPerDayRM: penalty, scheduleSensitivity: slip / DAYS_PER_WEEK, handoverDeadline: threshold, bufferDays: 0, projectedHandover: addDays(threshold, -float) };
    }),
    customers: s.customers.map((c) => {
      const p = parties.find((x) => x.partyId === c.customerId);
      const margin = p ? num(values[p.partyId]?.margin) : null;
      return margin === null ? c : { ...c, variableCostPerM3RM: c.pricePerM3RM - margin };
    }),
  };
}

export function YourNumbers({ scenario, week }: { scenario: SyntheticScenario; week: string }) {
  const parties = useMemo(() => partiesOf(scenario, week), [scenario, week]);
  const [values, setValues] = useState<Record<string, Partial<Record<Field, string>>>>({});
  const set = (partyId: string, f: Field, v: string) => setValues((x) => ({ ...x, [partyId]: { ...x[partyId], [f]: v } }));
  const valueOf = (p: Party, f: Field) => values[p.partyId]?.[f] ?? p.defaults[f] ?? "";
  const changed = parties.some((p) => (Object.keys(p.defaults) as Field[]).some((f) => valueOf(p, f) !== p.defaults[f]));
  const bad = parties.some((p) => (Object.keys(p.defaults) as Field[]).some((f) => num(valueOf(p, f)) === null));

  const result = useMemo(() => {
    if (!changed || bad) return null;
    const fig = new Figures(scenario.weekLabel);
    const mine = withInputs(scenario, parties, values);
    const rec = recommend(toPlannedWeekCapacities(mine), toPricedRequests(mine)).find((r) => r.week === week);
    const base = recommend(toPlannedWeekCapacities(scenario), toPricedRequests(scenario)).find((r) => r.week === week);
    if (!rec || !base) return null;
    const fmt = lineFormatter(mine, fig);
    const first = (r: typeof rec) => r.served.map((e) => e.requestId).join(",");
    return { served: fmt.servedLines(rec), moved: fmt.movedLines(rec), same: first(rec) === first(base) };
  }, [changed, bad, scenario, parties, values, week]);

  return (
    <details className="method your-numbers">
      <summary>Try your own numbers: change an input and see whether the call changes</summary>
      <p className="muted">The same calculator, run in this browser on your inputs. Nothing is recorded; the decision below still uses the dataset&apos;s numbers.</p>
      <div className="your-grid">
        {parties.map((p) => (
          <fieldset key={p.partyId}>
            <legend>
              {p.name} <span className="muted">({p.side === "internal" ? "internal project" : "outside customer"})</span>
            </legend>
            {(Object.keys(p.defaults) as Field[]).map((f) => {
              const id = `yn-${week}-${p.partyId}-${f}`;
              const v = valueOf(p, f);
              return (
                <label key={f} htmlFor={id}>
                  {LABEL[f]}
                  <input id={id} className="input" type="text" inputMode="decimal" value={v} aria-invalid={num(v) === null} onChange={(e) => set(p.partyId, f, e.target.value)} />
                  {num(v) === null ? <span className="field-error">Enter a number of zero or more.</span> : null}
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>
      <div className="actions">
        <button type="button" className="button secondary" onClick={() => setValues({})} disabled={!changed}>
          Back to the dataset&apos;s numbers
        </button>
      </div>
      <div aria-live="polite">
        {result ? (
          <div className="stack">
            <div className={`callout ${result.same ? "" : "callout-warn"}`}>{result.same ? "With your numbers the call does not change." : "With your numbers the call changes: check the input before approving."}</div>
            <div className="two-col">
              <div>
                <h4 className="col-title">With your numbers: serve this week</h4>
                <ul className="lines">{result.served.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={i + 1} />)}</ul>
              </div>
              <div>
                <h4 className="col-title">With your numbers: move</h4>
                <ul className="lines">{result.moved.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={result.served.length + i + 1} />)}</ul>
              </div>
            </div>
          </div>
        ) : (
          <p className="muted">{bad ? "Fix the highlighted input to see the result." : "Change any number above; the ranking is recomputed here."}</p>
        )}
      </div>
    </details>
  );
}
