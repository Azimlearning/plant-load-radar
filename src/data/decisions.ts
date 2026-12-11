// View-models for the decisions page and the ledger page. Same honesty mechanism as the board: every number goes
// through `Figures`, and the drafts are built from strings the calculator's view-model already produced.

import { flipPoints } from "@/core/flip";
import { moveBeforeRefuse } from "@/core/transfer";
import { recommend } from "@/core/planner";
import { CHANGE_REASONS, type Refusal } from "@/ledger/decide";
import { receivedLocalDate } from "@/capture/normalise";
import { formatDayShort } from "@/core/dates";
import { templateDrafter, type Drafter, type Drafts } from "@/writer/drafter";
import { Figures, lineFormatter, type Line, type RecommendationView } from "./board";
import { buildStrip, type Strip } from "./load";
import { toPlannedWeekCapacities, toPricedRequests } from "./scenario";
import { HUDDLE_FLAG_REFUSAL_TEXT } from "./huddle-flags";
import type { DemoHistory, HuddleFlag, LedgerLine, LedgerRow, SyntheticScenario } from "./schema";
import { financeRows } from "./finance";

/** Fixed messages by refusal code. The page never prints text taken from the address bar. */
export const REFUSAL_TEXT: Record<Refusal | "unknown", string> = {
  "name-required": "Nothing was recorded: a named person must approve. Type your name.",
  "bad-mode": "Nothing was recorded: choose Approve or Change.",
  "unknown-week": "Nothing was recorded: that week has no decision waiting.",
  "already-decided": "Nothing was recorded: that week already has a decision in the ledger.",
  "bad-choice": "Nothing was recorded: choose one of the requests the rule pushed back.",
  "does-not-fit": "Nothing was recorded: that request does not fit in this week's free capacity.",
  "reason-required": "Nothing was recorded: a change needs a reason. Finance reviews every change.",
  "note-required": "Nothing was recorded: with the reason Other, explain the change in the note.",
  "storage-full": "Nothing was recorded: this browser's demo ledger is full. Start the demo again.",
  unknown: "Nothing was recorded.",
};

export const refusalText = (code: string | undefined): string | null =>
  code === undefined ? null : ({ ...REFUSAL_TEXT, ...HUDDLE_FLAG_REFUSAL_TEXT } as Record<string, string>)[code] ?? REFUSAL_TEXT.unknown;

export interface ChangeOption {
  id: string;
  label: string;
}
export interface PendingView {
  week: string;
  weekName: string;
  headline: string;
  freeText: string;
  wantedText: string;
  served: Line[];
  moved: Line[];
  strip: Strip;
  changeOptions: ChangeOption[];
  drafts: Drafts;
  /** Set once a person has sent this week to the huddle; the decision itself is still open. */
  flagged: { by: string; when: string } | null;
  /** How far each request's ringgit would have to move to change the call, and who should own that input (ADR D-35). */
  inputs: InputCheck[];
  /** Before a request is pushed back: could the sister plant make it that week for less (ADR D-37)? */
  sister: SisterView | null;
}
export interface SisterView {
  plant: string;
  rows: { who: string; worthIt: boolean; text: string }[];
}
export interface InputCheck {
  who: string;
  side: "internal" | "external";
  value: string;
  flip: string;
  owner: string;
}

/** Proposed for the pilot to agree: who states each input and who checks it. Not a Chin Hin policy. */
const INPUT_OWNER = {
  internal: "Project director states the handover date and float; group finance checks the late-handover clause",
  external: "Sales states price, terms and the customer's record; finance checks the margin",
} as const;
const PERCENT = 100;

export interface DecisionsModel {
  title: string;
  banner: string;
  intro: string;
  /** Shown after a refused submission, from a fixed list. */
  error: string | null;
  pending: PendingView[];
  emptyNote: string;
  draftNote: string;
  approverNote: string;
  allowedFigures: string[];
}

/** Who flagged a week for the huddle and when, as the pages show it. */
export function flaggedView(f: HuddleFlag | undefined, fig: Figures): { by: string; when: string } | null {
  return f ? { by: fig.text(f.flaggedBy), when: fig.text(formatDayShort(receivedLocalDate(f.flaggedAt))) } : null;
}

