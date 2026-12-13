// The orders inbox's view-model: what the intake reader found in each message, already formatted.
// Same honesty mechanism as the board (src/data/board.ts): every number on screen goes through `Figures`.
// Numbers that were read out of a message are registered with `fig.text` (data quoted, not computed).

import { CAPTURE_REFUSAL_TEXT, isCaptureRefusal } from "./captured";
import { pctOf, type SegmentDatum } from "./chart";
import { Figures, type CaptureSummary } from "./board";
import { loadJsonDataset } from "./loaders";
import { InboxFileSchema, SyntheticScenarioSchema } from "./schema";
import { ACTIVE_SCENARIO_FILE } from "./active";
import type { KnownParty } from "@/capture/matching";
import { receivedLocalDate } from "@/capture/normalise";
import { processInbox, type InboxResult, type ProcessedLine, type ProcessedMessage } from "@/capture/pipeline";
import type { Confidence, FieldName, InboxMessage } from "@/capture/types";

export const INBOX_FILE = "synthetic/inbox-samples.json";

const STATE: Record<Confidence, { label: string; icon: string }> = {
  confirmed: { label: "Confirmed", icon: "✓" },
  inferred: { label: "Inferred", icon: "≈" },
  missing: { label: "Missing", icon: "?" },
  conflicting: { label: "Conflicting", icon: "!" },
};
const FIELD_LABEL: Record<FieldName, string> = { customer: "Customer", product: "Product", volumeM3: "Volume", neededBy: "Needed by", reference: "PO / call-off" };
const TIER_LABEL = { firm: "Firm", likely: "Likely", possible: "Possible" } as const;

export interface Chip {
  field: string;
  value: string;
  state: Confidence;
  stateLabel: string;
  icon: string;
  /** Why it is not confirmed, in plain words. Empty when confirmed. */
  reason: string;
}
export interface Segment {
  text: string;
  /** The field this stretch of the message was read as, or null for plain text. */
  field: string | null;
}
export interface LineView {
  chips: Chip[];
  tier: string;
  tierReason: string;
  party: string;
  relation: string | null;
  reasons: string[];
  needsPerson: boolean;
  /** "Complete and add" (ADR D-34): what was read, prefilled for a person to confirm. Only on a line that needs one. */
  fix: { party: string; date: string; volume: string; reference: string } | null;
}
export interface MessageView {
  key: string;
  sender: string;
  channel: string;
  /** ISO date in Malaysia time. */
  received: string;
  segments: Segment[];
  flags: string[];
  lines: LineView[];
  ignored: boolean;
  needsPerson: boolean;
}
export interface InboxModel {
  title: string;
  banner: string;
  readerNote: string;
  summary: string;
  messages: MessageView[];
  capture: CaptureSummary;
  /** Order lines split into ready and needs-a-person, as one segmented bar. */
  lineSplit: SegmentDatum[];
  /** Every known party, for the "Complete and add" form. */
  parties: { value: string; label: string }[];
  /** Why the last addition was refused, in words. */
  bookError: string | null;
  allowedFigures: string[];
}

/** Cut the message into plain and highlighted stretches. Overlapping spans keep the earlier one. */
function segmentsOf(text: string, spans: { start: number; end: number; field: string }[]): Segment[] {
  const sorted = [...spans].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Segment[] = [];
  let at = 0;
  for (const s of sorted) {
    if (s.start < at || s.end <= s.start || s.end > text.length) continue;
    if (s.start > at) out.push({ text: text.slice(at, s.start), field: null });
    out.push({ text: text.slice(s.start, s.end), field: s.field });
    at = s.end;
  }
  if (at < text.length) out.push({ text: text.slice(at), field: null });
  return out;
}

function lineView(p: ProcessedLine, fig: Figures, names: Map<string, string>): LineView {
  const l = p.line;
  const show = (name: FieldName): string => {
    const f = l[name];
    if (f.value === null) return "—";
    if (name === "volumeM3") return fig.m3(f.value as number);
    return fig.text(String(f.value));
  };
  const chips: Chip[] = (["customer", "product", "volumeM3", "neededBy", "reference"] as const).map((name) => ({
    field: FIELD_LABEL[name],
    value: show(name),
    state: l[name].confidence,
    stateLabel: STATE[l[name].confidence].label,
    icon: STATE[l[name].confidence].icon,
    reason: fig.text(l[name].reason),
  }));
  return {
    chips,
    tier: TIER_LABEL[l.tier],
    tierReason: l.tierReason,
    party: p.party.chosen ? (names.get(p.party.chosen) ?? p.party.chosen) : p.party.reason ? fig.text(p.party.reason) : "No party",
    relation: p.relatesTo ? `${p.relatesTo.kind === "duplicate" ? "Repeat of" : "Confirms"} an earlier message` : null,
    reasons: p.reasons.map((r) => fig.text(r)),
    needsPerson: p.needsPerson,
    fix:
      p.needsPerson && p.relatesTo?.kind !== "duplicate"
        ? {
            party: p.party.chosen ?? "",
            date: typeof l.neededBy.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(l.neededBy.value) ? l.neededBy.value : "",
            volume: typeof l.volumeM3.value === "number" ? fig.text(String(Math.round(l.volumeM3.value))) : "",
            reference: l.reference.value ? fig.text(String(l.reference.value)) : "",
          }
        : null,
  };
}

