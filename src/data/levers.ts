// View-model for "Commercial levers" (ADR D-33): spare capacity to sell, the price of patience, and margin after payment
// terms. Same honesty mechanism as every page: the arithmetic is in src/core, every figure on screen goes through
// `Figures`, and a test fails on any number the model did not register. Shown only: nothing here changes the rule.

import { DAYS_PER_YEAR, externalValueRM } from "@/core/costs";
import { recommendationWithChoice } from "@/core/decision";
import { expectedDemand } from "@/core/earlywarning";
import { patienceOffer, sellableWeeks, termsCostRM, type SellableWeek } from "@/core/levers";
import { recommend, type Recommendation } from "@/core/planner";
import { walkChance, type Band } from "@/core/reliability";
import { decide } from "@/core/rule";
import type { Week } from "@/core/types";
import { weekOfDate } from "@/core/weeks";
import { knownDemand, PROGRAMMES_FILE, RECORDS_FILE, stagesOf } from "./addons";
import { Figures } from "./board";
import { pctOf, type BarDatum, type ColumnDatum } from "./chart";
import { loadJsonDataset } from "./loaders";
import { CustomerRecordsFileSchema, ProgrammesFileSchema, PublicFactsFileSchema, type CustomerRecordsFile, type ProgrammesFile, type SyntheticScenario } from "./schema";
import { toPlannedWeekCapacities, toPricedRequests } from "./scenario";
import { CARRYING_FILE } from "./value";

const PERCENT = 100;
const PER_M3_DIGITS = 2;

export interface SellRow {
  week: string;
  free: string;
  placed: string;
  expected: string;
  sellable: string;
  worth: string;
  open: boolean;
}
export interface PatienceRow {
  customer: string;
  request: string;
  movedTo: string;
  atRisk: string;
  walk: string;
  fromRecord: boolean;
  offer: string;
  perM3: string;
  advantage: string;
}
export interface TermsRow {
  customer: string;
  days: string;
  margin: string;
  financing: string;
  left: string;
  eaten: string;
}
export interface LeversModel {
  title: string;
  banner: string;
  intro: string;
  sell: { summary: string; rows: SellRow[]; chart: ColumnDatum[]; method: string };
  patience: { summary: string; rows: PatienceRow[]; empty: string; method: string };
  terms: { summary: string; rows: TermsRow[]; chart: BarDatum[]; method: string };
  allowedFigures: string[];
}

const costOf = (r: Recommendation) => r.deferred.reduce((sum, d) => sum + d.valueRM, 0);

export interface PatienceOffer {
  requestId: string;
  customerId: string;
  volumeM3: number;
  movedTo: Week | null;
  atRiskRM: number;
  walk: Band & { fromRecord: boolean };
  /** How far the rule's choice beats serving this customer first; infinite when it cannot be allocated first. */
  advantageRM: number;
  offer: Band;
}

/** The price of patience (D-33) for each outside customer the rule moves out of `rec.week`. Internal projects are never offered money. */
export function patienceFor(s: SyntheticScenario, records: CustomerRecordsFile, rec: Recommendation): PatienceOffer[] {
  const weeks = toPlannedWeekCapacities(s);
  const requests = toPricedRequests(s);
  const partyOf = new Map(s.requests.map((r) => [r.id, r.partyId] as const));
  const customers = new Map(s.customers.map((c) => [c.customerId, c] as const));
  const assumed = { low: records.assumedWalkChance.low, high: records.assumedWalkChance.high };
  const recordOf = new Map(records.records.map((r) => [r.customerId, r] as const));
  const out: PatienceOffer[] = [];
  for (const d of rec.deferred) {
    const c = customers.get(partyOf.get(d.requestId) ?? "");
    if (d.side !== "external" || !c) continue; // no transfer pricing
    const r = recordOf.get(c.customerId);
    const walk = walkChance(r?.waitOffersDeclined ?? 0, r?.waitOffers ?? 0, records.confidenceZ.value, assumed);
    const atRiskRM = externalValueRM(d.volumeM3, c);
    let advantageRM = Number.POSITIVE_INFINITY;
    try {
      advantageRM = Math.max(0, costOf(recommendationWithChoice(weeks, requests, rec.week, d.requestId)) - costOf(rec));
    } catch {
      // It cannot be allocated first (it does not fit the week), so only the expected loss bounds the offer.
    }
    out.push({ requestId: d.requestId, customerId: c.customerId, volumeM3: d.volumeM3, movedTo: d.movedTo ?? null, atRiskRM, walk, advantageRM, offer: patienceOffer(walk, atRiskRM, advantageRM) });
  }
  return out;
}

