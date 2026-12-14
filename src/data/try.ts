// View-model for "try it": paste a message or an export and watch it become order lines, with a trace of the four steps
// (slide 8: Intake, Matching, Planner, Writer) and the checkpoint. Nothing is saved or sent. Every figure goes through
// `Figures`; the planner step's capacity sentences come from the calculator (src/core/ask.ts), never from the reader.

import { csvToMessages } from "@/capture/csv";
import { processInbox, type Extractor, type ProcessedLine, type ProcessedMessage } from "@/capture/pipeline";
import { extractWithRules } from "@/capture/rules";
import { KIND_NOTE, NOT_A_NEW_ORDER, readKind, type MessageKind } from "@/capture/kind";
import { looksLikeWhatsAppExport, MAX_EXPORT_CHARS, parseWhatsAppExport } from "@/capture/whatsapp";
import type { InboxMessage } from "@/capture/types";
import { AskError, canTake } from "@/core/ask";
import { addDays, formatDayShort } from "@/core/dates";
import { weekOfDate, weekStart } from "@/core/weeks";
import { Figures } from "./board";
import { messageView, type MessageView } from "./inbox";
import { toPricedRequests, toWeekCapacities } from "./scenario";
import type { SyntheticScenario } from "./schema";
import type { KnownParty } from "@/capture/matching";
import { CAPTURE_REFUSAL_TEXT, checkLine, readLines, newCustomerFor } from "./captured";

export const TRY_MAX_CHARS = MAX_EXPORT_CHARS;

/** A needed-by day for the example message: the Tuesday of the week after the as-of date, e.g. "Tue 15 Dec". */
function exampleDay(s: SyntheticScenario): string {
  const start = s.asOf ? weekStart(weekOfDate(s.asOf)) : weekStart(s.capacity[0]!.week);
  return formatDayShort(addDays(start, DAYS_TO_NEXT_TUESDAY));
}
const DAYS_TO_NEXT_TUESDAY = 8;

/** The instant the demo's messages arrive: slide 9's "Updated 9:42 AM" on the scenario's as-of date. */
export const demoReceivedAt = (s: SyntheticScenario): string => `${s.asOf ?? weekStart(s.capacity[0]!.week)}${DEMO_RECEIVED_UTC_TIME}`;
/** When the demo's messages arrive: slide 9's "Updated 9:42 AM", in UTC (Malaysia is UTC+8). */
const DEMO_RECEIVED_UTC_TIME = "T01:42:00Z";

export interface TraceStep {
  id: "intake" | "matching" | "planner" | "writer" | "checkpoint";
  agent: string;
  /** What did the work: a rules reader, the calculator, a template, a person. */
  tool: string;
  lines: string[];
}

/** One read line and whether a person can add it to the board (L14). The server re-checks on submit. */
export interface AddLine {
  index: number;
  label: string;
  ready: boolean;
  /** Why not, in words; or what will be added. */
  why: string;
  /** The customer name read from the message when it matches no known party: a person may add it as a new outside customer. */
  newCustomer?: string;
  /** A line held back by a missing field: what was read, prefilled, so a person types the gap and adds it (L30). */
  fix?: { party: string; date: string; volume: string; reference: string; missing: ("party" | "date" | "volume" | "reference")[] };
}

export interface TryResult {
  message: MessageView;
  trace: TraceStep[];
  /** The message text and channel the add form re-sends (the server re-reads it); null for a photo, which only the model can read. */
  add: { text: string; channel: "whatsapp" | "excel"; lines: AddLine[] } | null;
  capacity: CapacityStatus[];
}

export interface PhotoOption {
  id: string;
  label: string;
  src: string;
}

export interface VoiceOption {
  id: string;
  label: string;
  src: string;
}

export interface TryModel {
  title: string;
  banner: string;
  intro: string;
  form: { text: string; channel: "whatsapp" | "excel"; sample: string };
  /** An example for the box and how long a message may be. */
  example: { text: string; maxChars: number };
  samples: { id: string; label: string }[];
  csvSample: boolean;
  chatSample: boolean;
  /** Which reader the user asked for, and one line saying whether the model reader is available (no secret in it). */
  readerChoice: "rules" | "model";
  modelNote: string;
  photos: PhotoOption[];
  /** Why a photo was or was not read, in words. */
  photoNote: string | null;
  /** Invented voice-note clips (ADR D-43), whether voice notes can be read here, and what happened to the last one. */
  voices: VoiceOption[];
  voiceReady: boolean;
  voiceNote: string | null;
  error: string | null;
  /** Why the last add to the board was refused, in words. */
  addError: string | null;
  notes: string[];
  results: TryResult[];
  /** Known customers and projects, for the fill-the-gap form (L30). */
  parties: { value: string; label: string }[];
  readerName: string;
  note: string;
  allowedFigures: string[];
}

