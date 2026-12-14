"use client";

// The requests table: search, filters, sorting and a details drawer. Every string it shows comes formatted from the
// server's RequestsModel; the raw numbers on a row are sort keys only.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RequestRow, RequestsModel } from "@/data/requests";
import { Icon } from "../icons";

type SortKey = "week" | "party" | "volume" | "cost" | "status";
const STATUS_TONE: Record<RequestRow["status"], string> = {
  "Decision needed": "badge-critical",
  Decided: "badge-success",
  Fits: "badge-success",
  "Covered by build-ahead": "badge-warning",
  "Confirmed order": "badge-neutral",
};
const STATUS_ORDER: RequestRow["status"][] = ["Decision needed", "Covered by build-ahead", "Fits", "Decided", "Confirmed order"];

export function RequestsTable({ model }: { model: RequestsModel }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"request" | "confirmed" | "all">("request");
  const [side, setSide] = useState("all");
  const [week, setWeek] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "week", dir: 1 });
  const [openId, setOpenId] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = model.rows.filter(
      (r) =>
        (kind === "all" || r.kind === kind) &&
        (side === "all" || r.side === side) &&
        (week === "all" || r.weekKey === week) &&
        (status === "all" || r.status === status) &&
        (needle === "" || `${r.party} ${r.id} ${r.week} ${r.status}`.toLowerCase().includes(needle)),
    );
    const val = (r: RequestRow): string | number =>
      sort.key === "week" ? `${r.weekKey}-${r.priority.padStart(3, "0")}` : sort.key === "party" ? r.party : sort.key === "volume" ? r.volumeM3 : sort.key === "cost" ? r.waitCostRM : STATUS_ORDER.indexOf(r.status);
    return [...out].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
    });
  }, [model.rows, q, kind, side, week, status, sort]);

  const open = model.rows.find((r) => r.id === openId) ?? null;
  const close = () => {
    setOpenId(null);
    lastFocus.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const show = (id: string, el: HTMLElement) => {
    lastFocus.current = el;
    setOpenId(id);
  };
  const reset = () => {
    setQ("");
    setKind("request");
    setSide("all");
    setWeek("all");
    setStatus("all");
  };

  const th = (k: SortKey, children: string, num?: boolean) => (
    <th key={k} scope="col" className={num ? "num" : undefined} aria-sort={sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      <button type="button" className="sort-button" onClick={() => setSort({ key: k, dir: sort.key === k ? (-sort.dir as 1 | -1) : 1 })}>
        {children}
        <span aria-hidden="true">{sort.key === k ? (sort.dir === 1 ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );

  return (
    <>
      <section className="card" aria-labelledby="req-table-title">
        <h2 id="req-table-title" className="sr-only">
          Requests
        </h2>
        <div className="toolbar" role="search">
          <label className="field">
            Search
            <span className="search">
              <Icon name="search" size={16} />
              <input className="input" type="search" placeholder="Party, ID or week" value={q} onChange={(e) => setQ(e.target.value)} />
            </span>
          </label>
          <label className="field">
            Show
            <select className="select" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              <option value="request">New requests ({model.counts.open})</option>
              <option value="confirmed">Confirmed orders ({model.counts.confirmed})</option>
              <option value="all">Everything</option>
            </select>
          </label>
          <label className="field">
            Side
            <select className="select" value={side} onChange={(e) => setSide(e.target.value)}>
              <option value="all">Both sides</option>
              <option>Internal project</option>
              <option>Outside customer</option>
            </select>
          </label>
          <label className="field">
            Week
            <select className="select" value={week} onChange={(e) => setWeek(e.target.value)}>
              <option value="all">All weeks</option>
              {model.weeks.map((w) => (
                <option key={w.key} value={w.key}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Status
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">Any status</option>
              {STATUS_ORDER.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button type="button" className="button ghost" onClick={reset}>
            Clear filters
          </button>
        </div>
        <p className="muted" role="status" aria-live="polite">
          Showing {rows.length} of {model.rows.length} rows
        </p>
        {rows.length === 0 ? (
          <div className="empty">
            <strong>No rows match these filters</strong>
            <button type="button" className="button secondary small" onClick={reset}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="table-wrap" tabIndex={0} role="group" aria-label="Scrollable requests table">
            <table>
              <thead>
                <tr>
                  {th("week", "Week")}
                  <th scope="col">Priority</th>
                  {th("party", "Requesting party")}
                  <th scope="col">Side</th>
                  {th("volume", "Volume", true)}
                  {th("cost", "Cost of one-week delay", true)}
                  {th("status", "Status")}
                  <th scope="col">Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={r.id === openId ? "row-selected" : undefined}>
                    <td>
                      {r.week}
                      <span className="cell-sub muted">from {r.weekStarts}</span>
                    </td>
                    <td>{r.priority ? <span className={`rank ${r.priority === "1" ? "rank-lead" : ""}`}>{r.priority}</span> : <span className="muted">—</span>}</td>
                    <th scope="row">
                      <button type="button" className="row-button" onClick={(e) => show(r.id, e.currentTarget)}>
                        {r.party}
                      </button>
                      <span className="cell-sub muted">{r.id}</span>
                    </th>
                    <td>{r.side}</td>
                    <td className="num">{r.volume}</td>
                    <td className="num">{r.waitCost}</td>
                    <td>
                      <span className={`badge ${STATUS_TONE[r.status]}`}>{r.status}</span>
                    </td>
                    <td>{r.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {open ? (
        <>
          <button type="button" className="drawer-backdrop" aria-label="Close details" tabIndex={-1} onClick={close} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
            <div className="drawer-head">
              <div>
                <p className="muted">{open.kind === "request" ? "New request" : "Confirmed order"}</p>
                <h2 id="drawer-title" className="card-title big">
                  {open.party}
                </h2>
                <span className={`badge ${STATUS_TONE[open.status]}`}>{open.status}</span>
              </div>
              <button ref={closeRef} type="button" className="icon-button" onClick={close}>
                <Icon name="close" size={18} />
                <span className="sr-only">Close details</span>
              </button>
            </div>
            <div className="drawer-body">
              <dl className="kv">
                <dt>Reference</dt>
                <dd>{open.id}</dd>
                <dt>Side</dt>
                <dd>{open.side}</dd>
                <dt>Week required</dt>
                <dd>
                  {open.week} (from {open.weekStarts})
                </dd>
                <dt>Volume</dt>
                <dd>{open.volume}</dd>
                <dt>Confirmed on</dt>
                <dd>{open.confirmedOn}</dd>
                <dt>Order value (revenue)</dt>
                <dd>{open.orderValue}</dd>
                <dt>Cost of a 1-week wait</dt>
                <dd>{open.waitCost}</dd>
                {open.priority ? (
                  <>
                    <dt>Priority in its week</dt>
                    <dd>{open.priority}</dd>
                  </>
                ) : null}
              </dl>
              <div className="callout">
                <strong>Why this value:</strong> {open.waitMeaning}
              </div>
              <div className={`callout ${open.status === "Decision needed" ? "callout-red" : ""}`}>
                <strong>Recommendation:</strong> {open.recommendation}.{" "}
                {open.status === "Decision needed" ? "A named person must approve or override this before anything is recorded." : null}
              </div>
              <div className="actions">
                <Link className="button" href={open.href}>
                  {open.status === "Decision needed" ? "Allocation approval" : open.status === "Decided" ? "See the decision" : "Open allocation"}
                </Link>
                <button type="button" className="button secondary" onClick={close}>
                  Close
                </button>
              </div>
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}
