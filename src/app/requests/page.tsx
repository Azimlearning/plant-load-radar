import Link from "next/link";
import { Segments } from "../charts";
import { Intro } from "../intro";
import { connection } from "next/server";
import { buildRequests } from "@/data/requests";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";
import { Shell } from "../shell";
import { RequestsTable } from "./requests-table";

export const metadata = { title: "Requests" };

// Rendered per request: a request's status changes once this visitor decides its week.
export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  await connection();
  const added = (await searchParams).added;
  const scenario = await loadScenario();
  const justAdded = typeof added === "string" && scenario.requests.some((r) => r.id === added);
  const model = buildRequests(scenario, await loadRows(scenario));
  return (
    <Shell
      counts={await loadNavCounts()}
      current="/requests"
      banner={model.banner}
      title={model.title}
      lede={<Intro text={model.intro} />}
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
      {justAdded ? (
        <p className="flag" role="status">
          Added to the board. It now competes for capacity like any other confirmed request.
        </p>
      ) : null}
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
      <section className="card" aria-labelledby="req-status">
        <h2 id="req-status" className="card-title">
          New volume by status
        </h2>
        <Segments label="New requested volume by status" parts={model.byStatus} />
      </section>
      <RequestsTable model={model} />
      <p className="footer">
        New requests come from the orders inbox once a person adds a confirmed line from Read a new message. The cost of a one-week wait is the calculator&apos;s estimate on illustrative inputs: late-handover exposure for a project, contribution margin for an outside order.
      </p>
    </Shell>
  );
}