export interface TryParams {
  text?: string;
  channel?: string;
  sample?: string;
  csv?: string;
  /** "sample" loads the invented WhatsApp chat export. */
  chat?: string;
  reader?: string;
  photo?: string;
  /** A sample clip id, or "upload" for the visitor's own clip (ADR D-43). */
  voice?: string;
  /** Why the last "Add to the board" was refused (a refusal code from the server action). */
  addError?: string;
}

/** What the page works out before building the model: which reader ran, and any photo that was read. */
export interface TryContext {
  extract?: Extractor;
  readerName?: string;
  modelNote?: string;
  photos?: PhotoOption[];
  photoNote?: string | null;
  voices?: VoiceOption[];
  voiceReady?: boolean;
  voiceNote?: string | null;
  /** Messages made from a photo (the model's transcription), already read. */
  extraMessages?: InboxMessage[];
  /** What the model says each message is about, by message id (ADR D-48). Missing: the rules reader's guess is used. */
  kinds?: Map<string, MessageKind>;
}

const CONF_LABEL = { customer: "customer", product: "product", volumeM3: "volume", neededBy: "needed-by date", reference: "reference" } as const;

function intakeStep(p: ProcessedLine[], reader: string, fig: Figures, kind: MessageKind): TraceStep {
  const notNew = NOT_A_NEW_ORDER.includes(kind);
  if (p.length === 0) {
    const lines = notNew ? [`This reads as ${KIND_NOTE[kind]}, so nothing is added to the board. A person replies.`] : ["No order in this message, so nothing is added to the board."];
    return { id: "intake", agent: "1 Intake", tool: reader, lines };
  }
  const lines = p.map((l, i) => {
    const bad = (Object.keys(CONF_LABEL) as (keyof typeof CONF_LABEL)[]).filter((k) => k !== "reference" && l.line[k].confidence !== "confirmed");
    const detail = bad.length === 0 ? "every field confirmed from the words" : bad.map((k) => `${CONF_LABEL[k]} ${l.line[k].confidence}`).join(", ");
    return `Line ${fig.n(i + 1)}: ${detail}.`;
  });
  const head = notNew ? [`This reads as ${KIND_NOTE[kind]}, not a new order: a person checks these lines before anything is added.`] : [];
  return { id: "intake", agent: "1 Intake", tool: reader, lines: [...head, `Read ${fig.n(p.length)} order line${p.length === 1 ? "" : "s"}.`, ...lines] };
}

function matchingStep(p: ProcessedLine[], names: Map<string, string>, fig: Figures): TraceStep {
  const lines = p.map((l) => {
    const who = l.party.chosen ? `matched to ${names.get(l.party.chosen) ?? l.party.chosen}` : `not matched (${fig.text(l.party.reason || "no party named")})`;
    const tier = `${l.line.tier}: ${fig.text(l.line.tierReason)}`;
    const rel = l.relatesTo ? `; ${l.relatesTo.kind === "duplicate" ? "a repeat of an earlier message" : "confirms an earlier message"}` : "";
    return `${who}; ${tier}${rel}.`;
  });
  return { id: "matching", agent: "2 Matching", tool: "Project and customer list", lines: lines.length ? lines : ["Nothing to match."] };
}