export function buildDecisions(s: SyntheticScenario, ledger: readonly LedgerRow[], error: string | null, drafter: Drafter = templateDrafter, flags: readonly HuddleFlag[] = []): DecisionsModel {
  const fig = new Figures(s.weekLabel);
  const weeks = toPlannedWeekCapacities(s);
  const reqs = toPricedRequests(s);
  const decided = new Set(ledger.map((r) => r.week));
  const fmt = lineFormatter(s, fig);

  const pending: PendingView[] = recommend(weeks, reqs)
    .filter((r) => !decided.has(r.week))
    .map((r) => {
      const view: RecommendationView = {
        week: r.week,
        weekName: fig.week(r.week),
        headline: `${fig.week(r.week)} is ${fig.m3(r.shortM3)} short`,
        freeText: `${fig.m3(r.freeM3)} free after confirmed orders`,
        wantedText: `${fig.m3(r.demandM3)} wanted`,
        served: fmt.servedLines(r),
        moved: fmt.movedLines(r),
        decided: null,
        // The build-ahead alternative is shown on the board; the decision here is between the requests.
        prebuild: { stockCap: "", covers: "", stillShort: "", moves: [], possible: false, dissolves: false, served: [], moved: [] },
      };
      return {
        week: r.week,
        weekName: view.weekName,
        headline: view.headline,
        freeText: view.freeText,
        wantedText: view.wantedText,
        served: view.served,
        moved: view.moved,
        strip: buildStrip(r, view.served, view.moved, fig),
        changeOptions: r.deferred.filter((d) => d.volumeM3 <= r.freeM3).map((d) => ({ id: d.requestId, label: `${fmt.who(d.requestId)} (${fig.m3(d.volumeM3)})` })),
        drafts: drafter(s.plant.name, view),
        flagged: flaggedView(flags.find((f) => f.week === r.week), fig),
        inputs: flipPoints(weeks, reqs, r.week).map((p) => {
          const e = [...r.served, ...r.deferred].find((x) => x.requestId === p.requestId)!;
          const flip =
            p.factor === null
              ? p.served
                ? "Keeps its place whatever its ringgit"
                : "No plausible change puts it first"
              : p.served
                ? `Keeps its place unless its ringgit at stake were ${fig.n((1 - p.factor) * PERCENT)}% lower (under ${fig.rm(p.factor * e.valueRM)})`
                : `Goes first only if its ringgit at stake were ${fig.dec(p.factor, 1)} times higher (over ${fig.rm(p.factor * e.valueRM)})`;
          return { who: fmt.who(p.requestId), side: e.side, value: fig.rm(e.valueRM), flip, owner: INPUT_OWNER[e.side] };
        }),
        sister: s.sisterPlant
          ? {
              plant: fig.text(s.sisterPlant.name),
              rows: moveBeforeRefuse(r, s.sisterPlant).map((c) => {
                const who = fmt.who(c.requestId);
                const room = `${fig.text(s.sisterPlant!.name)} has ${fig.m3(c.spareM3)} spare in ${fig.week(r.week)}`;
                const text = !c.fits
                  ? `${room}: not enough for ${fig.m3(c.volumeM3)}. Move it to a later week.`
                  : c.worthIt
                    ? `${room}. Hauling ${fig.m3(c.volumeM3)} from there costs ${fig.rm(c.haulCostRM)}, less than the ${fig.rm(c.atStakeRM)} at stake: offer it from ${fig.text(s.sisterPlant!.name)} this week instead of a later week.`
                    : `${room}, but waiting costs ${fig.rm(c.atStakeRM)} and hauling costs ${fig.rm(c.haulCostRM)}: let it wait.`;
                return { who, worthIt: c.worthIt, text };
              }),
            }
          : null,
      };
    });

  return {
    title: "Decisions",
    banner: "Synthetic demo data. Every party is fictional and every figure is illustrative. This is not Chin Hin data.",
    intro:
      "The rule recommends; a person decides. Approve records the recommendation, Change serves a different request first and the calculator recomputes both sides. Either way a named person is required, and the server works out the ringgit itself. Recording a decision adds it to the decision log with your name; nothing is sent outside this demo.",
    error,
    pending,
    emptyNote: "No week is waiting for a decision.",
    draftNote:
      "These drafts are written from a template, not by a language model, and nothing is sent: this demo has no WhatsApp or email connection. A person copies a reply, approves it and sends it.",
    approverNote: "A typed name, not a login: this demo has no sign-in. A pilot would use the group's own sign-in so every decision log row is a verified person.",
    allowedFigures: fig.all(),
  };
}

