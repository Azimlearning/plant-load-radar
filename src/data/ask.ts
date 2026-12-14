// View-model for "Capacity enquiry". The question has one fixed shape (can we take N m3 in week W?), answered by the
// calculator. It claims no understanding of free text. Every number goes through `Figures`.

import { AskError, canTake } from "@/core/ask";
import { formatDayShort } from "@/core/dates";
import { weekBalances } from "@/core/planner";
import { weekStart } from "@/core/weeks";
import { MAX_QUESTION_CHARS, parseQuestion, type ParsedQuestion } from "@/capture/question";
import { Figures } from "./board";
import { CAPTURE_REFUSAL_TEXT, isCaptureRefusal } from "./captured";
import { pctOf, type SegmentDatum } from "./chart";
import { toPricedRequests, toWeekCapacities } from "./scenario";
import type { SyntheticScenario } from "./schema";

export interface AskModel {
  title: string;
  banner: string;
  intro: string;
  weekOptions: { value: string; label: string }[];
  /** What the form shows again after a question, so it can be changed and re-asked. */
  form: { week: string; volume: string };
  /** A plain message when the question could not be answered (bad input). */
  error: string | null;
  answer: { tone: "yes" | "maybe" | "no"; headline: string; detail: string[] } | null;
  /** The asked week as one bar: already requested, this request, still free (ADR D-34). */
  chart: SegmentDatum[];
  /** What was typed in plain words, so the box shows it again. */
  question: string;
  /** An example question for the box, and how long a question may be. */
  example: { text: string; maxChars: number };
  /** A draft reply for the sales executive, from the calculator's answer. Words only: a person sends it. */
  reply: string | null;
  note: string;
  /** "Book it" (ADR D-34): shown when the answer names a week with room. The server re-checks every field. */
  booking: { week: string; weekLabel: string; volume: string; parties: { value: string; label: string }[]; keep: string } | null;
  /** Why the last booking was refused, in words. */
  bookError: string | null;
  allowedFigures: string[];
}

const MAX_VOLUME_M3 = 1_000_000; // a sanity bound on typed input, not a business figure

/**
 * A reading done before this pure builder runs (the model reader is async and server-only, ADR D-25). Absent, the
 * rules reader reads the words here, as before. `note` explains a model failure in plain words.
 */
export interface QuestionReading {
  parsed?: ParsedQuestion;
  /** Which reader did it, for the "Read by" line. */
  readBy?: string;
  note?: string;
}

/** Capacity enquiry, plus "Book it" for an answer with room, and the reason a booking was refused. */
export function buildAsk(s: SyntheticScenario, params: { week?: string; volume?: string; q?: string; bookError?: string }, reading: QuestionReading = {}): AskModel {
  const m = answer(s, params, reading);
  const bookError = isCaptureRefusal(params.bookError) ? CAPTURE_REFUSAL_TEXT[params.bookError] : null;
  if (!m.answer || m.form.week === "" || m.form.volume === "") return { ...m, booking: null, bookError, chart: [] };
  const a = canTake(toWeekCapacities(s), toPricedRequests(s), m.form.week, Number(m.form.volume));
  const fig = new Figures(s.weekLabel);
  const whole = Math.max(a.freeM3, a.requestedM3 + a.volumeM3);
  const chart: SegmentDatum[] = [
    { name: "Already requested", pct: pctOf(a.requestedM3, whole), tone: "s1", value: fig.m3(a.requestedM3) },
    { name: "This request", pct: pctOf(a.volumeM3, whole), tone: "s2", value: fig.m3(a.volumeM3) },
    { name: "Still free", pct: pctOf(Math.max(0, a.freeM3 - a.requestedM3 - a.volumeM3), whole), tone: "muted", value: fig.m3(Math.max(0, a.freeM3 - a.requestedM3 - a.volumeM3)) },
    { name: "Past free capacity", pct: 0, tone: "short", value: fig.m3(Math.max(0, a.requestedM3 + a.volumeM3 - a.freeM3)) },
  ];
  const merged = (extra: string[]) => [...new Set([...m.allowedFigures, ...extra])].sort();
  const week = a.verdict === "fits" ? a.week : a.nextWeek;
  if (!week) return { ...m, booking: null, bookError, chart, allowedFigures: merged(fig.all()) };
  const keep = new URLSearchParams(params.q ? { q: params.q } : { week: m.form.week, volume: m.form.volume }).toString();
  const parties = [...s.customers.map((c) => ({ value: c.customerId, label: c.name })), ...s.projects.map((p) => ({ value: p.projectId, label: p.name }))];
  const booking = { week, weekLabel: fig.week(week), volume: fig.text(m.form.volume), parties, keep };
  return { ...m, booking, bookError, chart, allowedFigures: merged(fig.all()) };
}