/** The capacity outcome per line as short, coloured parts (L30): the same calculator answer as the planner step. */
export interface CapacityStatus {
  tone: "ok" | "wait" | "short" | "none";
  parts: string[];
}
function capacityStatus(p: ProcessedLine[], s: SyntheticScenario, fig: Figures): CapacityStatus[] {
  const weeks = toWeekCapacities(s);
  const reqs = toPricedRequests(s);
  return p.map((l) => {
    const vol = l.line.volumeM3.value;
    const by = l.line.neededBy.value;
    if (vol === null || by === null) return { tone: "none", parts: ["Capacity not validated: volume and date required"] };
    const week = weekOfDate(by);
    try {
      const a = canTake(weeks, reqs, week, vol);
      const next = a.nextWeek ? `Next available: ${fig.week(a.nextWeek)}` : "No later week available";
      if (a.verdict === "fits") return { tone: "ok", parts: [fig.week(week), `Within capacity: ${fig.m3(a.freeM3)} available`] };
      if (a.verdict === "contests") return { tone: "wait", parts: [fig.week(week), `${fig.m3(a.freeM3)} available, ${fig.m3(a.requestedM3)} already requested`, "Prioritised by cost of delay", next] };
      return { tone: "short", parts: [fig.week(week), "At capacity", next] };
    } catch (e) {
      if (e instanceof AskError) return { tone: "none", parts: ["Outside the board's horizon"] };
      throw e;
    }
  });
}

function plannerStep(p: ProcessedLine[], s: SyntheticScenario, fig: Figures): TraceStep {
  const weeks = toWeekCapacities(s);
  const reqs = toPricedRequests(s);
  const lines = p.map((l) => {
    const vol = l.line.volumeM3.value;
    const by = l.line.neededBy.value;
    if (vol === null || by === null) return "Not tested: a volume and a date are both needed before capacity can be checked.";
    const week = weekOfDate(by);
    try {
      const a = canTake(weeks, reqs, week, vol);
      const monday = fig.text(formatDayShort(weekStart(week)));
      const head = `${fig.m3(vol)} for ${fig.week(week)} (from ${monday}): ${fig.m3(a.freeM3)} available after confirmed orders, ${fig.m3(a.requestedM3)} already requested.`;
      if (a.verdict === "fits") return `${head} It fits.`;
      const tail = a.nextWeek ? ` The next week with room is ${fig.week(a.nextWeek)}.` : " No later week has room outright.";
      return a.verdict === "contests" ? `${head} It fits only if requests already asking lose; the rule would decide by ringgit.${tail}` : `${head} It does not fit.${tail}`;
    } catch (e) {
      if (e instanceof AskError) return "Not tested: that date is outside the board's horizon.";
      throw e;
    }
  });
  return { id: "planner", agent: "3 Planner", tool: "Capacity and rule calculator", lines: lines.length ? lines : ["Nothing to test."] };
}

/** Words only: a question for the project planner, built from what the reader could not settle. */
export function clarificationDraft(pm: ProcessedMessage, view: MessageView, names: Map<string, string>): string | null {
  const open = pm.lines.map((l, i) => ({ l, v: view.lines[i]! })).filter((x) => x.l.needsPerson);
  if (open.length === 0) return null;
  const items = open.flatMap(({ v }) => v.chips.filter((c) => c.state !== "confirmed" && c.field !== "PO / call-off").map((c) => `${c.field.toLowerCase()} (${c.stateLabel.toLowerCase()}${c.reason ? `: ${c.reason}` : ""})`));
  const who = open.map(({ l }) => (l.party.chosen ? (names.get(l.party.chosen) ?? l.party.chosen) : (l.line.customer.value ?? "an unnamed customer")));
  const list = items.length > 0 ? items.join("; ") : "whether it is firm or still likely";
  return `Hi project planner, a message from ${pm.message.sender} about ${[...new Set(who)].join(" and ")} needs your check before it reaches the board: ${list}. Could you confirm, please? Nothing has been added until you do.`;
}