// ---- Ledger -----------------------------------------------------------------------------------------------

export interface LedgerRowView {
  id: string;
  weekName: string;
  when: string;
  by: string;
  mode: string;
  served: Line[];
  deferred: Line[];
  servedValue: string;
  deferredValue: string;
  note: string;
  reason: string;
  /** On an override: the rule's original recommendation, e.g. "Project A (fictional), RM435,616". */
  recommended: string;
}
export interface LedgerModel {
  title: string;
  banner: string;
  intro: string;
  summary: { count: string; atStake: string; note: string } | null;
  rows: LedgerRowView[];
  emptyNote: string;
  /** The seeded demo history, newest first: earlier decisions so the audit trail is not empty (synthetic). */
  earlier: { id: string; weekName: string; when: string; served: string; pushed: string; servedValue: string; pushedValue: string; by: string }[];
  allowedFigures: string[];
}

const MODE_LABEL: Record<LedgerRow["mode"], string> = {
  "recommendation-approved": "Approved the rule's recommendation",
  "changed-by-scheduler": "Changed by the scheduler",
};

/** What the ledger shows for the board's tiles: weeks decided and the ringgit at stake on the side served first. */
export function ledgerSummary(rows: readonly LedgerRow[]): { weeks: string[]; count: number; atStakeRM: number } {
  return { weeks: rows.map((r) => r.week), count: rows.length, atStakeRM: rows.reduce((t, r) => t + r.servedValueRM, 0) };
}

export function buildLedger(s: SyntheticScenario, rows: readonly LedgerRow[], history?: DemoHistory): LedgerModel {
  const fig = new Figures(s.weekLabel);
  const earlier = history
    ? financeRows(s, history, [])
        .reverse()
        .map((r) => ({ id: r.id, weekName: fig.week(r.week), when: fig.text(formatDayShort(r.decidedOn)), served: r.served, pushed: r.pushed, servedValue: fig.rm(r.servedRM), pushedValue: fig.rm(r.pushedRM), by: r.approvedBy }))
    : [];
  const fmt = lineFormatter(s, fig);
  const view = (l: LedgerLine): Line => fmt.line(l, l.movedTo);
  const sum = ledgerSummary(rows);
  return {
    title: "Decision log",
    banner: "Synthetic demo data. Every party is fictional and every figure is illustrative. This is not Chin Hin data.",
    intro:
      "Every decision a person has taken, with the ringgit on each side as the calculator worked it out at the time. Rows are only ever added; none can be edited or removed here.",
    summary:
      rows.length === 0
        ? null
        : {
            count: fig.n(sum.count),
            atStake: fig.rm(sum.atStakeRM),
            note: "Ringgit at stake on the side served first: what waiting one more week would have cost. It is not a saving. Nothing has been measured yet; a pilot would measure it.",
          },
    rows: [...rows].reverse().map((r) => ({
      id: r.id,
      weekName: fig.week(r.week),
      when: r.decidedAt.slice(0, 10),
      by: r.approvedBy,
      mode: MODE_LABEL[r.mode],
      served: r.served.map(view),
      deferred: r.deferred.map(view),
      servedValue: fig.rm(r.servedValueRM),
      deferredValue: fig.rm(r.deferredValueRM),
      note: fig.text(r.note),
      reason: r.reason ? (CHANGE_REASONS.find((c) => c.id === r.reason)?.label ?? "") : "",
      recommended: r.recommended ? `${r.recommended.served.map((l) => view(l).who).join(", ")}, ${fig.rm(r.recommended.servedValueRM)} at stake` : "",
    })),
    emptyNote: "No decision has been recorded yet in this browser. The seeded history below shows what the log looks like.",
    earlier,
    allowedFigures: fig.all(),
  };
}
