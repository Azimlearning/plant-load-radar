import Link from "next/link";
import { connection } from "next/server";
import { recommend } from "@/core/planner";
import { loadHistory } from "@/data/history";
import { buildOverview } from "@/data/overview";
import { toPlannedWeekCapacities, toPricedRequests } from "@/data/scenario";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";
import { Shell } from "../shell";
import { WhatIf } from "./what-if";

export const metadata = { title: "Dataset & what-if" };

const KINDS = [
  { name: "Historical demo data", badge: "badge-warning", status: "In use", text: "Seeded synthetic history and requests, ending on the history date shown. Fictional parties, illustrative figures. Read-only." },
  { name: "What-if scenarios", badge: "badge-info", status: "In use", text: "Your own variations, run by the same rule in your browser. Kept apart from the history and never written to the decision log." },
  { name: "Actual operational data", badge: "badge-neutral", status: "Not connected", text: "No ERP, WhatsApp or email integration exists in this demo. A pilot would need access to orders, programmes and finance rates." },
] as const;

export default async function ScenariosPage() {
  await connection();
  const scenario = await loadScenario();
  const overview = buildOverview(scenario, await loadRows(scenario), loadHistory());
  const contested = recommend(toPlannedWeekCapacities(scenario), toPricedRequests(scenario))[0]?.week ?? scenario.capacity[0]!.week;
  return (
    <Shell
      counts={await loadNavCounts()}
      current="/scenarios"
      banner={overview.banner}
      title="Dataset & what-if scenarios"
      lede={<p>What the demo runs on, and a safe place to test different numbers. The seeded history is never changed by a scenario.</p>}
      actions={
        <Link className="button secondary" href="/sources">
          Sources & assumptions
        </Link>
      }
    >
      <div className="grid-2">
        <section className="card" aria-labelledby="ds-title">
          <h2 id="ds-title" className="card-title">
            Demo dataset
          </h2>
          <dl className="facts">
            {overview.dataset.map((d) => (
              <div key={d.label} style={{ display: "contents" }}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
          <p className="muted">Every ringgit and cubic-metre figure is computed by the calculator from these synthetic inputs. Each file has a provenance row on the Sources page.</p>
        </section>
        <section className="card" aria-labelledby="kinds-title">
          <h2 id="kinds-title" className="card-title">
            Three kinds of data, kept apart
          </h2>
          <ul className="attention">
            {KINDS.map((k) => (
              <li key={k.name}>
                <div className="a-body">
                  <span className="a-title">
                    {k.name} <span className={`badge ${k.badge}`}>{k.status}</span>
                  </span>
                  <span className="muted">{k.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <WhatIf scenario={scenario} defaultWeek={contested} />
    </Shell>
  );
}
