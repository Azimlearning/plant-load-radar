import { connection } from "next/server";
import { loadAddons } from "@/data/addons";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { Addons } from "./addons";

export const metadata = { title: "Demand risk & customer reliability" };

// Rendered per request: the outlook includes this visitor's call-offs and the order lines they added from the inbox.
export default async function AddonsPage() {
  await connection();
  return <Addons counts={await loadNavCounts()} model={loadAddons(await loadScenario())} />;
}
