"use client";

// What-if scenarios (ADR D-28): change one week's capacity and the requests competing for it, then run the same
// deterministic rule the allocation page uses (src/core via src/data/scenario.ts) in the browser. The scenario is a
// copy: the seeded dataset, the decision log and the history are never touched. A working scenario is kept in this
// browser's storage as a convenience; "Reset to the demo dataset" discards it.

import { useEffect, useMemo, useState } from "react";
import { useStored, writeStore } from "../client-store";
import { recommend } from "@/core/planner";
import { Figures, lineFormatter, type Line } from "@/data/board";
import { toPlannedWeekCapacities, toPricedRequests, toWeekCapacities } from "@/data/scenario";
import type { SyntheticScenario } from "@/data/schema";
import { LineItem } from "../board";

const KEY = "plr.whatif";
const MAX_M3 = 100_000; // a sanity bound on typed input, not a business figure
const MAX_NAME = 60;
const TOAST_MS = 3500; // how long a confirmation stays on screen; UI timing, not data

interface Row {
  key: string;
  partyId: string;
  volume: string;
  confirmedOn: string;
}
interface Draft {
  name: string;
  week: string;
  capacity: string;
  rows: Row[];
}
interface Result {
  name: string;
  week: string;
  headline: string;
  summary: string;
  served: Line[];
  moved: Line[];
  baseline: string;
  comparison: string;
}

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

function defaultDraft(s: SyntheticScenario, week: string): Draft {
  const cap = s.capacity.find((c) => c.week === week)!;
  return {
    name: "My what-if",
    week,
    capacity: String(cap.capacityM3),
    rows: s.requests.filter((r) => r.week === week).map((r, i) => ({ key: `r${i}`, partyId: r.partyId, volume: String(r.volumeM3), confirmedOn: r.confirmedOn })),
  };
}

