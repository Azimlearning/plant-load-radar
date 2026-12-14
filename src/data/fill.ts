// View-model for "Line utilisation" (ADR D-38): the new line's utilisation and payback, Supply Assurance contracts, and
// who to offer idle weeks to. Same honesty mechanism as every page: arithmetic in src/core, every figure on screen
// goes through `Figures`, and a test fails on any number the model did not register.

import { assuranceQuote } from "@/core/assurance";
import { weekBalances } from "@/core/planner";
import { walkChance } from "@/core/reliability";
import { lineEconomics, valuePerPointRM } from "@/core/utilisation";
import { weekOfDate } from "@/core/weeks";
import { PROGRAMMES_FILE, RECORDS_FILE } from "./addons";
import { ASSURANCE_REFUSAL_TEXT, contractWeeks } from "./assurance";
import { Figures } from "./board";
import { pctOf, type BarDatum, type ColumnDatum } from "./chart";
import { earliestReservableWeek } from "./calloffs";
import { sellableFor } from "./levers";
import { loadJsonDataset } from "./loaders";
import { AssuranceTermsFileSchema, CustomerRecordsFileSchema, ProgrammesFileSchema, PublicFactsFileSchema, type AssuranceContract, type AssuranceTermsFile, type CustomerRecordsFile, type ProgrammesFile, type PublicFact, type SyntheticScenario } from "./schema";
import { toPricedRequests, toWeekCapacities } from "./scenario";
import { todayCostBaseRM } from "./value";

export const ASSURANCE_TERMS_FILE = "synthetic/assurance-terms.json";
const CAPACITY_FILE = "public/chinhin-capacity-statements.json";
const RAMPUP_FILE = "public/kota-tinggi-rampup.json";
const PERCENT = 100;
const MILLION = 1_000_000;
const OFFER_ROUND_M3 = 50;
const OFFER_TO = 3;
const ROUND_RM = 1_000;
const k = (x: number) => Math.round(x / ROUND_RM) * ROUND_RM;

export interface LineStep {
  pct: number;
  label: string;
  volume: string;
  contribution: string;
  payback: string;
  shortfall: string;
}
export interface FactView {
  label: string;
  value: string;
  source: string;
  url: string;
}
export interface ContractRow {
  customer: string;
  weeks: string;
  perWeek: string;
  volume: string;
  orderValue: string;
  deposit: string;
  credit: string;
  signedBy: string;
}
export interface CommitRow {
  week: string;
  capacity: string;
  firm: string;
  assured: string;
  waiting: string;
  open: string;
}
export interface OfferView {
  customer: string;
  why: string;
  /** The same record as two short chips (UI makeover). */
  took: string;
  pays: string;
  draft: string;
}
export interface FillModel {
  title: string;
  banner: string;
  intro: string;
  line: { facts: FactView[]; steps: LineStep[]; startIndex: number; planPct: string; headline: string; compare: string; method: string; hero: { idle: string; today: string; times: string; todayPct: number; perPoint: string; ramp: string } };
  assure: {
    how: string[];
    customerOptions: { value: string; label: string }[];
    weekOptions: { value: string; label: string }[];
    weeksOptions: { value: string; label: string }[];
    error: string | null;
    signed: boolean;
    rows: ContractRow[];
    deposits: string;
    commit: CommitRow[];
    commitChart: ColumnDatum[];
    terms: { title: string; text: string }[];
    note: string;
  };
  offers: { summary: string; weeks: { week: string; sellable: string; worth: string }[]; bars: BarDatum[]; rows: OfferView[]; cash: string | null; empty: string; note: string };
  allowedFigures: string[];
}

const num = (f: PublicFact): number => {
  if (typeof f.value !== "number") throw new Error(`Public fact ${f.key} is not a number`);
  return f.value;
};

