import { connection } from "next/server";
import { loadFill } from "@/data/fill";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { assuranceStore } from "@/ledger/visitor";
import { signAssurance } from "./actions";
import { Fill } from "./fill";

export const metadata = { title: "Line utilisation" };

// Rendered per request: contracts and spare capacity follow this visitor's own contracts, call-offs and order lines.
export default async function FillPage({ searchParams }: PageProps<"/fill">) {
  await connection();
  const q = await searchParams;
  const model = loadFill(await loadScenario(), await assuranceStore.read(), { error: typeof q.error === "string" ? q.error : undefined, ok: q.ok === "1" });
  return <Fill counts={await loadNavCounts()} model={model} action={signAssurance} />;
}
