import { connection } from "next/server";
import { loadNavCounts } from "@/ledger/nav-session";
import { buildFinance } from "@/data/finance";
import { loadScenario, loadVisitorHistory } from "@/ledger/scenario-session";
import { loadRows } from "@/ledger/session";
import { Finance } from "./finance";

export const metadata = { title: "Finance" };

// Rendered per request: the table includes this visitor's own decisions.
export default async function FinancePage({ searchParams }: PageProps<"/finance">) {
  await connection();
  const q = await searchParams;
  const scenario = await loadScenario();
  return <Finance counts={await loadNavCounts()} model={buildFinance(scenario, await loadVisitorHistory(), await loadRows(scenario), typeof q.month === "string" ? q.month : undefined)} />;
}
