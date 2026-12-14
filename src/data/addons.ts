// View-model for "Beyond the brief" (deck slide 5; ADR D-31): the demand early warning and the customer reliability
// profile. Same honesty mechanism as every page: the arithmetic is in src/core (earlywarning.ts, reliability.ts), every
// figure on screen goes through `Figures`, and a test fails on any number the model did not register. Both are shown
// only: neither changes what the rule allocates.

import { contributionMarginRM } from "@/core/costs";
import { expectedDemand, holdingCostRM, outlook, programmeNeed, type KnownDemand, type ProgrammeStage } from "@/core/earlywarning";
import { committedForWeek } from "@/core/fairness";
import { weekBalances } from "@/core/planner";
import { tightening, waitCostBand, walkChance, type Band } from "@/core/reliability";
import { weekOfDate, weekStart } from "@/core/weeks";
import { formatDayShort } from "@/core/dates";
import { Figures } from "./board";
import { pctOf, type BarDatum, type ColumnDatum } from "./chart";
import { loadJsonDataset } from "./loaders";
import { CustomerRecordsFileSchema, ProgrammesFileSchema, PublicFactsFileSchema, type CustomerRecordsFile, type ProgrammesFile, type SyntheticScenario } from "./schema";
import { toPricedRequests, toWeekCapacities } from "./scenario";
import { CARRYING_FILE } from "./value";

/** "Velquin Residences'" and "Pelvoro's": the possessive of a display name. */
const possessive = (n: string) => (n.endsWith("s") ? `${n}'` : `${n}'s`);

export const PROGRAMMES_FILE = "synthetic/programmes.json";
export const RECORDS_FILE = "synthetic/customer-records.json";
export const WEEKS_PER_YEAR = 52;
const PERCENT = 100;

export interface OutlookRow {
  week: string;
  starts: string;
  free: string;
  requested: string;
  expected: string;
  margin: string;
  status: "short" | "warning" | "ok";
  statusText: string;
  /** For a warning week: the cheapest way out, in words, with the holding-cost band. */
  action: string;
}
export interface ExpectedRow {
  project: string;
  week: string;
  programme: string;
  known: string;
  expected: string;
  warnedWeeks: string;
}
export interface ReliabilityRow {
  customer: string;
  record: string;
  walk: string;
  fromRecord: boolean;
  pending: string;
  waitCost: string;
  assumedCost: string;
  tighter: string;
}
export interface AddonsModel {
  title: string;
  banner: string;
  intro: string;
  warning: { summary: string; story: string; rows: OutlookRow[]; chart: ColumnDatum[]; expected: ExpectedRow[]; noProgramme: string; method: string };
  reliability: { summary: string; rows: ReliabilityRow[]; chart: BarDatum[]; method: string };
  /** Raw weeks heading short, for the Overview's "Needs attention" queue. */
  warningWeeks: string[];
  allowedFigures: string[];
}

const pct = (fig: Figures, x: number): string => `${fig.n(x * PERCENT)}%`;
const band = (fig: Figures, b: Band, f: (x: number) => string): string => (Math.round(b.low) === Math.round(b.high) ? f(b.low) : `${f(b.low)}–${f(b.high).replace(/^RM/, "")}`);

export function stagesOf(p: ProgrammesFile): ProgrammeStage[] {
  return p.programmes.flatMap((pr) => pr.stages.map((st) => ({ projectId: pr.projectId, stage: st.stage, weeks: st.weeks, wallAreaM2: st.wallAreaM2, blockThicknessMm: st.blockThicknessMm })));
}

/** Volume already known for a project and week: its firm orders, its requests and its active reservations. */
export function knownDemand(s: SyntheticScenario, withRequests: boolean): KnownDemand[] {
  const asOf = s.asOf ?? weekStart(s.capacity[0]!.week);
  const out: KnownDemand[] = [];
  for (const f of s.firmOrders) if (f.side === "internal") out.push({ projectId: f.partyId, week: f.week, volumeM3: f.volumeM3 });
  if (withRequests) for (const r of s.requests) if (r.side === "internal") out.push({ projectId: r.partyId, week: r.week, volumeM3: r.volumeM3 });
  for (const r of s.reservations ?? []) if (committedForWeek([], [r], r.week, asOf) > 0) out.push({ projectId: r.projectId, week: r.week, volumeM3: r.reservedM3 });
  return out;
}

