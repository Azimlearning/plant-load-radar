// Polishes the template drafts with the model writer, each text behind the number guard in writer.ts.
// The texts are independent, so they are sent together rather than one after another (the call cap still applies:
// the provider counts a call before it waits). A text the model gets wrong (a new or dropped number, too long, a
// failure) simply stays as the template.

import type { Drafts } from "@/writer/drafter";
import type { LlmProvider } from "./provider";
import { refineWithModel } from "./writer";

export interface RefinedDrafts {
  drafts: Drafts;
  /** How many of the texts came from the model, and how many there were. */
  byModel: number;
  total: number;
  /** Why any text fell back to its template, in words. */
  fallbacks: string[];
}

export async function refineDrafts(provider: LlmProvider, drafts: Drafts): Promise<RefinedDrafts> {
  const [brief, ...refined] = await Promise.all([
    refineWithModel(provider, drafts.brief, "brief"),
    ...drafts.replies.map((r) => refineWithModel(provider, r.text, "reply")),
  ]);
  const replies = drafts.replies.map((r, i) => ({ to: r.to, ...refined[i]! }));
  const all = [brief!, ...replies];
  return {
    drafts: { brief: brief!.text, replies: replies.map((r) => ({ to: r.to, text: r.text })) },
    byModel: all.filter((r) => r.by === "model").length,
    total: all.length,
    fallbacks: [...new Set(all.filter((r) => r.by === "template").map((r) => r.why))],
  };
}