/** Capacity nobody is going to ask for, per week from today: free − placed by the rule − programme demand (D-33). */
export function sellableFor(s: SyntheticScenario, programmes: ProgrammesFile): SellableWeek[] {
  const today = s.asOf ? weekOfDate(s.asOf) : s.capacity[0]!.week;
  const weeks = toPlannedWeekCapacities(s);
  const requests = toPricedRequests(s);
  const decision = decide(weeks, requests);
  const volumeOf = new Map(requests.map((r) => [r.id, r.volumeM3] as const));
  const placed = new Map<Week, number>();
  for (const p of decision.placements) if (p.servedWeek) placed.set(p.servedWeek, (placed.get(p.servedWeek) ?? 0) + (volumeOf.get(p.requestId) ?? 0));
  const expected = new Map<Week, number>();
  for (const e of expectedDemand(stagesOf(programmes), knownDemand(s, true))) expected.set(e.week, (expected.get(e.week) ?? 0) + e.expectedM3);
  return sellableWeeks(
    [...weeks]
      .sort((a, b) => a.week.localeCompare(b.week))
      .filter((w) => w.week >= today)
      .map((w) => ({ week: w.week, freeM3: Math.max(0, w.capacityM3 - w.committedM3), placedM3: placed.get(w.week) ?? 0, expectedM3: expected.get(w.week) ?? 0 })),
  );
}

