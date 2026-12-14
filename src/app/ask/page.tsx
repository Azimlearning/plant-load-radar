import { connection } from "next/server";
import { loadNavCounts } from "@/ledger/nav-session";
import { buildAsk, type QuestionReading } from "@/data/ask";
import { loadScenario } from "@/ledger/scenario-session";
import { getProvider } from "@/llm";
import { readQuestion } from "@/llm/question";
import { Ask } from "./ask";

export const metadata = { title: "Capacity enquiry" };

// Rendered per request: the answer depends on the question in the address.
// The rules reader reads the words first; only if it cannot, and the model layer is on, the model reader tries
// (ADR D-25). Either way the calculator gives the answer.
export default async function AskPage({ searchParams }: PageProps<"/ask">) {
  await connection();
  const q = await searchParams;
  const one = (v: string | string[] | undefined): string | undefined => (typeof v === "string" ? v : undefined);
  const scenario = await loadScenario();
  const text = (one(q.q) ?? "").trim();
  const provider = getProvider();
  const reading: QuestionReading = text !== "" && scenario.asOf && provider ? await readQuestion(text, scenario.asOf, provider, scenario.weekLabel) : {};
  return <Ask counts={await loadNavCounts()} model={buildAsk(scenario, { week: one(q.week), volume: one(q.volume), q: one(q.q), bookError: one(q.bookError) }, reading)} />;
}
