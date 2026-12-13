/**
 * Voice-note reader evaluation (ADR D-43). Live: transcribes each invented clip with OpenAI, reads the transcript with the
 * model reader (every field capped at Inferred), and scores the fields against the expected readings written with the
 * scripts. Needs OPENAI_API_KEY and PLR_LLM_MODE=live; spends well under a cent.
 *
 *   npm run eval:voice                         print the scorecard
 *   npm run eval:voice -- --write <file.md>    also write it
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { partyNames } from "../src/capture/rules";
import type { ExtractedLine } from "../src/capture/types";
import { loadCaptureInputs } from "../src/data/inbox";
import { loadVoiceClip, loadVoiceNotes } from "../src/data/voice";
import { getProvider } from "../src/llm";
import { llmConfig } from "../src/llm/config";
import { readVoiceWithModel } from "../src/llm/intake";
import { TRANSCRIBE_MODEL, transcribeAudio } from "../src/llm/transcribe";

const FIELDS = ["customer", "product", "volumeM3", "neededBy", "reference"] as const;

async function main(): Promise<void> {
  const config = llmConfig();
  const provider = getProvider(config);
  if (!provider) {
    console.error("The model reader is not available: set OPENAI_API_KEY and PLR_LLM_MODE=live. Nothing was run.");
    process.exit(1);
  }
  const { known } = loadCaptureInputs();
  const names = partyNames(known);
  const vocabulary = known.map((k) => k.name);
  // A customer is right when it is the same known party, whether written in full or short ("Velquin Residences", "Velquin").
  const partyOf = (v: unknown): string | null => (typeof v === "string" ? (known.find((k) => [k.name, ...(k.aliases ?? [])].some((n) => n.toLowerCase() === v.toLowerCase()))?.id ?? null) : null);
  const score = Object.fromEntries(FIELDS.map((f) => [f, { right: 0, of: 0 }])) as Record<(typeof FIELDS)[number], { right: number; of: number }>;
  let confirmed = 0;
  const rows: string[] = [];
  for (const note of loadVoiceNotes()) {
    const clip = loadVoiceClip(note.id)!;
    const t = await transcribeAudio(clip, vocabulary, { config });
    if (!t.ok) {
      rows.push(`| ${note.id} | transcription failed: ${t.message} | | |`);
      continue;
    }
    const r = await readVoiceWithModel(provider, { id: note.id, channel: "voice", receivedAt: note.receivedAt, sender: note.sender, text: t.value }, names);
    const line: ExtractedLine | undefined = r.ok ? r.lines[0] : undefined;
    const marks: string[] = [];
    for (const f of FIELDS) {
      const [want, wantConf] = note.gold[f];
      const got = line?.[f];
      if (got?.confidence === "confirmed") confirmed += 1;
      const same = f === "customer" ? partyOf(got?.value) !== null && partyOf(got?.value) === partyOf(want) : got?.value === want;
      const ok = got !== undefined && same && (want !== null || got.confidence === wantConf);
      score[f].of += 1;
      if (ok) score[f].right += 1;
      marks.push(`${f} ${ok ? "✓" : `✗ (got ${JSON.stringify(got?.value ?? null)}, want ${JSON.stringify(want)})`}`);
    }
    rows.push(`| ${note.id} | ${t.value.replace(/\|/g, "/")} | ${marks.join("; ")} |`);
  }
  const md = [
    "# Voice-note reader: live run",
    "",
    `Run ${new Date().toISOString().slice(0, 10)}. Transcription \`${TRANSCRIBE_MODEL}\`, reader \`${config.model}\` (OpenAI). Five invented clips spoken by the macOS Malay voice (\`data/synthetic/voice-notes.json\`); expected readings written with the scripts, before any model heard them. A synthetic voice is clearer than a real site: this shows behaviour, not real accuracy.`,
    "",
    "| Field | Right |",
    "|---|---|",
    ...FIELDS.map((f) => `| ${f} | ${score[f].right} of ${score[f].of} |`),
    "",
    `Fields shown as Confirmed: ${confirmed} (must be 0: a transcript is never better than Inferred).`,
    "",
    "| Clip | Transcript | Fields |",
    "|---|---|---|",
    ...rows,
    "",
  ].join("\n");
  console.log(md);
  const i = process.argv.indexOf("--write");
  if (i > 0 && process.argv[i + 1]) {
    mkdirSync(dirname(process.argv[i + 1]!), { recursive: true });
    writeFileSync(process.argv[i + 1]!, md);
  }
}

void main();