export function buildFill(
  s: SyntheticScenario,
  inputs: { facts: readonly PublicFact[]; terms: AssuranceTermsFile; programmes: ProgrammesFile; records: CustomerRecordsFile; todayCostRM: number },
  mine: readonly AssuranceContract[],
  params: { error?: string; ok?: boolean },
): FillModel {
  const fig = new Figures(s.weekLabel);
  const fact = (key: string): PublicFact => {
    const f = inputs.facts.find((x) => x.key === key);
    if (!f) throw new Error(`Public fact ${key} is missing`);
    return f;
  };
  const pct = (x: number) => `${fig.n(x * PERCENT)}%`;
  const names = new Map(s.customers.map((c) => [c.customerId, c.name] as const));
  const margin = s.customers.reduce((t, c) => t + c.pricePerM3RM - c.variableCostPerM3RM, 0) / s.customers.length;

  // ---- 1. The new line ------------------------------------------------------------------------------------------
  const added = fact("chinhin.aac.capacity.third_plant_addition_m3_year");
  const existing = fact("chinhin.aac.capacity.existing_m3_year");
  const capex = fact("chinhin.aac.third_plant.capex_rm_million");
  const ktAdded = fact("kotatinggi.capacity_added_m3_year");
  const ktOct = fact("kotatinggi.utilisation_2018_10");
  const ktPlan = fact("kotatinggi.utilisation_plan_fy2019");
  const ktJan = fact("kotatinggi.utilisation_2020_01");
  const cap = num(added);
  const capexRM = num(capex) * MILLION;
  const plan = num(ktPlan);
  const precedent = num(ktJan);
  const planEcon = lineEconomics(cap, plan, margin, capexRM);
  const step = inputs.terms.utilisationSteps.value;
  const steps: LineStep[] = [];
  for (let p = 0; p <= PERCENT; p += step) {
    const e = lineEconomics(cap, p / PERCENT, margin, capexRM);
    steps.push({
      pct: p,
      label: `${fig.n(p)}%`,
      volume: fig.m3(e.volumeM3),
      contribution: fig.rm(k(e.contributionRM)),
      payback: e.paybackYears === null ? "never" : `${fig.dec(e.paybackYears, 1)} years`,
      shortfall: fig.rm(k(Math.max(0, planEcon.contributionRM - e.contributionRM))),
    });
  }
  const gap = planEcon.contributionRM - lineEconomics(cap, precedent, margin, capexRM).contributionRM;
  const src = (f: PublicFact): string => fig.text(f.sourceName);
  const line = {
    facts: [
      { label: fig.text(existing.label), value: `${fig.n(num(existing))} m³ a year`, source: src(existing), url: existing.sourceUrl },
      { label: fig.text(added.label), value: `${fig.n(cap)} m³ a year`, source: src(added), url: added.sourceUrl },
      { label: fig.text(capex.label), value: `RM${fig.n(num(capex))} million`, source: src(capex), url: capex.sourceUrl },
      { label: fig.text(ktAdded.label), value: `${fig.n(num(ktAdded))} m³ a year`, source: src(ktAdded), url: ktAdded.sourceUrl },
      { label: fig.text(ktOct.label), value: pct(num(ktOct)), source: src(ktOct), url: ktOct.sourceUrl },
      { label: fig.text(ktPlan.label), value: pct(plan), source: src(ktPlan), url: ktPlan.sourceUrl },
      { label: fig.text(ktJan.label), value: pct(precedent), source: src(ktJan), url: ktJan.sourceUrl },
    ],
    steps,
    startIndex: Math.round((precedent * PERCENT) / step),
    planPct: pct(plan),
    headline: `Each utilisation point on the new line is worth about ${fig.rm(k(valuePerPointRM(cap, margin)))} a year. Running it at ${pct(precedent)}, as the last new line did, instead of the ${pct(plan)} planned for that line, leaves about ${fig.rm(k(gap))} a year on the table.`,
    hero: {
      idle: `≈ ${fig.rm(k(gap))}`,
      today: `≈ ${fig.rm(k(inputs.todayCostRM))}`,
      times: `${fig.n(Math.round(gap / Math.max(1, inputs.todayCostRM)))}×`,
      todayPct: pctOf(inputs.todayCostRM, gap),
      perPoint: `${fig.rm(k(valuePerPointRM(cap, margin)))} a year`,
      ramp: `${pct(precedent)} used vs ${pct(plan)} planned`,
    },
    compare: `For scale: today's arrangement (cash tied up in excess stock, lost outside margin and project delay together) costs about ${fig.rm(k(inputs.todayCostRM))} a year in the worked example on "Cost of current process". The idle line is the bigger number.`,
    method: `Contribution = new-line capacity × utilisation × margin per m³ (about ${fig.rm(margin)}, the average of the demo's outside customers: illustrative: below public retail prices, and no ex-factory price is public). Payback = investment ÷ contribution, before fixed costs and tax, so it flatters every case equally. Capacity, investment and the Kota Tinggi ramp-up are public and cited; the Kota Tinggi figures are a precedent, not a forecast.`,
  };

  // ---- 2. Supply Assurance contracts -------------------------------------------------------------------------
  const earliest = earliestReservableWeek(s);
  const balances = weekBalances(toWeekCapacities(s), toPricedRequests(s));
  const depositShare = inputs.terms.depositShare.value;
  const creditPerM3 = inputs.terms.creditPerM3RM.value;
  const priceOf = (id: string) => s.customers.find((c) => c.customerId === id)?.pricePerM3RM ?? 0;
  let deposits = 0;
  const rows: ContractRow[] = mine.map((c) => {
    const q = assuranceQuote({ weeks: c.weeks, m3PerWeek: c.m3PerWeek, pricePerM3RM: priceOf(c.customerId), depositShare, creditPerM3RM: creditPerM3 });
    deposits += q.depositRM;
    const covered = contractWeeks(s, c.startWeek, c.weeks);
    return {
      customer: names.get(c.customerId) ?? c.customerId,
      weeks: covered.length > 1 ? `${fig.week(covered[0]!)} to ${fig.week(covered.at(-1)!)}` : fig.week(c.startWeek),
      perWeek: fig.m3(c.m3PerWeek),
      volume: fig.m3(q.volumeM3),
      orderValue: fig.rm(q.orderValueRM),
      deposit: fig.rm(q.depositRM),
      credit: `${fig.rm(q.creditPerWeekRM)} a missed week`,
      signedBy: c.signedBy,
    };
  });
  const today = s.asOf ? weekOfDate(s.asOf) : s.capacity[0]!.week;
  const weekCaps = toWeekCapacities(s);
  const assuredIn = (w: string) => (s.assured ?? []).filter((a) => a.week === w).reduce((t, a) => t + a.m3, 0);
  const commit: CommitRow[] = weekCaps
    .filter((w) => w.week >= today)
    .sort((a, b) => a.week.localeCompare(b.week))
    .map((w) => ({
      week: fig.week(w.week),
      capacity: fig.m3(w.capacityM3),
      firm: fig.m3(w.committedM3 - assuredIn(w.week)),
      assured: fig.m3(assuredIn(w.week)),
      waiting: fig.m3(s.requests.filter((r) => r.week === w.week).reduce((t, r) => t + r.volumeM3, 0)),
      open: fig.m3(Math.max(0, w.capacityM3 - w.committedM3)),
    }));
  const commitTop = Math.max(...weekCaps.filter((w) => w.week >= today).map((w) => w.capacityM3), 1);
  const commitChart: ColumnDatum[] = weekCaps
    .filter((w) => w.week >= today)
    .sort((a, b) => a.week.localeCompare(b.week))
    .map((w) => {
      const assured = assuredIn(w.week);
      const firm = w.committedM3 - assured;
      const open = Math.max(0, w.capacityM3 - w.committedM3);
      return {
        key: w.week,
        label: fig.week(w.week),
        sub: `${fig.m3(open)} open`,
        parts: [
          { name: "Confirmed and reserved", pct: pctOf(firm, commitTop), tone: "s1" as const },
          { name: "Under contract", pct: pctOf(assured, commitTop), tone: "good" as const },
        ],
        markerPct: pctOf(w.capacityM3, commitTop),
        value: fig.n(w.capacityM3),
        tip: `${fig.week(w.week)}: ${fig.m3(firm)} confirmed and reserved, ${fig.m3(assured)} under contract, ${fig.m3(open)} not yet committed, of ${fig.m3(w.capacityM3)}`,
        strong: false,
      };
    });
  const maxWeeks = inputs.terms.maxWeeks.value;
  const assure = {
    how: [
      `An outside customer commits a volume every week for up to ${fig.n(maxWeeks)} weeks, starting at least as far ahead as a reserved slot, so a contract never takes a week that is already short.`,
      `It pays ${pct(depositShare)} of the order value up front, credited back against deliveries. If the plant misses a guaranteed week it owes ${fig.rm(creditPerM3)} per m³ it missed, set at what hauling from the sister plant would cost, so the plant never promises more than its own fallback.`,
      "The committed volume is held like a reserved slot: it comes off free capacity on every page, and the rule never takes it back. No rule changes.",
      "Outside customers only. Internal projects are never charged, so there is no transfer price.",
    ],
    customerOptions: s.customers.map((c) => ({ value: c.customerId, label: c.name })),
    weekOptions: earliest ? balances.filter((b) => b.week >= earliest).map((b) => ({ value: b.week, label: `${fig.week(b.week)} (${fig.m3(Math.max(0, b.spareM3))} available)` })) : [],
    weeksOptions: Array.from({ length: maxWeeks }, (_, i) => ({ value: String(i + 1), label: i === 0 ? "1 week" : `${fig.n(i + 1)} weeks` })),
    error: params.error ? ((ASSURANCE_REFUSAL_TEXT as Record<string, string>)[params.error] ?? ASSURANCE_REFUSAL_TEXT.unknown) : null,
    signed: params.ok === true,
    rows,
    deposits: fig.rm(deposits),
    commit,
    commitChart,
    terms: [
      { title: "Commit", text: `m³ a week, for up to ${fig.n(maxWeeks)} weeks, booked ahead` },
      { title: "Deposit", text: `${pct(depositShare)} up front, credited to deliveries: cash before production` },
      { title: "Guarantee", text: `held like a reserved slot; ${fig.rm(creditPerM3)} per m³ credit if the plant misses` },
    ],
    note: "A typed name is not a login. Nothing is sent: a signed contract is this browser's demo state, and every figure is recomputed from the dataset, never taken from the form.",
  };

  // ---- 3. Target customers for idle capacity ---------------------------------------------------------------------
  const sell = sellableFor(s, inputs.programmes).filter((w) => w.sellableM3 > 0);
  const offerable = earliest ? sell.filter((w) => w.week >= earliest) : [];
  const offerRun: typeof offerable = [];
  const planWeeks = s.capacity.map((c) => c.week).sort();
  for (const w of offerable) {
    const prev = offerRun.at(-1);
    if (prev && planWeeks.indexOf(w.week) !== planWeeks.indexOf(prev.week) + 1) break;
    offerRun.push(w);
  }
  const assumedWalk = { low: inputs.records.assumedWalkChance.low, high: inputs.records.assumedWalkChance.high };
  const walkHigh = (r: CustomerRecordsFile["records"][number]) => walkChance(r.waitOffersDeclined, r.waitOffers, inputs.records.confidenceZ.value, assumedWalk).high;
  const ranked = inputs.records.records
    .filter((r) => names.has(r.customerId) && r.waitOffers > 0)
    .sort((a, b) => walkHigh(a) - walkHigh(b) || a.avgDaysToPay - b.avgDaysToPay)
    .slice(0, OFFER_TO);
  const minSpare = offerRun.length ? Math.min(...offerRun.map((w) => w.sellableM3)) : 0;
  const perWeek = Math.floor(minSpare / Math.max(1, ranked.length) / OFFER_ROUND_M3) * OFFER_ROUND_M3;
  const offerRows: OfferView[] =
    offerRun.length && perWeek > 0
      ? ranked.map((r) => {
          const name = names.get(r.customerId)!;
          const runText = offerRun.length > 1 ? `${fig.n(offerRun.length)} weeks from ${fig.week(offerRun[0]!.week)}` : `${fig.week(offerRun[0]!.week)}`;
          return {
            customer: name,
            why: `Took ${fig.n(r.waitOffers - r.waitOffersDeclined)} of ${fig.n(r.waitOffers)} deferral offers; pays in ${fig.n(r.avgDaysToPay)} days on average.`,
            took: `took ${fig.n(r.waitOffers - r.waitOffersDeclined)} of ${fig.n(r.waitOffers)} deferral offers`,
            pays: `pays in ${fig.n(r.avgDaysToPay)} days`,
            draft: `Hello, this is ${s.plant.name}. We can guarantee you ${fig.m3(perWeek)} a week for ${runText}. A deposit of ${pct(depositShare)} of the order, credited against your deliveries, holds it; if we miss a guaranteed week we credit you ${fig.rm(creditPerM3)} per m³. Reply to confirm and we will send the contract.`,
          };
        })
      : [];
  // If every drafted offer is accepted: the deposits held before a block is made (ADR D-38's terms, illustrative).
  const depositCash = offerRows.length
    ? ranked.reduce((t, r) => t + assuranceQuote({ weeks: offerRun.length, m3PerWeek: perWeek, pricePerM3RM: priceOf(r.customerId), depositShare, creditPerM3RM: creditPerM3 }).depositRM, 0)
    : 0;
  const totalSell = sell.reduce((t, w) => t + w.sellableM3, 0);
  const offers = {
    summary: `${fig.m3(totalSell)} over the plan is capacity nobody is going to ask for: available after confirmed orders, reservations, contracts, the rule's placements and programme demand.`,
    weeks: sell.map((w) => ({ week: fig.week(w.week), sellable: fig.m3(w.sellableM3), worth: fig.rm(w.sellableM3 * margin) })),
    bars: sell.map((w) => ({ key: w.week, label: fig.week(w.week), sub: `${fig.rm(w.sellableM3 * margin)} margin if sold`, pct: pctOf(w.sellableM3, Math.max(...sell.map((x) => x.sellableM3), 1)), tone: "s2" as const, value: fig.m3(w.sellableM3), tip: `${fig.week(w.week)}: ${fig.m3(w.sellableM3)} nobody is asking for, ${fig.rm(w.sellableM3 * margin)} margin if sold` })),
    rows: offerRows,
    cash: depositCash > 0 ? `If all ${fig.n(offerRows.length)} accept: ${fig.rm(depositCash)} of deposits in the bank before a single block is made, and ${fig.m3(perWeek * offerRun.length * offerRows.length)} of the new line's idle capacity sold. Illustrative terms.` : null,
    empty: "No run of idle weeks far enough ahead to offer a contract.",
    note: `Ranked by how surely each customer stays when asked to wait (the top of its walk-away range, so a long record beats a short perfect one), then how fast it pays (synthetic records). The spare is shared between the top ${fig.n(OFFER_TO)} in steps of ${fig.m3(OFFER_ROUND_M3)}. Drafts only: a person edits and sends them; nothing is sent from here.`,
  };

  return {
    title: "Line utilisation",
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every ringgit is illustrative unless a source is shown. This is not Chin Hin data.",
    intro: `An idle new line costs ${line.hero.idle} a year: ${line.hero.times} what current shortfall weeks cost.`,
    line,
    assure,
    offers,
    allowedFigures: fig.all(),
  };
}

/** Server-side: read the public facts, the illustrative terms and the synthetic records through the manifest-enforcing loader. */
export function loadFill(s: SyntheticScenario, mine: readonly AssuranceContract[], params: { error?: string; ok?: boolean }): FillModel {
  return buildFill(
    s,
    {
      facts: [...loadJsonDataset(CAPACITY_FILE, PublicFactsFileSchema).data.facts, ...loadJsonDataset(RAMPUP_FILE, PublicFactsFileSchema).data.facts],
      terms: loadJsonDataset(ASSURANCE_TERMS_FILE, AssuranceTermsFileSchema).data,
      programmes: loadJsonDataset(PROGRAMMES_FILE, ProgrammesFileSchema).data,
      records: loadJsonDataset(RECORDS_FILE, CustomerRecordsFileSchema).data,
      todayCostRM: todayCostBaseRM(),
    },
    mine,
    params,
  );
}