/** The messages a request asks for: a typed one, a sample, or the rows of the sample export. Pure. */
export function resolveMessages(s: SyntheticScenario, samples: InboxMessage[], params: TryParams, csvText: string, chatText = ""): { messages: InboxMessage[]; notes: string[]; text: string; sampleId: string } {
  const receivedAt = demoReceivedAt(s);
  const channel: "whatsapp" | "excel" = params.channel === "excel" ? "excel" : "whatsapp";
  const text = (params.chat === "sample" ? chatText : (params.text ?? "")).slice(0, TRY_MAX_CHARS);
  const sample = samples.find((m) => m.id === params.sample);
  if (params.csv === "sample") {
    const out = csvToMessages(csvText, receivedAt, "Kingdee export");
    return { messages: out.messages, notes: [...out.problems, ...(out.ignoredColumns.length ? [`Columns ignored: ${out.ignoredColumns.join(", ")}.`] : [])], text, sampleId: "" };
  }
  if (sample) return { messages: [sample], notes: [], text: sample.text, sampleId: sample.id };
  const cut = (params.chat === "sample" ? chatText : (params.text ?? "")).length > TRY_MAX_CHARS ? [`Only the first ${TRY_MAX_CHARS} characters were read; the rest was left out.`] : [];
  const exported = looksLikeWhatsAppExport(text) ? parseWhatsAppExport(text) : null;
  // A line that merely starts like a timestamp but holds no "name: message" is not an export: read it as a typed message.
  if (exported && exported.messages.length > 0) {
    const out = exported;
    const notes = [
      `Read ${out.messages.length} message${out.messages.length === 1 ? "" : "s"} from a WhatsApp chat export; ${out.ignored} system, media or unreadable line${out.ignored === 1 ? " was" : "s were"} left out.`,
      ...(out.truncated ? ["Only the first messages were read; the rest of the export was left out."] : []),
      ...(out.dateOrderAssumed ? ["No date in the export settled day/month against month/day, so day/month was assumed."] : []),
      ...cut,
    ];
    return { messages: out.messages, notes, text, sampleId: "" };
  }
  if (text.trim() !== "") return { messages: [{ id: "try-1", channel, receivedAt, sender: "You (typed in)", text }], notes: cut, text, sampleId: "" };
  return { messages: [], notes: [], text, sampleId: "" };
}

