// Decision receipt (ADR D-45): one logged decision, as text for a WhatsApp group and as the content of a PNG card.
// Every figure is already formatted by `buildLedger` from the calculator's numbers at decision time: nothing here
// computes or invents a figure, and the model is never involved. Nothing is sent: a person copies it.

import type { Line } from "./board";
import type { LedgerRowView } from "./decisions";

export interface Receipt {
  id: string;
  title: string;
  served: string[];
  waits: string[];
  servedValue: string;
  waitValue: string;
  approval: string;
  reason: string | null;
  footer: string;
}

const side = (l: Line) => (l.side === "internal" ? "group project" : "outside customer");

export function buildReceipt(row: LedgerRowView, plant: string): Receipt {
  return {
    id: row.id,
    title: `${plant} · ${row.weekName} decided`,
    served: row.served.map((l) => `${l.who} (${side(l)}), ${l.volume}`),
    waits: row.deferred.map((l) => `${l.who} (${side(l)}), ${l.volume}${l.to ? `, moved to ${l.to}` : ""}`),
    servedValue: row.servedValue,
    waitValue: row.deferredValue,
    approval: `${row.mode} · ${row.by} · ${row.when}`,
    reason: row.reason || null,
    footer: "Plant Load Radar · synthetic demo, figures illustrative",
  };
}

/** WhatsApp formatting: *bold*, one fact per line, short enough to read on a phone. */
export function receiptText(r: Receipt): string {
  return [
    `*${r.title}*`,
    "",
    `*Allocated first* (${r.servedValue} at stake if it waited):`,
    ...r.served.map((s) => `• ${s}`),
    "",
    `*Waits* (${r.waitValue} at stake):`,
    ...(r.waits.length ? r.waits.map((s) => `• ${s}`) : ["• nobody"]),
    "",
    `Approved: ${r.approval}`,
    ...(r.reason ? [`Reason: ${r.reason}`] : []),
    `_${r.footer}_`,
  ].join("\n");
}
