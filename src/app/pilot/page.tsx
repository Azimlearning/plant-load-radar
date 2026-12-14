import { connection } from "next/server";
import { loadBacktestParams, runBacktest } from "@/data/backtest";
import { buildPilot } from "@/data/pilot";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario, loadVisitorHistory } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";
import { Pilot } from "./pilot";

export const metadata = { title: "Pilot scorecard" };

// Rendered per request: the demo column includes this visitor's own decisions.
export default async function PilotPage() {
  await connection();
  const scenario = await loadScenario();
  return <Pilot counts={await loadNavCounts()} model={buildPilot(scenario, await loadVisitorHistory(), await loadRows(scenario), runBacktest(scenario, loadBacktestParams()))} />;
}
