import { connection } from "next/server";
import { loadNavCounts } from "@/ledger/nav-session";
import { buildDecisions, loadDecisionExtras, refusalText } from "@/data/decisions";
import { loadScenario } from "@/ledger/scenario-session";
import { ledgerMode, loadRows } from "@/ledger/session";
import { getProvider } from "@/llm";
import { refineDrafts } from "@/llm/drafts";
import { huddleFlagStore } from "@/ledger/visitor";
import { decide, sendToHuddle, startAgain } from "./actions";
import { Decisions, type RefinedDrafts } from "./decisions";
import type { Drafts } from "@/writer/drafter";

export const metadata = { title: "Allocation approval" };

// Rendered per request: it reads the ledger, which changes when a person decides.
export default async function DecisionsPage({ searchParams }: PageProps<"/decisions">) {
  await connection();
  const { error } = await searchParams;
  const scenario = await loadScenario();
  const model = buildDecisions(scenario, await loadRows(scenario), refusalText(typeof error === "string" ? error : undefined), undefined, await huddleFlagStore.read(), loadDecisionExtras());

  // With the model writer on, polish each draft; every text is checked to add no number of its own, else the template stays.
  // Not awaited here: the page renders at once with the template drafts and the reworded ones stream in (L30 follow-up).
  const provider = getProvider();
  const refined: RefinedDrafts | undefined =
    provider && model.pending.length > 0
      ? Promise.all(model.pending.map((p) => refineDrafts(provider, p.drafts))).then((results) => {
          let byModel = 0;
          let total = 0;
          const drafts: Record<string, Drafts> = {};
          model.pending.forEach((p, i) => {
            const r = results[i]!;
            drafts[p.week] = r.drafts;
            byModel += r.byModel;
            total += r.total;
          });
          return { drafts, note: `${byModel} of ${total} drafts were reworded by a language model (${provider.name}); each was checked to add no number the calculator did not give, and a text that failed the check stayed as the template. Nothing is sent: this demo has no WhatsApp or email connection. A person edits, approves and sends.` };
        }).catch(() => ({ drafts: Object.fromEntries(model.pending.map((p) => [p.week, p.drafts])), note: model.draftNote }))
      : undefined;
  return <Decisions counts={await loadNavCounts()} model={model} scenario={scenario} action={decide} huddleAction={sendToHuddle} resetAction={ledgerMode() === "cookie" ? startAgain : undefined} refined={refined} />;
}
