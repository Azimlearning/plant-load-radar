// The evaluation of a reader against the hand-written gold readings of the 22 sample messages (data/synthetic/inbox-samples.json).
// Pure: it takes a reader (any function from a message to lines) and returns numbers, so it can be tested with a fake.
// Honest limits: the gold was written by the same author as the rules reader and the samples are invented, so the result
// shows behaviour on these cases, not accuracy on real messages (ADR D-16).

import { processInbox } from "@/capture/pipeline";
import type { KnownParty } from "@/capture/matching";
import type { ExtractedLine, FieldName, InboxMessage } from "@/capture/types";
import type { InboxMessageRecord } from "@/data/schema";

const FIELDS = ["customer", "product", "volumeM3", "neededBy", "reference"] as const satisfies readonly FieldName[];

export interface FieldScore {
  field: FieldName;
  /** Gold has a value (confirmed or inferred) and the reader got the same value. */
  right: number;
  /** Gold has a value and the reader got another one or none. */
  wrong: number;
  /** Gold says missing or conflicting and the reader returned a value as confirmed after grounding: an invention that got through. */
  inventedConfirmed: number;
  /** Gold says missing or conflicting and the reader left it empty or unsure: correct restraint. */
  restrained: number;
}

export interface EvalReport {
  reader: string;
  messages: number;
  /** Messages where the number of lines matches the gold. */
  lineCountAgrees: number;
  fields: FieldScore[];
  /** Lines the reader left needing a person that gold also says need a person, and the reverse. */
  needsPersonAgrees: number;
  needsPersonTotal: number;
  /** Model values the grounding step had to demote (the reader said confirmed, the text did not support it). */
  groundingDemotions: number;
}

export type Reader = (message: InboxMessage) => Promise<ExtractedLine[]> | ExtractedLine[];

type GoldLine = InboxMessageRecord["gold"]["lines"][number];

/** How many fields of a reader's line carry the gold value. */
const agreement = (g: GoldLine, l: ExtractedLine): number =>
  FIELDS.filter((name) => {
    const [goldValue] = g[name] as [unknown, string];
    return goldValue !== null && l[name].value === goldValue;
  }).length;

/**
 * Pairs each gold line with the reader's unused line that agrees on the most fields (ties go to the earliest), so a
 * reader that lists the right lines in another order is not scored wrong for every field. Unpaired gold lines get
 * undefined and score as wrong, exactly as a missing line did before.
 */
export function pairLines<L>(gold: readonly GoldLine[], got: readonly L[], lineOf: (l: L) => ExtractedLine): (L | undefined)[] {
  const used = new Set<number>();
  return gold.map((g) => {
    let best = -1;
    let bestScore = -1;
    got.forEach((l, i) => {
      if (used.has(i)) return;
      const score = agreement(g, lineOf(l));
      if (score > bestScore) [best, bestScore] = [i, score];
    });
    if (best < 0) return undefined;
    used.add(best);
    return got[best];
  });
}

/**
 * Published per-million-token prices in US dollars, standard tier. Anthropic: as listed by the claude-api skill on
 * 2026-12-01 (platform.claude.com pricing). OpenAI: developers.openai.com/api/docs/pricing, read 2026-12-11.
 * Re-check before quoting a cost.
 */
export const PRICES_USD_PER_MTOK: Readonly<Record<string, { input: number; output: number }>> = {
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  "gpt-6-luna": { input: 0.1, output: 0.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-opus-5-5": { input: 4, output: 20 },
};
const TOKENS_PER_MTOK = 1_000_000;

/** What a run cost in US dollars, or null when the model's price is not in the table. */
export function costUsd(model: string, inputTokens: number, outputTokens: number): number | null {
  const p = PRICES_USD_PER_MTOK[model];
  return p ? (inputTokens * p.input + outputTokens * p.output) / TOKENS_PER_MTOK : null;
}

export async function evaluate(name: string, reader: Reader, samples: readonly InboxMessageRecord[], known: KnownParty[]): Promise<EvalReport> {
  const messages: InboxMessage[] = samples.map(({ id, channel, receivedAt, sender, text }) => ({ id, channel, receivedAt, sender, text }));
  const lines = new Map<string, ExtractedLine[]>();
  for (const m of messages) lines.set(m.id, await reader(m));
  const result = processInbox(messages, known, (m) => lines.get(m.id) ?? []);

  const fields: FieldScore[] = FIELDS.map((field) => ({ field, right: 0, wrong: 0, inventedConfirmed: 0, restrained: 0 }));
  let lineCountAgrees = 0;
  let needsPersonAgrees = 0;
  let needsPersonTotal = 0;
  let groundingDemotions = 0;

  samples.forEach((sample, i) => {
    const got = result.messages[i]!;
    const gold = sample.gold.lines;
    if (got.lines.length === gold.length) lineCountAgrees += 1;
    groundingDemotions += got.lines.reduce((t, l) => t + l.grounding.length, 0);
    needsPersonTotal += 1;
    if (got.needsPerson === sample.gold.needsPerson) needsPersonAgrees += 1;
    const paired = pairLines(gold, got.lines, (x) => x.line);
    gold.forEach((g, k) => {
      const l = paired[k]?.line;
      FIELDS.forEach((name, fi) => {
        const [goldValue, goldConf] = g[name] as [unknown, string];
        const score = fields[fi]!;
        const f = l?.[name];
        if (goldValue !== null && goldConf !== "missing" && goldConf !== "conflicting") {
          if (f && f.value === goldValue) score.right += 1;
          else score.wrong += 1;
        } else if (f && f.value !== null && f.confidence === "confirmed") score.inventedConfirmed += 1;
        else score.restrained += 1;
      });
    });
  });

  return { reader: name, messages: samples.length, lineCountAgrees, fields, needsPersonAgrees, needsPersonTotal, groundingDemotions };
}

export function reportMarkdown(r: EvalReport, extra: string[] = []): string {
  const pct = (a: number, b: number): string => (b === 0 ? "n/a" : `${Math.round((a / b) * 100)}%`);
  const rows = r.fields.map((f) => `| ${f.field} | ${f.right} | ${f.wrong} | ${pct(f.right, f.right + f.wrong)} | ${f.inventedConfirmed} | ${f.restrained} |`);
  return [
    `# Reader evaluation: ${r.reader}`,
    "",
    `On the ${r.messages} invented sample messages with hand-written gold readings. The gold shares an author with the rules reader and the messages are invented, so this shows behaviour on these cases, not accuracy on real ones.`,
    "",
    `- Messages whose number of order lines matches the gold: ${r.lineCountAgrees} of ${r.messages} (${pct(r.lineCountAgrees, r.messages)})`,
    `- Messages where "needs a person" matches the gold: ${r.needsPersonAgrees} of ${r.needsPersonTotal} (${pct(r.needsPersonAgrees, r.needsPersonTotal)})`,
    `- Values the grounding step had to demote (the reader said confirmed, the words did not support it): ${r.groundingDemotions}`,
    "",
    "| Field | Right | Wrong | Value accuracy | Invented and confirmed | Correctly left unsure |",
    "|---|---|---|---|---|---|",
    ...rows,
    "",
    "**Invented and confirmed** is the number to watch: a value the gold says is missing or conflicting that the reader still marked Confirmed after grounding. It should be zero.",
    ...extra,
    "",
  ].join("\n");
}