/** One message as the screen shows it: highlighted words, the chips for each line, and what needs a person. */
export function messageView(pm: ProcessedMessage, fig: Figures, names: Map<string, string>): MessageView {
  const spans = pm.lines.flatMap((p) =>
    (["customer", "product", "volumeM3", "neededBy", "reference"] as const).flatMap((name) => {
      const src = p.line[name].source;
      return src ? [{ ...src, field: FIELD_LABEL[name] }] : [];
    }),
  );
  fig.text(pm.message.text);
  return {
    key: pm.message.id,
    sender: fig.text(pm.message.sender),
    channel: pm.message.channel === "whatsapp" ? "WhatsApp" : pm.message.channel === "photo" ? "Photo of a paper DO" : pm.message.channel === "voice" ? "WhatsApp voice note" : "Excel",
    received: receivedLocalDate(pm.message.receivedAt),
    segments: segmentsOf(pm.message.text, spans),
    flags: pm.flags.map(() => "Contains instructions aimed at the reader. They were ignored."),
    lines: pm.lines.map((p) => lineView(p, fig, names)),
    ignored: pm.ignored,
    needsPerson: pm.needsPerson,
  };
}

/** Build the screen model from a processed inbox. Pure. */
export function buildInbox(result: InboxResult, known: KnownParty[], bookError?: string): InboxModel {
  const fig = new Figures();
  const names = new Map(known.map((k) => [k.id, k.name] as const));
  const view = (pm: ProcessedMessage): MessageView => messageView(pm, fig, names);
  const all = result.messages.map(view);
  // Messages that need a person come first; reading order is kept within each group.
  const messages = [...all.filter((m) => m.needsPerson), ...all.filter((m) => !m.needsPerson)];
  const c = result.counts;
  return {
    title: "Orders inbox",
    banner: "Synthetic demo data. These messages were invented for the demo; every party is fictional. This is not Chin Hin data.",
    readerNote:
      "Read by a rules-based reader, not an AI model. It marks a value Confirmed only when the words are in the message; anything else is Inferred, Missing or Conflicting, and a person checks it. A person can complete a line and add it to the board; nothing is sent.",
    summary: `${fig.n(c.messages)} messages · ${fig.n(c.lines)} order lines · ${fig.n(c.needsPerson)} need a person · ${fig.n(c.ignored)} had no order in them`,
    messages,
    capture: { needsPerson: c.needsPerson, lines: c.lines },
    lineSplit: [
      { name: "Needs a person", pct: pctOf(c.needsPerson, c.lines), tone: "s1" as const, value: fig.n(c.needsPerson) },
      { name: "Ready", pct: pctOf(c.lines - c.needsPerson, c.lines), tone: "s2" as const, value: fig.n(c.lines - c.needsPerson) },
    ],
    parties: known.map((k) => ({ value: k.id, label: k.name })),
    bookError: isCaptureRefusal(bookError) ? CAPTURE_REFUSAL_TEXT[bookError] : null,
    allowedFigures: fig.all(),
  };
}

/** Server-side: the committed sample messages and the known parties, read through the manifest-enforcing loader. */
export function loadCaptureInputs(): { known: KnownParty[]; samples: InboxMessage[] } {
  const file = loadJsonDataset(INBOX_FILE, InboxFileSchema).data;
  const scenario = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
  const known: KnownParty[] = [
    ...scenario.projects.map((p) => ({ id: p.projectId, name: p.name, aliases: p.alias ? [p.alias] : [] })),
    ...scenario.customers.map((c) => ({ id: c.customerId, name: c.name, aliases: c.alias ? [c.alias] : [] })),
  ];
  const samples: InboxMessage[] = file.messages.map(({ id, channel, receivedAt, sender, text }) => ({ id, channel, receivedAt, sender, text }));
  return { known, samples };
}

export const MIXED_INBOX_FILE = "synthetic/inbox-samples-mixed.json";

/** The five mixed Malay-English messages (L20): offered on the try page, scored apart from the 22-message baseline. */
export function loadMixedSamples(): InboxMessage[] {
  return loadJsonDataset(MIXED_INBOX_FILE, InboxFileSchema).data.messages.map(({ id, channel, receivedAt, sender, text }) => ({ id, channel, receivedAt, sender, text }));
}

/** Server-side: read the committed samples and scenario and run the pipeline. */
export function loadCapture(): { result: InboxResult; known: KnownParty[] } {
  const { known, samples } = loadCaptureInputs();
  return { result: processInbox(samples, known), known };
}
