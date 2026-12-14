import { connection } from "next/server";
import { loadAddons } from "@/data/addons";

import { loadLevers } from "@/data/levers";
import { buildOverview } from "@/data/overview";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario, loadVisitorHistory, loadVisitorCapture } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";
import { Overview } from "./overview";

export const metadata = { title: { absolute: "Overview · Plant Load Radar" } };

// The landing page is the dashboard (ADR D-28). Rendered per request: it includes this visitor's decisions.
export default async function Home() {
  await connection();
  const scenario = await loadScenario();
  const { result } = await loadVisitorCapture();
  const { sell } = loadLevers(scenario);
  return <Overview counts={await loadNavCounts()} spare={{ summary: sell.summary, chart: sell.chart }} model={buildOverview(scenario, await loadRows(scenario), await loadVisitorHistory(), { needsPerson: result.counts.needsPerson }, loadAddons(scenario).warningWeeks)} />;
}
