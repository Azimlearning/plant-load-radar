import Link from "next/link";
import { connection } from "next/server";
import { buildRequests } from "@/data/requests";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";
import { Shell } from "../shell";
import { RequestsTable } from "./requests-table";

export const metadata = { title: "Requests" };

// Rendered per request: a request's status changes once this visitor decides its week.
export default async function RequestsPage() {
  await connection();
  const scenario = await loadScenario();
  const model = buildRequests(scenario, await loadRows(scenario));
  return (
    <Shell
      counts={await loadNavCounts()}
      current="/requests"
      banner={model.banner}
      title={model.title}
      lede={<p>{model.intro}</p>}
      actions={
        <>
          <Link className="button secondary" href="/inbox/try">
            Read a new message
          </Link>
          <Link className="button" href="/board">
            Review allocation
          </Link>
        </>
      }
    >
      <section aria-label="Request counts" className="kpis">
        <div className="kpi">
          <div className="kpi-label">New requests</div>
          <div className="kpi-value">{model.counts.open}</div>
          <div className="kpi-note">waiting for capacity in the horizon</div>
        </div>
        <div className={`kpi ${model.counts.contested !== "0" ? "kpi-alert" : ""}`}>
          <div className="kpi-label">In a short week</div>
          <div className="kpi-value">{model.counts.contested}</div>
          <div className="kpi-note">need a ranked decision by a person</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Confirmed orders</div>
          <div className="kpi-value">{model.counts.confirmed}</div>
          <div className="kpi-note">committed volume, never bumped</div>
        </div>
      </section>
      <RequestsTable model={model} />
      <p className="footer">
        New requests come from the orders inbox once a person confirms them. The cost of a one-week wait is the calculator&apos;s estimate on illustrative inputs: late-handover exposure for a project, contribution margin for an outside order.
      </p>
    </Shell>
  );
}