export function WhatIf({ scenario, defaultWeek }: { scenario: SyntheticScenario; defaultWeek: string }) {
  const [draft, setDraft] = useState<Draft>(() => defaultDraft(scenario, defaultWeek));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const parties = useMemo(
    () => [
      ...scenario.projects.map((p) => ({ id: p.projectId, name: p.name, side: "internal" as const })),
      ...scenario.customers.map((c) => ({ id: c.customerId, name: c.name, side: "external" as const })),
    ],
    [scenario],
  );
  const committed = useMemo(() => new Map(toWeekCapacities(scenario).map((w) => [w.week, w.committedM3] as const)), [scenario]);
  const fig = useMemo(() => new Figures(scenario.weekLabel), [scenario.weekLabel]);
  const saved = useStored(KEY);
  const loadSaved = () => {
    try {
      const d = JSON.parse(saved ?? "") as Draft;
      if (d && scenario.capacity.some((c) => c.week === d.week) && Array.isArray(d.rows)) {
        setDraft(d);
        setErrors({});
        setResult(null);
        setToast(`Loaded "${d.name}".`);
        return;
      }
    } catch {
      /* fall through */
    }
    setToast("The saved scenario could not be read.");
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setRow = (key: string, patch: Partial<Row>) => setDraft((d) => ({ ...d, rows: d.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) }));
  const addRow = () => setDraft((d) => ({ ...d, rows: [...d.rows, { key: `n${Date.now()}`, partyId: parties[0]!.id, volume: "", confirmedOn: scenario.asOf ?? "" }] }));
  const removeRow = (key: string) => setDraft((d) => ({ ...d, rows: d.rows.filter((r) => r.key !== key) }));

  function validate(d: Draft): Record<string, string> {
    const e: Record<string, string> = {};
    if (!d.name.trim()) e.name = "Give the scenario a name.";
    else if (d.name.length > MAX_NAME) e.name = `Keep the name under ${MAX_NAME} characters.`;
    const cap = Number(d.capacity);
    const floor = committed.get(d.week) ?? 0;
    if (!/^\d+$/.test(d.capacity.trim())) e.capacity = "Enter capacity as a whole number of cubic metres.";
    else if (cap < floor) e.capacity = `Capacity cannot be below the ${fig.n(floor)} m³ already committed to confirmed orders that week.`;
    else if (cap > MAX_M3) e.capacity = "That is far above any plant's weekly capacity.";
    if (d.rows.length === 0) e.rows = "Add at least one request.";
    for (const r of d.rows) {
      if (!/^\d+$/.test(r.volume.trim()) || Number(r.volume) <= 0) e[`v-${r.key}`] = "Volume must be a whole number above zero.";
      else if (Number(r.volume) > MAX_M3) e[`v-${r.key}`] = "Volume is unrealistically large.";
      if (!isDate(r.confirmedOn)) e[`d-${r.key}`] = "Use a date (YYYY-MM-DD).";
    }
    return e;
  }

  function run() {
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length > 0) {
      setResult(null);
      setToast("Check the highlighted fields.");
      return;
    }
    const whatIf: SyntheticScenario = {
      ...scenario,
      capacity: scenario.capacity.map((c) => (c.week === draft.week ? { ...c, capacityM3: Number(draft.capacity) } : c)),
      requests: [
        ...scenario.requests.filter((r) => r.week !== draft.week),
        ...draft.rows.map((r, i) => ({ id: `whatif-${i + 1}`, week: draft.week, side: parties.find((p) => p.id === r.partyId)!.side, partyId: r.partyId, volumeM3: Number(r.volume), confirmedOn: r.confirmedOn })),
      ],
    };
    const f = new Figures(scenario.weekLabel);
    const rec = recommend(toPlannedWeekCapacities(whatIf), toPricedRequests(whatIf)).find((x) => x.week === draft.week);
    const base = recommend(toPlannedWeekCapacities(scenario), toPricedRequests(scenario)).find((x) => x.week === draft.week);
    const fmt = lineFormatter(whatIf, f);
    const baseFmt = lineFormatter(scenario, f);
    const firstWho = rec ? fmt.servedLines(rec)[0]?.who : undefined;
    const baseWho = base ? baseFmt.servedLines(base)[0]?.who : undefined;
    setResult({
      name: draft.name.trim(),
      week: f.week(draft.week),
      headline: rec ? `${f.week(draft.week)} would be ${f.m3(rec.shortM3)} short` : `${f.week(draft.week)} would have room for every request`,
      summary: rec ? `${f.m3(rec.freeM3)} available after confirmed orders · ${f.m3(rec.demandM3)} requested` : "No ranking is needed: the rule serves every request in its week.",
      served: rec ? fmt.servedLines(rec) : [],
      moved: rec ? fmt.movedLines(rec) : [],
      baseline: base ? `In the demo dataset, ${baseWho} is ranked first for this week.` : "In the demo dataset, this week is not short.",
      comparison: !rec
        ? base
          ? "This scenario removes the shortage, so no request has to wait."
          : "This week stays within capacity in both."
        : firstWho !== baseWho
          ? "This scenario changes who goes first."
          : "This scenario does not change who goes first.",
    });
    const kept = writeStore(KEY, JSON.stringify(draft));
    setToast(kept ? "Scenario run and saved in this browser. The demo dataset is unchanged." : "Scenario run (not saved: this browser blocks storage). The demo dataset is unchanged.");
  }

  function reset() {
    writeStore(KEY, null);
    setDraft(defaultDraft(scenario, defaultWeek));
    setErrors({});
    setResult(null);
    setToast("Reset to the demo dataset.");
  }

  const err = (k: string) => (errors[k] ? <span className="field-error" id={`err-${k}`}>{errors[k]}</span> : null);

  return (
    <section className="card" aria-labelledby="whatif-title">
      <div className="card-head">
        <div>
          <p className="badge badge-info">What-if scenario · separate from the demo dataset</p>
          <h2 id="whatif-title" className="card-title big" style={{ marginTop: "0.5rem" }}>
            Test your own numbers
          </h2>
          <p className="card-sub">Change one week&apos;s capacity and its competing requests, then run the same rule. Nothing here is recorded in the decision log or the history.</p>
        </div>
        <div className="actions">
          {saved ? (
            <button type="button" className="button secondary" onClick={loadSaved}>
              Load saved scenario
            </button>
          ) : null}
          <button type="button" className="button secondary" onClick={reset}>
            Reset to the demo dataset
          </button>
        </div>
      </div>

      <form
        className="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <div className="row">
          <label>
            Scenario name
            <input type="text" value={draft.name} maxLength={MAX_NAME + 20} aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} onChange={(e) => set({ name: e.target.value })} />
            {err("name")}
          </label>
          <label>
            Week
            <select
              value={draft.week}
              onChange={(e) => {
                const d = defaultDraft(scenario, e.target.value);
                setDraft({ ...d, name: draft.name });
                setResult(null);
              }}
            >
              {scenario.capacity.map((c) => (
                <option key={c.week} value={c.week}>
                  {fig.week(c.week)}, {c.week.slice(0, 4)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Plant capacity that week (m³)
            <input type="text" inputMode="numeric" value={draft.capacity} aria-invalid={!!errors.capacity} aria-describedby="cap-help" onChange={(e) => set({ capacity: e.target.value })} />
            <span className="field-help" id="cap-help">
              {fig.m3(committed.get(draft.week) ?? 0)} is already committed to confirmed orders.
            </span>
            {err("capacity")}
          </label>
        </div>

        <fieldset>
          <legend>Requests competing for this week</legend>
          {err("rows")}
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Requesting party</th>
                  <th scope="col">Volume (m³)</th>
                  <th scope="col">Confirmed on</th>
                  <th scope="col">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {draft.rows.map((r, i) => (
                  <tr key={r.key}>
                    <td>
                      <select className="select" aria-label={`Party, request ${i + 1}`} value={r.partyId} onChange={(e) => setRow(r.key, { partyId: e.target.value })}>
                        {parties.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.side === "internal" ? "internal" : "outside"})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input className="input" type="text" inputMode="numeric" aria-label={`Volume, request ${i + 1}`} aria-invalid={!!errors[`v-${r.key}`]} value={r.volume} onChange={(e) => setRow(r.key, { volume: e.target.value })} />
                      {err(`v-${r.key}`)}
                    </td>
                    <td>
                      <input className="input" type="date" aria-label={`Confirmed on, request ${i + 1}`} aria-invalid={!!errors[`d-${r.key}`]} value={r.confirmedOn} onChange={(e) => setRow(r.key, { confirmedOn: e.target.value })} />
                      {err(`d-${r.key}`)}
                    </td>
                    <td>
                      <button type="button" className="button ghost small" onClick={() => removeRow(r.key)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="actions">
            <button type="button" className="secondary" onClick={addRow}>
              Add a request
            </button>
            <button type="submit">Run scenario</button>
          </div>
        </fieldset>
      </form>

      {result ? (
        <div className="stack" aria-live="polite">
          <div className="card-head">
            <div>
              <p className="eyebrow">{result.name}</p>
              <h3 className="card-title">{result.headline}</h3>
              <p className="card-sub">{result.summary}</p>
            </div>
          </div>
          {result.served.length > 0 ? (
            <div className="two-col">
              <div>
                <h4 className="col-title">Would be allocated first</h4>
                <ul className="lines">{result.served.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={i + 1} />)}</ul>
              </div>
              <div>
                <h4 className="col-title">Would move to a later week</h4>
                <ul className="lines">{result.moved.map((l, i) => <LineItem key={l.who + l.volume} line={l} rank={result.served.length + i + 1} />)}</ul>
              </div>
            </div>
          ) : null}
          <div className={`callout ${result.comparison.includes("changes who") ? "callout-warn" : ""}`}>
            {result.baseline} {result.comparison} A simulation, not a decision or a realised saving.
          </div>
        </div>
      ) : (
        <div className="empty">
          <strong>No scenario run yet</strong>Edit the inputs above and choose Run scenario.
        </div>
      )}
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </section>
  );
}
