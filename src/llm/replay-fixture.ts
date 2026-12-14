// Builds the replay fixture for the end-to-end wiring test (L8 review). This is a SCRIPTED STAND-IN, NOT MODEL OUTPUT:
// the answers are written here by hand so the pages can be exercised with the model layer switched on, offline and
// without a key. It shows that the wiring works (a model reading reaches the calculator; reworded drafts reach the
// screen behind the guards); it says nothing about what a real model would answer. That is L1's live evaluation.
// Keys are computed with the same functions the app uses, so a prompt or draft change makes the fixture stale, and a
// unit test (src/llm/replay-fixture.test.ts; it lives in src so the production type check can see it) fails until `npm run replay:fixture` is run again.

import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { buildDecisions } from "@/data/decisions";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema } from "@/data/schema";
import { QUESTION_SYSTEM, questionInput, type QuestionOutput } from "./question";
import { requestKey } from "./recording";
import { WRITER_SYSTEM, writerInput } from "./writer";

export const REPLAY_FIXTURE_PATH = "e2e/fixtures/replay-recordings.json";

/** The question the replay spec types into Capacity enquiry: one the rules reader cannot read (unit synonym, relative week). */
export const REPLAY_QUESTION = "Can I get 800 cubes for the Johor job the week after next?";

const NOTHING = { inputTokens: 0, outputTokens: 0 };

/** A light, figure-preserving rewording, so the spec can see that the model's text (not the template) is on screen. */
export const reword = (text: string): string => text.replace("Approval required:", "Your call:").replace(/^Hi /m, "Hello ");

export interface Recording {
  key: string;
  purpose: string;
  value: unknown;
  usage: { inputTokens: number; outputTokens: number };
}

export function buildReplayFixture(): Recording[] {
  const scenario = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
  if (!scenario.asOf) throw new Error("The active scenario has no as-of date; the replay question needs one.");
  const out: Recording[] = [
    { key: "NOTE", purpose: "note", value: "Scripted stand-in written by src/llm/replay-fixture.ts for the replay wiring test. NOT model output. Regenerate with npm run replay:fixture.", usage: NOTHING },
  ];

  const reading: QuestionOutput = {
    volumeM3: { value: 800, evidence: "800 cubes" },
    week: { kind: "weeks-from-now", weekNumber: null, date: null, weeksFromNow: 2, evidence: "the week after next" },
    place: { value: "Johor" },
  };
  out.push({ key: requestKey({ purpose: "question", system: QUESTION_SYSTEM, text: questionInput(REPLAY_QUESTION, scenario.asOf) }), purpose: "question", value: reading, usage: NOTHING });

  // A fresh visitor (cookie mode): no decisions recorded yet, so every waiting week has drafts.
  for (const p of buildDecisions(scenario, [], null).pending) {
    out.push({ key: requestKey({ purpose: "writer", system: WRITER_SYSTEM, text: writerInput(p.drafts.brief, "brief") }), purpose: "writer", value: { text: reword(p.drafts.brief) }, usage: NOTHING });
    for (const r of p.drafts.replies) out.push({ key: requestKey({ purpose: "writer", system: WRITER_SYSTEM, text: writerInput(r.text, "reply") }), purpose: "writer", value: { text: reword(r.text) }, usage: NOTHING });
  }
  return out;
}

export const fixtureJson = (): string => `${JSON.stringify(buildReplayFixture(), null, 2)}\n`;
