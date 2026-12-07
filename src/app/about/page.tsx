import { connection } from "next/server";
import { buildLanding, loadFacts } from "@/data/landing";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { Landing } from "../landing";

export const metadata = { title: "About this demo" };

// The former home page (ADR D-26's website overview), kept for the pitch: the claim, the worked example, the people
// it serves. The dashboard is now the landing page (ADR D-28).
export default async function About() {
  await connection();
  return <Landing counts={await loadNavCounts()} model={buildLanding(await loadScenario(), loadFacts())} />;
}