export function buildAddons(s: SyntheticScenario, programmes: ProgrammesFile, records: CustomerRecordsFile, carrying: { low: number; high: number; source: string }): AddonsModel {
  const fig = new Figures(s.weekLabel);
  const names = new Map<string, string>([...s.projects.map((p) => [p.projectId, p.name] as const), ...s.customers.map((c) => [c.customerId, c.name] as const)]);
  const name = (id: string) => names.get(id) ?? id;
  const today = s.asOf ? weekOfDate(s.asOf) : s.capacity[0]!.week;
  // A week in another year than today's carries its year, so "Week 1" is never read as last January (usability #6).
  const wk = (w: string): string => (s.weekLabel || w.slice(0, 4) === today.slice(0, 4) ? fig.week(w as typeof today) : `${fig.week(w as typeof today)} (${fig.text(w.slice(0, 4))})`);

  // ---- Early warning -------------------------------------------------------------------------------------------
  const stages = stagesOf(programmes);
  const expected = expectedDemand(stages, knownDemand(s, true));
  const balances = weekBalances(toWeekCapacities(s), toPricedRequests(s)).filter((b) => b.week >= today);
  const look = outlook(balances.map((b) => ({ week: b.week, freeM3: b.freeM3, requestedM3: b.requestedM3 })), expected);
  const costs = s.customers.map((c) => c.variableCostPerM3RM);
  const cost = { low: Math.min(...costs), high: Math.max(...costs) };
  const issued = new Map(programmes.programmes.map((p) => [p.projectId, p.issuedOn] as const));

  const rows: OutlookRow[] = look.map((w, i) => {
    const status = w.freeM3 - w.requestedM3 < 0 ? "short" : w.warning ? "warning" : "ok";
    let action = "";
    if (status === "warning") {
      const short = -w.marginM3;
      const j = [...look.keys()].slice(0, i).reverse().find((k) => look[k]!.marginM3 >= short);
      if (j === undefined) action = `No earlier week has ${fig.m3(short)} spare: ask the project to move part of the stage, or plan overtime.`;
      else {
        const held = i - j;
        const lo = holdingCostRM(short, cost.low, carrying.low, held, WEEKS_PER_YEAR);
        const hi = holdingCostRM(short, cost.high, carrying.high, held, WEEKS_PER_YEAR);
        action = `Build ${fig.m3(short)} ahead in ${wk(look[j]!.week)} and hold it ${fig.n(held)} week${held === 1 ? "" : "s"}: about ${band(fig, { low: lo, high: hi }, (x) => fig.rm(x))} in holding cost.`;
      }
    }
    return {
      week: wk(w.week),
      starts: formatDayShort(weekStart(w.week)),
      free: fig.m3(w.freeM3),
      requested: fig.m3(w.requestedM3),
      expected: fig.m3(w.expectedM3),
      margin: `${w.marginM3 < 0 ? "−" : "+"}${fig.m3(w.marginM3)}`,
      status,
      statusText: status === "short" ? "Current shortfall: approval required" : status === "warning" ? "At risk of shortfall" : "Covered",
      action,
    };
  });
  for (const r of rows) fig.text(r.starts);
  const topLoad = Math.max(...look.map((w) => Math.max(w.freeM3, w.requestedM3 + w.expectedM3)), 1);
  const outlookChart: ColumnDatum[] = look.map((w) => ({
    key: w.week,
    label: wk(w.week),
    sub: w.marginM3 < 0 ? `${fig.m3(-w.marginM3)} shortfall` : `${fig.m3(w.marginM3)} available`,
    parts: [
      { name: "Requested", pct: pctOf(w.requestedM3, topLoad), tone: "s1" as const },
      { name: "Expected from programmes", pct: pctOf(w.expectedM3, topLoad), tone: "s2" as const },
    ],
    markerPct: pctOf(w.freeM3, topLoad),
    value: fig.n(w.requestedM3 + w.expectedM3),
    tip: `${wk(w.week)}: ${fig.m3(w.requestedM3)} requested, ${fig.m3(w.expectedM3)} expected, ${fig.m3(w.freeM3)} free`,
    strong: w.marginM3 < 0,
  }));

  const expRows: ExpectedRow[] = expected
    .filter((e) => e.week >= today)
    .sort((a, b) => a.week.localeCompare(b.week) || a.projectId.localeCompare(b.projectId))
    .map((e) => {
      const from = issued.get(e.projectId);
      const lead = from ? Math.max(0, Math.round((Date.parse(weekStart(e.week)) - Date.parse(weekStart(weekOfDate(from)))) / (7 * 86_400_000))) : 0;
      return { project: name(e.projectId), week: wk(e.week), programme: fig.m3(e.programmeM3), known: fig.m3(e.knownM3), expected: fig.m3(e.expectedM3), warnedWeeks: `${fig.n(lead)} week${lead === 1 ? "" : "s"}` };
    });

  // The deck's story: the contested week, seen early. Programme need beyond firm orders (before any request arrived).
  const firmOnly = expectedDemand(stages, knownDemand(s, false));
  const story = (() => {
    const need = programmeNeed(stages);
    const shortWeeks = look.filter((w) => w.freeM3 - w.requestedM3 < 0);
    if (shortWeeks.length === 0) return "No week is short right now.";
    const lw = shortWeeks.find((w) => firmOnly.some((e) => e.week === w.week && e.expectedM3 > 0));
    if (!lw) return `${shortWeeks.map((w) => wk(w.week)).join(", ")} ${shortWeeks.length === 1 ? "is" : "are"} short, but no programme on file shows it.`;
    const lines = firmOnly.filter((e) => e.week === lw.week && e.expectedM3 > 0);
    return lines
      .map((e) => {
        const from = issued.get(e.projectId)!;
        const lead = Math.round((Date.parse(weekStart(lw.week)) - Date.parse(weekStart(weekOfDate(from)))) / (7 * 86_400_000));
        return `${possessive(name(e.projectId))} programme, received ${fig.text(formatDayShort(from))}, already needed ${fig.m3(need.get(`${e.projectId}|${lw.week}`) ?? 0)} in ${wk(lw.week)}, ${fig.m3(e.expectedM3)} more than its firm orders: ${fig.n(lead)} weeks of warning before the request arrived.`;
      })
      .join(" ");
  })();
  const warnings = rows.filter((r) => r.status === "warning");
  const withProgramme = new Set(programmes.programmes.map((p) => p.projectId));
  const missing = s.projects.filter((p) => !withProgramme.has(p.projectId)).map((p) => p.name);

  // ---- Reliability ---------------------------------------------------------------------------------------------
  const assumed = { low: records.assumedWalkChance.low, high: records.assumedWalkChance.high };
  const relRows: ReliabilityRow[] = records.records.map((r) => {
    const c = s.customers.find((x) => x.customerId === r.customerId);
    const walk = walkChance(r.waitOffersDeclined, r.waitOffers, records.confidenceZ.value, assumed);
    const open = s.requests.filter((q) => q.partyId === r.customerId && q.week >= today);
    const vol = open.reduce((sum, q) => sum + q.volumeM3, 0);
    let pending = "No open request";
    let waitCost = "—";
    let assumedCost = "—";
    let tighter = "—";
    if (c && vol > 0) {
      const m = contributionMarginRM(vol, c);
      const mb = { low: m, high: m };
      const rec = waitCostBand(walk, mb, c.lossRiskRM);
      const ass = waitCostBand(assumed, mb, c.lossRiskRM);
      pending = `${fig.m3(vol)} in ${open.map((q) => wk(q.week)).join(", ")}`;
      waitCost = band(fig, rec, (x) => fig.rm(x));
      assumedCost = band(fig, ass, (x) => fig.rm(x));
      tighter = walk.fromRecord ? `${pct(fig, Math.max(0, tightening(ass, rec)))} narrower${rec.high > ass.high ? "; riskier than assumed" : ""}` : "No record yet";
    }
    return {
      customer: name(r.customerId),
      record: r.waitOffers > 0 ? `Declined ${fig.n(r.waitOffersDeclined)} of ${fig.n(r.waitOffers)} deferral offers; ${fig.n(r.ordersChanged)} of ${fig.n(r.ordersPlaced)} orders changed; pays in ${fig.n(r.avgDaysToPay)} days` : "New customer: no record",
      walk: `${pct(fig, walk.low)}–${pct(fig, walk.high)}`,
      fromRecord: walk.fromRecord,
      pending,
      waitCost,
      assumedCost,
      tighter,
    };
  });
  const withRecord = relRows.filter((r) => r.fromRecord).length;
  const relChart: BarDatum[] = records.records.map((r) => {
    const walk = walkChance(r.waitOffersDeclined, r.waitOffers, records.confidenceZ.value, assumed);
    return {
      key: r.customerId,
      label: name(r.customerId),
      sub: walk.fromRecord ? "from its record" : "assumed: no record",
      fromPct: walk.low * PERCENT,
      pct: (walk.high - walk.low) * PERCENT,
      tone: walk.fromRecord ? ("s1" as const) : ("muted" as const),
      value: `${pct(fig, walk.low)}–${pct(fig, walk.high)}`,
      tip: `${name(r.customerId)}: ${pct(fig, walk.low)}–${pct(fig, walk.high)} probability of loss if deferred`,
    };
  });

  return {
    title: "Beyond the brief: early warning and reliability",
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.",
    intro: "Two add-ons from the pitch, on data the rule already reads. Shown only; neither changes what the rule allocates.",
    warning: {
      summary: warnings.length === 0 ? "No week is at risk of shortfall from the programmes on file." : `${fig.n(warnings.length)} week${warnings.length === 1 ? " is" : "s are"} heading short once the programmes' unordered walls are counted: ${warnings.map((w) => w.week).join(", ")}.`,
      story,
      rows,
      chart: outlookChart,
      expected: expRows,
      noProgramme: missing.length ? `No programme on file for ${missing.join(", ")}: their demand is only what they have ordered.` : "",
      method: `Block volume = wall area × block thickness, spread evenly over the stage's weeks. Expected = programme volume minus what the project has already ordered, requested or reserved for that week. Holding cost = volume × variable cost (${fig.rm(cost.low)}–${fig.n(cost.high)} per m³, an assumed ex-factory figure below public retail prices) × carrying rate (${pct(fig, carrying.low)}–${pct(fig, carrying.high)} a year, ${carrying.source}, low authority) × weeks held ÷ ${fig.n(WEEKS_PER_YEAR)}. Arithmetic, not a forecasting model.`,
    },
    reliability: {
      summary: `${fig.n(withRecord)} of ${fig.n(relRows.length)} outside customers have a record, so their walk chance comes from what they did, not from the assumed ${pct(fig, assumed.low)}–${pct(fig, assumed.high)}.`,
      rows: relRows,
      chart: relChart,
      method: `Walk chance = the share of one-week deferral offers the customer declined, with an ${pct(fig, records.confidenceZ.level)} Wilson interval (z = ${fig.dec(records.confidenceZ.value, 2)}) so a short record gives a wide range. With no record the assumed range stands. Cost of waiting = walk chance × (order margin + account value). Shown beside the assumed range; the rule's ranking is unchanged.`,
    },
    warningWeeks: look.filter((w) => w.warning).map((w) => w.week),
    allowedFigures: fig.all(),
  };
}

/** Server-side: read the scenario-shaped inputs through the manifest-enforcing loader. */
export function loadAddons(s: SyntheticScenario): AddonsModel {
  const programmes = loadJsonDataset(PROGRAMMES_FILE, ProgrammesFileSchema).data;
  const records = loadJsonDataset(RECORDS_FILE, CustomerRecordsFileSchema).data;
  const facts = loadJsonDataset(CARRYING_FILE, PublicFactsFileSchema).data.facts;
  const get = (key: string) => {
    const f = facts.find((x) => x.key === key);
    if (!f || typeof f.value !== "number") throw new Error(`Public fact ${key} is missing or not a number`);
    return { value: f.value, sourceName: f.sourceName };
  };
  return buildAddons(s, programmes, records, { low: get("carrying.total.low").value, high: get("carrying.total.high").value, source: get("carrying.total.low").sourceName });
}