function answer(s: SyntheticScenario, params: { week?: string; volume?: string; q?: string }, reading: QuestionReading): Omit<AskModel, "booking" | "bookError" | "chart"> {
  const fig = new Figures(s.weekLabel);
  const weeks = toWeekCapacities(s);
  const reqs = toPricedRequests(s);
  const weekOptions = [...weeks].sort((a, b) => a.week.localeCompare(b.week)).map((w) => ({ value: w.week, label: fig.week(w.week) }));

  const base = {
    title: "Capacity enquiry",
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.",
    intro: "Can we take this volume in this week? Ask in your own words or use the form; the calculator answers. It is not a chatbot and it does not guess.",
    weekOptions,
    note: "A yes here is about capacity only. It does not price the request or decide between requests; where the answer depends on the rule, it says so.",
  };
  const none = { question: "", reply: null, example: { text: fig.text("Can we take 800 m3 for Johor next week?"), maxChars: MAX_QUESTION_CHARS } };

  // Plain words first: a rules reader turns them into a volume and a week, or says what it could not read.
  const q = (params.q ?? "").trim();
  if (q !== "") {
    if (!s.asOf) return { ...base, ...none, question: q, form: { week: "", volume: "" }, error: "This scenario has no as-of date, so \"next week\" cannot be read. Use the form.", answer: null, allowedFigures: fig.all() };
    const parsed = reading.parsed ?? parseQuestion(q, s.asOf, s.weekLabel);
    if (parsed.problems.length > 0 || parsed.volumeM3 === null || parsed.week === null) {
      const error = [...parsed.problems, ...(reading.note ? [fig.text(reading.note)] : [])].join(" ");
      return { ...base, ...none, question: q, form: { week: "", volume: "" }, error, answer: null, allowedFigures: fig.all() };
    }
    if (!weeks.some((w) => w.week === parsed.week)) {
      return { ...base, ...none, question: q, form: { week: "", volume: "" }, error: "That week is outside the board's horizon. Choose one from the list.", answer: null, allowedFigures: fig.all() };
    }
    const a = canTake(weeks, reqs, parsed.week, parsed.volumeM3);
    const balances = weekBalances(weeks, reqs);
    const next = a.nextWeek ? balances.find((b) => b.week === a.nextWeek) ?? null : null;
    const shortBy = Math.max(0, a.volumeM3 - a.spareM3);
    const what = `${fig.m3(a.volumeM3)} in ${fig.week(a.week)}`;
    const place = parsed.place ? ` for ${fig.text(parsed.place)}` : "";
    // The reader's words may quote the asker's digits ("week 44", "3 Nov"): registered, since they are the asker's.
    const by = reading.readBy ? ` Read by ${fig.text(reading.readBy)}; the answer is the calculator's.` : "";
    const read = `Read as: ${what}${place} (${fig.text(parsed.weekHow)}).${by}`;
    const facts = [`${fig.m3(a.freeM3)} available after confirmed orders`, `${fig.m3(a.requestedM3)} already requested for that week`];
    let answer: NonNullable<AskModel["answer"]>;
    let reply: string;
    if (a.verdict === "fits") {
      answer = { tone: "yes", headline: `Yes in ${fig.week(a.week)} (${fig.m3(a.spareM3)} free).`, detail: [read, ...facts] };
      reply = `Hi, yes: we can supply ${what}${place}. Shall I lock that in?`;
    } else if (next) {
      const monday = fig.text(formatDayShort(weekStart(next.week)));
      answer = {
        tone: a.verdict === "contests" ? "maybe" : "no",
        headline: `Yes in ${fig.week(next.week)} (${fig.m3(next.spareM3)} free). ${fig.week(a.week)} would carry a ${fig.m3(shortBy)} shortfall.`,
        detail: [read, ...facts, a.verdict === "contests" ? "In the asked week it fits only if requests already asking for it lose, and the rule decides that by the ringgit at stake." : "In the asked week it is more than is available after confirmed orders, and confirmed orders are never bumped."],
      };
      reply = `Hi, ${fig.week(a.week)} is fully booked. We can supply ${fig.m3(a.volumeM3)}${place} from ${monday} (${fig.week(next.week)}). Shall I lock that in?`;
    } else {
      answer = { tone: "no", headline: `No week in this horizon has room for ${fig.m3(a.volumeM3)} outright. ${fig.week(a.week)} would carry a ${fig.m3(shortBy)} shortfall.`, detail: [read, ...facts] };
      reply = `Hi, we cannot confirm ${what}${place} yet. We will come back to you with the next available week.`;
    }
    return { ...base, example: none.example, question: q, reply, form: { week: parsed.week, volume: String(parsed.volumeM3) }, error: null, answer, allowedFigures: fig.all() };
  }

  const asked = params.week !== undefined || params.volume !== undefined;
  if (!asked) return { ...base, ...none, form: { week: "", volume: "" }, error: null, answer: null, allowedFigures: fig.all() };

  const form = { week: params.week ?? "", volume: params.volume ?? "" };
  const volume = Number(form.volume);
  if (form.week === "" || form.volume.trim() === "" || !Number.isInteger(volume) || volume <= 0 || volume > MAX_VOLUME_M3) {
    return { ...base, ...none, form, error: "Choose a week and type a whole number of cubic metres, more than zero.", answer: null, allowedFigures: fig.all() };
  }
  try {
    const a = canTake(weeks, reqs, form.week, volume);
    const head = `${fig.m3(a.volumeM3)} in ${fig.week(a.week)}`;
    const facts = [`${fig.m3(a.freeM3)} available after confirmed orders`, `${fig.m3(a.requestedM3)} already requested for that week`];
    const next = a.nextWeek ? `The next week with room for it outright is ${fig.week(a.nextWeek)}.` : "No later week in this horizon has room for it outright.";
    let answer: NonNullable<AskModel["answer"]>;
    if (a.verdict === "fits") {
      answer = { tone: "yes", headline: `Yes: ${head} fits.`, detail: [...facts, `${fig.m3(a.spareM3)} would be spare before this request`] };
    } else if (a.verdict === "contests") {
      answer = { tone: "maybe", headline: `Only by contesting other requests: ${head}.`, detail: [...facts, "It fits only if requests already asking for that week lose, so the rule would decide by the ringgit at stake.", next] };
    } else {
      answer = { tone: "no", headline: `No: ${head} does not fit.`, detail: [...facts, "That is more than the week has available after confirmed orders, and confirmed orders are never bumped.", next] };
    }
    // Read the registry only after every figure above has been formatted.
    return { ...base, ...none, form, error: null, answer, allowedFigures: fig.all() };
  } catch (e) {
    if (e instanceof AskError) return { ...base, ...none, form, error: "That week is outside the board's horizon. Choose one from the list.", answer: null, allowedFigures: fig.all() };
    throw e;
  }
}
