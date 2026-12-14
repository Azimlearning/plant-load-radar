import { connection } from "next/server";
import { loadGroup } from "@/data/group";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { Group } from "./group";

export const metadata = { title: "Group capacity view" };

// Rendered per request: the table includes this visitor's contracts, call-offs and added order lines.
export default async function GroupPage() {
  await connection();
  return <Group counts={await loadNavCounts()} model={loadGroup(await loadScenario())} />;
}
