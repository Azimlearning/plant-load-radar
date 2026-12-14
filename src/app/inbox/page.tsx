import { connection } from "next/server";
import { loadVisitorCapture } from "@/ledger/scenario-session";
import { loadNavCounts } from "@/ledger/nav-session";
import { buildInbox } from "@/data/inbox";
import { Inbox } from "./inbox";

export const metadata = { title: "Order inbox" };

// A server component: samples and scenario are read through the manifest-enforcing loader, run through the
// capture pipeline, and handed to the layout as a finished model. A line that needs a person can be completed and added to the board (ADR D-34).
export default async function InboxPage({ searchParams }: PageProps<"/inbox">) {
  await connection();
  const q = await searchParams;
  const { result, known } = await loadVisitorCapture();
  const show = q.show === "ready" || q.show === "all" ? q.show : "check";
  return <Inbox counts={await loadNavCounts()} show={show} model={buildInbox(result, known, typeof q.bookError === "string" ? q.bookError : undefined)} />;
}
