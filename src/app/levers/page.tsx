import { connection } from "next/server";
import { loadLevers } from "@/data/levers";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { Levers } from "./levers";

export const metadata = { title: "Commercial levers" };

// Rendered per request: spare capacity and offers follow this visitor's call-offs and the order lines they added.
export default async function LeversPage() {
  await connection();
  return <Levers counts={await loadNavCounts()} model={loadLevers(await loadScenario())} />;
}
