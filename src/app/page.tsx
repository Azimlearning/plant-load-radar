import { connection } from "next/server";
import { loadHistory } from "@/data/history";
import { loadAddons } from "@/data/addons";
import { loadCapture } from "@/data/inbox";
import { loadLevers } from "@/data/levers";
import { buildOverview } from "@/data/overview";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";
import { Overview } from "./overview";

export const metadata = { title: { absolute: "Overview · Plant Load Radar" } };

// The landing page is the dashboard (ADR D-28). Rendered per request: it includes this visitor's decisions.
export default async function Home() {
  await connection();
  const scenario = await loadScenario();
  const { result } = loadCapture();
  const { sell } = loadLevers(scenario);
  return <Overview counts={await loadNavCounts()} spare={{ summary: sell.summary, chart: sell.chart }} model={buildOverview(scenario, await loadRows(scenario), loadHistory(), { needsPerson: result.counts.needsPerson }, loadAddons(scenario).warningWeeks)} />;
}
