// The evaluation of a question reader against the hand-written gold readings in data/synthetic/ask-questions.json.
// Pure: it takes any reader and returns counts, so it can be tested with the rules reader and a scripted fake.
// Honest limits: the gold shares an author with both readers and the questions are invented (ADR D-16, D-25).

import type { ParsedQuestion } from "@/capture/question";
import type { AskQuestionsFile } from "@/data/schema";

const FIELDS = ["volumeM3", "week", "place"] as const;
type Field = (typeof FIELDS)[number];

export interface QuestionFieldScore {
  field: Field;
  /** Gold has a value and the reader got it. */
  right: number;
  /** Gold has a value and the reader got another one or none. */
  wrong: number;
  /** Gold says the words do not give it, and the reader gave one anyway: the number to watch. */
  invented: number;
  /** Gold says the words do not give it, and the reader left it empty. */
  restrained: number;
}

export interface QuestionReport {
  reader: string;
  questions: number;
  /** Questions where "can be answered" (both a volume and a week read) matches the gold. */
  answerableAgrees: number;
  fields: QuestionFieldScore[];
}

export type QuestionReader = (text: string, asOf: string) => ParsedQuestion | Promise<ParsedQuestion>;

const same = (field: Field, gold: unknown, got: unknown): boolean =>
  field === "place" ? typeof gold === "string" && typeof got === "string" && (got.toLowerCase().includes(gold.toLowerCase()) || gold.toLowerCase().includes(got.toLowerCase())) : gold === got;

export async function evaluateQuestions(name: string, reader: QuestionReader, file: AskQuestionsFile): Promise<QuestionReport> {
  const fields: QuestionFieldScore[] = FIELDS.map((field) => ({ field, right: 0, wrong: 0, invented: 0, restrained: 0 }));
  let answerableAgrees = 0;
  for (const q of file.questions) {
    const got = await reader(q.text, file.meta.asOf);
    FIELDS.forEach((field, i) => {
      const s = fields[i]!;
      const g = q.gold[field];
      const v = got[field];
      if (g !== null) {
        if (same(field, g, v)) s.right += 1;
        else s.wrong += 1;
      } else if (v !== null) s.invented += 1;
      else s.restrained += 1;
    });
    const goldAnswerable = q.gold.volumeM3 !== null && q.gold.week !== null;
    const gotAnswerable = got.volumeM3 !== null && got.week !== null;
    if (goldAnswerable === gotAnswerable) answerableAgrees += 1;
  }
  return { reader: name, questions: file.questions.length, answerableAgrees, fields };
}

export function questionReportMarkdown(r: QuestionReport, extra: string[] = []): string {
  const pct = (a: number, b: number): string => (b === 0 ? "n/a" : `${Math.round((a / b) * 100)}%`);
  const label: Record<Field, string> = { volumeM3: "volume (m3)", week: "week", place: "place" };
  return [
    `# Question reader evaluation: ${r.reader}`,
    "",
    `On the ${r.questions} invented questions in data/synthetic/ask-questions.json with hand-written gold readings. The gold shares an author with both readers and the questions are invented, so this shows behaviour on these cases, not accuracy on real ones.`,
    "",
    `- Questions where "can be answered" matches the gold: ${r.answerableAgrees} of ${r.questions} (${pct(r.answerableAgrees, r.questions)})`,
    "",
    "| Field | Right | Wrong | Accuracy | Invented | Correctly left empty |",
    "|---|---|---|---|---|---|",
    ...r.fields.map((f) => `| ${label[f.field]} | ${f.right} | ${f.wrong} | ${pct(f.right, f.right + f.wrong)} | ${f.invented} | ${f.restrained} |`),
    "",
    "**Invented** is the number to watch: a value the gold says the words do not give, which the reader gave anyway. It should be zero; for the volume it must be.",
    ...extra,
    "",
  ].join("\n");
}