export function buildLevers(s: SyntheticScenario, programmes: ProgrammesFile, records: CustomerRecordsFile, capital: { low: number; high: number; source: string }): LeversModel {
  const fig = new Figures(s.weekLabel);
  const names = new Map<string, string>([...s.projects.map((p) => [p.projectId, p.name] as const), ...s.customers.map((c) => [c.customerId, c.name] as const)]);
  const name = (id: string) => names.get(id) ?? id;
  const today = s.asOf ? weekOfDate(s.asOf) : s.capacity[0]!.week;
  const wk = (w: Week): string => (s.weekLabel || w.slice(0, 4) === today.slice(0, 4) ? fig.week(w) : `${fig.week(w)} (${fig.text(w.slice(0, 4))})`);
  const pct = (x: number) => `${fig.n(x * PERCENT)}%`;
  const rmBand = (b: Band) => (Math.round(b.low) === Math.round(b.high) ? fig.rm(b.low) : `${fig.rm(b.low)}–${fig.n(b.high)}`);
  const per = (x: number) => fig.text(x.toFixed(PER_M3_DIGITS));

  const weeks = toPlannedWeekCapacities(s);
  const requests = toPricedRequests(s);
  const customers = new Map(s.customers.map((c) => [c.customerId, c] as const));
  const unitMargins = s.customers.map((c) => c.pricePerM3RM - c.variableCostPerM3RM);
  const unitMargin = { low: Math.min(...unitMargins), high: Math.max(...unitMargins) };

  // ---- 1. Saleable spare capacity -------------------------------------------------------------------------------
  const sell = sellableFor(s, programmes);
  const sellRows: SellRow[] = sell.map((w) => ({
    week: wk(w.week),
    free: fig.m3(w.freeM3),
    placed: fig.m3(w.placedM3),
    expected: fig.m3(w.expectedM3),
    sellable: fig.m3(w.sellableM3),
    worth: w.sellableM3 > 0 ? rmBand({ low: w.sellableM3 * unitMargin.low, high: w.sellableM3 * unitMargin.high }) : "—",
    open: w.sellableM3 > 0,
  }));
  const topFree = Math.max(...sell.map((w) => w.freeM3), 1);
  const sellChart: ColumnDatum[] = sell.map((w) => {
    const kept = Math.min(w.expectedM3, Math.max(0, w.freeM3 - w.placedM3));
    return {
      key: w.week,
      label: wk(w.week),
      parts: [
        { name: "Placed by the rule", pct: pctOf(Math.min(w.placedM3, w.freeM3), topFree), tone: "muted" as const },
        { name: "Kept for programmes", pct: pctOf(kept, topFree), tone: "s1" as const },
        { name: "Sellable", pct: pctOf(w.sellableM3, topFree), tone: "s2" as const },
      ],
      value: w.sellableM3 > 0 ? fig.n(w.sellableM3) : "—",
      tip: `${wk(w.week)}: ${fig.m3(w.freeM3)} free, ${fig.m3(w.placedM3)} placed, ${fig.m3(kept)} kept for programmes, ${fig.m3(w.sellableM3)} sellable`,
    };
  });
  const openWeeks = sell.filter((w) => w.sellableM3 > 0);
  const totalSellable = openWeeks.reduce((sum, w) => sum + w.sellableM3, 0);

  // ---- 2. Rescheduling incentive ------------------------------------------------------------------------------------
  const patienceRows: PatienceRow[] = recommend(weeks, requests).flatMap((rec) =>
    patienceFor(s, records, rec).map((p) => ({
      customer: name(p.customerId),
      request: `${fig.m3(p.volumeM3)} for ${wk(rec.week)}`,
      movedTo: p.movedTo ? wk(p.movedTo) : "No week with room yet",
      atRisk: fig.rm(p.atRiskRM),
      walk: `${pct(p.walk.low)}–${pct(p.walk.high)}`,
      fromRecord: p.walk.fromRecord,
      offer: rmBand(p.offer),
      perM3: `RM${per(p.offer.low / p.volumeM3)}–${per(p.offer.high / p.volumeM3)}`,
      advantage: Number.isFinite(p.advantageRM) ? fig.rm(p.advantageRM) : "Cannot be allocated first",
    })),
  );
  const lead = patienceRows[0];

  // ---- 3. Margin after payment terms ---------------------------------------------------------------------------
  const termsRows: TermsRow[] = records.records
    .filter((r) => r.ordersPlaced > 0 && customers.has(r.customerId))
    .sort((a, b) => b.avgDaysToPay - a.avgDaysToPay)
    .map((r) => {
      const c = customers.get(r.customerId)!;
      const margin = c.pricePerM3RM - c.variableCostPerM3RM;
      const fin = { low: termsCostRM(c.pricePerM3RM, r.avgDaysToPay, capital.low, DAYS_PER_YEAR), high: termsCostRM(c.pricePerM3RM, r.avgDaysToPay, capital.high, DAYS_PER_YEAR) };
      return {
        customer: name(c.customerId),
        days: `${fig.n(r.avgDaysToPay)} days`,
        margin: `RM${per(margin)}`,
        financing: `RM${per(fin.low)}–${per(fin.high)}`,
        left: `RM${per(margin - fin.high)}–${per(margin - fin.low)}`,
        eaten: `${pct(fin.low / margin)}–${pct(fin.high / margin)}`,
      };
    });
  const slowest = termsRows[0];
  const shares = records.records
    .filter((r) => r.ordersPlaced > 0 && customers.has(r.customerId))
    .sort((a, b) => b.avgDaysToPay - a.avgDaysToPay)
    .map((r) => {
      const c = customers.get(r.customerId)!;
      const margin = c.pricePerM3RM - c.variableCostPerM3RM;
      return { r, c, low: termsCostRM(c.pricePerM3RM, r.avgDaysToPay, capital.low, DAYS_PER_YEAR) / margin, high: termsCostRM(c.pricePerM3RM, r.avgDaysToPay, capital.high, DAYS_PER_YEAR) / margin };
    });
  const topShare = Math.max(...shares.map((x) => x.high), 0);
  const termsChart: BarDatum[] = shares.map((x) => ({
    key: x.c.customerId,
    label: name(x.c.customerId),
    sub: `${fig.n(x.r.avgDaysToPay)} days`,
    fromPct: pctOf(x.low, topShare),
    pct: pctOf(x.high, topShare) - pctOf(x.low, topShare),
    tone: "s1" as const,
    value: `${pct(x.low)}–${pct(x.high)}`,
    tip: `${name(x.c.customerId)} pays in ${fig.n(x.r.avgDaysToPay)} days: financing eats ${pct(x.low)}–${pct(x.high)} of its margin`,
  }));

  return {
    title: "Commercial levers",
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.",
    intro: "Three money levers from numbers the board already has. Shown to a person; none changes what the rule allocates.",
    sell: {
      summary:
        openWeeks.length === 0
          ? "No week has capacity left once requests, build-ahead and programme demand are counted."
          : `${fig.m3(totalSellable)} unasked-for over ${fig.n(openWeeks.length)} week${openWeeks.length === 1 ? "" : "s"}: about ${rmBand({ low: totalSellable * unitMargin.low, high: totalSellable * unitMargin.high })} in margin if sold.`,
      rows: sellRows,
      chart: sellChart,
      method: `Sellable = free capacity after confirmed orders, reservations and build-ahead − what the rule places in that week (including requests moved in) − programme demand not yet ordered (early warning). Worth = sellable × the outside customers' margin, RM${per(unitMargin.low)}–${per(unitMargin.high)} per m³.`,
    },
    patience: {
      summary: lead ? `${lead.customer} waits: offer up to ${lead.offer} (${lead.perM3} per m³) and the plant is still ahead.` : "",
      rows: patienceRows,
      empty: "No outside customer is being asked to wait right now.",
      method: `Break-even offer = chance the customer walks if asked to wait (its record, or the assumed ${pct(records.assumedWalkChance.low)}–${pct(records.assumedWalkChance.high)}) × what the plant loses if it walks (order margin + account value). Never more than how far the rule's choice beats serving that customer first, so following the rule and paying the offer still costs less. A ceiling for a person to use, not a Chin Hin discount policy. Internal projects are never offered money.`,
    },
    terms: {
      summary: slowest ? `${slowest.customer} pays in ${slowest.days}: financing eats ${slowest.eaten} of its margin.` : "",
      rows: termsRows,
      chart: termsChart,
      method: `Financing cost per m³ = price × cost of capital (${pct(capital.low)}–${pct(capital.high)} a year, ${capital.source}; sources disagree) × days to pay ÷ ${fig.n(DAYS_PER_YEAR)}. Shown beside the ranking; the rule's ranking is unchanged.`,
    },
    allowedFigures: fig.all(),
  };
}

/** Server-side: read the inputs through the manifest-enforcing loader. */
export function loadLevers(s: SyntheticScenario): LeversModel {
  const programmes = loadJsonDataset(PROGRAMMES_FILE, ProgrammesFileSchema).data;
  const records = loadJsonDataset(RECORDS_FILE, CustomerRecordsFileSchema).data;
  const facts = loadJsonDataset(CARRYING_FILE, PublicFactsFileSchema).data.facts;
  const get = (key: string) => {
    const f = facts.find((x) => x.key === key);
    if (!f || typeof f.value !== "number") throw new Error(`Public fact ${key} is missing or not a number`);
    return f;
  };
  const low = get("carrying.component.capital.low");
  const high = get("carrying.component.capital.high");
  return buildLevers(s, programmes, records, { low: low.value as number, high: high.value as number, source: [low.sourceName, high.sourceName].map((n) => n.replace(/\s*\(.*\)$/, "")).join("; ") });
}