export function buildTry(s: SyntheticScenario, known: KnownParty[], samples: InboxMessage[], params: TryParams, csvText: string, ctx: TryContext = {}, chatText = ""): TryModel {
  const extract = ctx.extract ?? ((m: InboxMessage) => extractWithRules(m, known));
  const readerName = ctx.readerName ?? "Rules reader";
  const fig = new Figures(s.weekLabel);
  const names = new Map(known.map((k) => [k.id, k.name] as const));
  const sampleOptions = samples.map((m) => ({ id: m.id, label: `${m.sender}: ${fig.text(m.text.length > 70 ? `${m.text.slice(0, 67)}...` : m.text)}` }));
  const base = {
    title: "Order capture",
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.",
    intro: "Submit a WhatsApp message, chat export, delivery-order photo or voice note for order capture.",
    samples: sampleOptions,
    parties: known.map((k) => ({ value: k.id, label: k.name })),
    readerName,
    readerChoice: (params.reader === "model" ? "model" : "rules") as "rules" | "model",
    modelNote: ctx.modelNote ?? "",
    photos: ctx.photos ?? [],
    photoNote: ctx.photoNote ?? null,
    voices: ctx.voices ?? [],
    voiceReady: ctx.voiceReady ?? false,
    voiceNote: ctx.voiceNote ?? null,
    example: { text: fig.text(`Boss, Velquin site need 1,500 m3 AAC 100mm by ${exampleDay(s)}. Can confirm ya`), maxChars: TRY_MAX_CHARS },
    addError: params.addError === "full" ? "This browser's demo storage is full. Clear your demo decisions in Settings, then try again." : params.addError && params.addError in CAPTURE_REFUSAL_TEXT ? CAPTURE_REFUSAL_TEXT[params.addError as keyof typeof CAPTURE_REFUSAL_TEXT] : null,
    note: "Whichever reader is used, a value is Confirmed only when its words are really in the message, the calculator does the maths, and a person decides everything that matters. A photo or a voice note can never be better than Inferred.",
  };
  const resolved = resolveMessages(s, samples, params, csvText, chatText);
  const messages = [...resolved.messages, ...(ctx.extraMessages ?? [])];
  const notes = resolved.notes.map((n) => fig.text(n));
  const form = { text: resolved.text, channel: (params.channel === "excel" ? "excel" : "whatsapp") as "whatsapp" | "excel", sample: resolved.sampleId };
  if (messages.length === 0) {
    const asked = params.text !== undefined || params.csv !== undefined || params.chat !== undefined || params.sample !== undefined || params.photo !== undefined || params.voice !== undefined;
    return { ...base, form, csvSample: params.csv === "sample", chatSample: params.chat === "sample", error: asked ? "Nothing to read. Type or paste a message or a chat export, choose a sample, read the sample export, or read a photo." : null, notes, results: [], allowedFigures: fig.all() };
  }

  const result = processInbox(messages, known, extract);
  const results: TryResult[] = result.messages.map((pm) => {
    const view = messageView(pm, fig, names);
    const draft = clarificationDraft(pm, view, names);
    const trace: TraceStep[] = ([
      intakeStep(pm.lines, readerName, fig, ctx.kinds?.get(pm.message.id) ?? readKind(pm.message.text, pm.lines.length)),
      matchingStep(pm.lines, names, fig),
      plannerStep(pm.lines, s, fig),
      { id: "writer", agent: "4 Writer", tool: "Template (words only)", lines: draft ? [fig.text(draft)] : ["Nothing is unsure, so there is nothing to ask the project planner."] },
      { id: "checkpoint", agent: "Checkpoint", tool: "A person", lines: ["Nothing is added to the board, sent or recorded until a named person approves it. A confirmed line can be added below, signed with your name."] },
    ] as TraceStep[]).map((t) => ({ ...t, agent: fig.text(t.agent) })); // the agents are numbered in the deck; the numbers are labels, not figures
    const m = pm.message;
    let add: TryResult["add"] = null;
    if (m.channel !== "photo" && m.channel !== "voice") {
      // The same reading the page shows (the model's when it ran), so the preview matches what the server action will add.
      const reread = readLines({ ...m, id: "captured", receivedAt: demoReceivedAt(s) }, known, (x) => extract({ ...x, id: m.id }));
      add = {
        text: m.text,
        channel: m.channel === "excel" ? "excel" : "whatsapp",
        lines: reread.map((l, index) => {
          const out = checkLine(s, l, demoReceivedAt(s).slice(0, 10));
          const label = `Line ${fig.n(index + 1)}`;
          if (!out.ok && out.error === "not-matched" && l.line.customer.value) {
            // Would it go on the board as a new outside customer? Check with the read name, so the person sees the week now.
            const asNew = checkLine(s, l, demoReceivedAt(s).slice(0, 10), newCustomerFor(known, l.line.customer.value));
            if (asNew.ok) return { index, label, ready: false, newCustomer: l.line.customer.value, why: `${fig.text(l.line.customer.value)} is not a known customer. Add them as a new outside customer: ${fig.m3(asNew.request.volumeM3)} in ${fig.week(asNew.request.week)}, ${fig.text(asNew.request.reference)}. Priced at the dataset's average price per m³, an assumption.` };
          }
          if (!out.ok) {
            const fixable = out.error === "not-firm" || out.error === "no-date" || out.error === "no-volume" || out.error === "not-matched";
            const fix = fixable
              ? {
                  party: l.party.chosen ?? "",
                  date: typeof l.line.neededBy.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(l.line.neededBy.value) ? l.line.neededBy.value : "",
                  volume: typeof l.line.volumeM3.value === "number" ? fig.text(String(Math.round(l.line.volumeM3.value))) : "",
                  reference: l.line.reference.value ? fig.text(String(l.line.reference.value)) : "",
                }
              : null;
            return {
              index,
              label,
              ready: false,
              why: CAPTURE_REFUSAL_TEXT[out.error],
              ...(fix ? { fix: { ...fix, missing: (Object.keys(fix) as (keyof typeof fix)[]).filter((k) => !fix[k]) } } : {}),
            };
          }
          const who = names.get(out.request.partyId) ?? out.request.partyId;
          return { index, label, ready: true, why: `${who}: ${fig.m3(out.request.volumeM3)} in ${fig.week(out.request.week)}, ${fig.text(out.request.reference)}. Adds it to the board as a confirmed request.` };
        }),
      };
    }
    return { message: view, trace, add, capacity: capacityStatus(pm.lines, s, fig) };
  });
  const all = results.flatMap((r) => r.add?.lines ?? []);
  const ready = all.filter((l) => l.ready || l.newCustomer).length;
  const gaps = all.filter((l) => l.fix).length;
  const intro = all.length
    ? [`${fig.n(all.length)} order ${all.length === 1 ? "line" : "lines"} captured`, ready ? `${fig.n(ready)} ready to post` : "", gaps ? `${fig.n(gaps)} ${gaps === 1 ? "requires" : "require"} one more input` : ""].filter(Boolean).join(" · ") + "."
    : `${fig.n(results.length)} ${results.length === 1 ? "message" : "messages"} processed: no new order detected.`;
  return { ...base, intro, form, csvSample: params.csv === "sample", chatSample: params.chat === "sample", error: null, notes, results, allowedFigures: fig.all() };
}
