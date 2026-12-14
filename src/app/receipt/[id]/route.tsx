// A logged decision as a PNG card for the site's WhatsApp group (ADR D-45). Built from the ledger row as the decision log
// shows it; only rows this browser (or the ledger file) holds are served. Nothing is sent from here.

import { ImageResponse } from "next/og";
import { buildLedger } from "@/data/decisions";
import { buildReceipt } from "@/data/receipt";
import { loadScenario } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";

const NOT_FOUND = 404;
const W = 1080;
const H = 1080;
const C = { bg: "#0b1220", card: "#121a2b", line: "#26324a", ink: "#e6ebf5", muted: "#93a0b8", red: "#e5484d", green: "#46a758" };

function Block({ label, value, items, color }: { label: string; value: string; items: string[]; color: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", background: C.card, border: `2px solid ${C.line}`, borderLeft: `8px solid ${color}`, borderRadius: 20, padding: "28px 32px", marginTop: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: C.muted }}>
        <span>{label}</span>
        <span style={{ color: C.ink }}>{value} at stake</span>
      </div>
      {items.map((t) => (
        <div key={t} style={{ display: "flex", fontSize: 34, color: C.ink, marginTop: 14 }}>
          {t}
        </div>
      ))}
    </div>
  );
}

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const scenario = await loadScenario();
  const row = buildLedger(scenario, await loadRows(scenario)).rows.find((r) => r.id === id);
  if (!row) return new Response("Not found", { status: NOT_FOUND });
  const r = buildReceipt(row, scenario.plant.name);
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: C.bg, padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 28, color: C.muted }}>Decision receipt</div>
        <div style={{ display: "flex", fontSize: 52, color: C.ink, marginTop: 8 }}>{r.title}</div>
        <Block label="Allocated first" value={r.servedValue} items={r.served} color={C.green} />
        <Block label="Waits" value={r.waitValue} items={r.waits.length ? r.waits : ["nobody"]} color={C.red} />
        <div style={{ display: "flex", fontSize: 28, color: C.muted, marginTop: 32 }}>Approved: {r.approval}</div>
        {r.reason ? <div style={{ display: "flex", fontSize: 28, color: C.muted, marginTop: 8 }}>Reason: {r.reason}</div> : null}
        <div style={{ display: "flex", flexGrow: 1 }} />
        <div style={{ display: "flex", fontSize: 24, color: C.muted }}>{r.footer}</div>
      </div>
    ),
    { width: W, height: H, headers: { "cache-control": "no-store" } },
  );
}
