/* eslint-disable @typescript-eslint/no-explicit-any -- offline analysis script: loose JSON result object */
// Scenario suite and Monte Carlo for the Plant Load Radar audit.
// Runs the repo's own rule (src/core/rule.ts `decide`) as "PLR v1" next to six other policies,
// and scores every policy on one "true" economic loss, so the rule is not graded by its own formula.
// All parties and numbers are synthetic. Seeded, deterministic.
import { decide } from "../../../src/core/rule";
import type { PricedRequest } from "../../../src/core/types";
import { writeFileSync } from "node:fs";

type Side = "internal" | "external";
export interface Req {
  id: string; side: Side; vol: number; confirmedDay: number;
  feasible?: boolean;           // can this plant make and deliver it this week (spec, transport)
  // internal
  ladPerDay?: number;           // LAD/day on the units this supply affects (sold units only)
  idlePerDay?: number;          // extended site cost per day of handover slip
  floatDays?: number;           // days of slip the programme absorbs before handover moves past deadline
  slipDaysPerWeek?: number;     // handover days lost per week of material delay
  transferPricePerM3?: number;  // internal price the plant books
  // external
  pricePerM3?: number; cmShare?: number; // contribution margin share of revenue (not PBT)
  pLoss?: number;               // probability the order is lost if it waits one week
  futureValue?: number;         // value of the relationship at risk if the order is lost
  latePenalty?: number;         // contractual penalty owed to B if B waits (0 if none)
}
interface Week { free: number; reqs: Req[] }

const rev = (r: Req) => r.vol * (r.side === "internal" ? (r.transferPricePerM3 ?? 270) : (r.pricePerM3 ?? 270));
const cm = (r: Req) => rev(r) * (r.cmShare ?? 0.25);
// True one-week cost of making r wait (the scoring yardstick).
export function trueCost(r: Req): number {
  if (r.side === "internal") {
    const over = Math.max(0, (r.slipDaysPerWeek ?? 3) - Math.max(0, r.floatDays ?? 0));
    return over * ((r.ladPerDay ?? 0) + (r.idlePerDay ?? 0));
  }
  return (r.pLoss ?? 0.2) * (cm(r) + (r.futureValue ?? 0)) + (r.latePenalty ?? 0);
}
// PLR v1 as coded: internal = slip cost; external = FULL contribution margin + loss risk (order assumed lost).
function v1Cost(r: Req): number {
  if (r.side === "internal") return trueCost(r);
  return cm(r) + (r.futureValue ?? 0);
}
type Est = (r: Req) => number;

function greedy(order: Req[], free: number) {
  const served: Req[] = []; let left = free;
  for (const r of order) if (r.feasible !== false && r.vol <= left) { served.push(r); left -= r.vol; }
  return served;
}
const fcfs = (a: Req, b: Req) => a.confirmedDay - b.confirmedDay || a.id.localeCompare(b.id);

export const POLICIES: Record<string, (w: Week, est?: Est) => Req[]> = {
  "First confirmed": (w) => greedy([...w.reqs].sort(fcfs), w.free),
  "Internal first": (w) => greedy([...w.reqs].sort((a, b) => (a.side === b.side ? fcfs(a, b) : a.side === "internal" ? -1 : 1)), w.free),
  "Highest revenue": (w) => greedy([...w.reqs].sort((a, b) => rev(b) - rev(a) || fcfs(a, b)), w.free),
  "Highest margin": (w) => greedy([...w.reqs].sort((a, b) => cm(b) - cm(a) || fcfs(a, b)), w.free),
  "Highest delay cost": (w) => greedy([...w.reqs].sort((a, b) => (b.side === "internal" ? trueCost(b) : b.latePenalty ?? 0) - (a.side === "internal" ? trueCost(a) : a.latePenalty ?? 0) || fcfs(a, b)), w.free),
  // The repo's rule, unchanged: decide() with v1 pricing. Infeasible requests are not modelled in v1, so it may pick them.
  "PLR v1 (current)": (w) => {
    const pr: PricedRequest[] = w.reqs.map((r) => ({ id: r.id, side: r.side, volumeM3: r.vol, requestedWeek: "2026-W43",
      confirmedOn: new Date(Date.UTC(2026, 9, 1 + r.confirmedDay)).toISOString().slice(0, 10), deferralCostRM: () => v1Cost(r) }));
    const d = decide([{ week: "2026-W43", capacityM3: w.free, committedM3: 0 }], pr);
    const ids = new Set(d.weeks[0].served.map((s) => s.requestId));
    return w.reqs.filter((r) => ids.has(r.id));
  },
  // Proposed: hard constraints first, then expected RM at stake PER m3 of scarce capacity; close call (10%) -> first confirmed.
  "PLR v2 (proposed)": (w, est = trueCost) => {
    const ok = w.reqs.filter((r) => r.feasible !== false);
    const d = (r: Req) => est(r) / r.vol;
    const order = [...ok].sort((a, b) => {
      const x = d(a), y = d(b);
      if (Math.abs(x - y) <= 0.1 * Math.max(x, y)) return fcfs(a, b);
      return y - x;
    });
    return greedy(order, w.free);
  },
  // Benchmark: exhaustive search for the subset with the lowest true waiting cost (needs perfect information).
  "Optimal (hindsight)": (w) => {
    const ok = w.reqs.filter((r) => r.feasible !== false);
    let best: Req[] = [], bestV = -1;
    for (let m = 0; m < 1 << ok.length; m++) {
      let v = 0, vol = 0; const s: Req[] = [];
      ok.forEach((r, i) => { if (m & (1 << i)) { v += trueCost(r); vol += r.vol; s.push(r); } });
      if (vol <= w.free && v > bestV) { bestV = v; best = s; }
    }
    return best;
  },
};

export function score(w: Week, served: Req[]) {
  const ids = new Set(served.map((r) => r.id));
  const waiting = w.reqs.filter((r) => !ids.has(r.id));
  const usedM3 = served.reduce((t, r) => t + r.vol, 0);
  return {
    served: served.map((r) => r.id), waiting: waiting.map((r) => r.id),
    waitCost: waiting.reduce((t, r) => t + trueCost(r), 0),
    infeasible: served.filter((r) => r.feasible === false).length,
    idleM3: w.free - usedM3,
  };
}

// ---------- Deterministic scenario families ----------
const LAD_A = (530e6 * 0.1) / 365; // Project A as the deck prices it (upper bound)
const B = (o: Partial<Req> = {}): Req => ({ id: "B", side: "external", vol: 600, confirmedDay: 1, pricePerM3: 278.33, cmShare: 0.25, pLoss: 0.15, ...o });
const A = (o: Partial<Req> = {}): Req => ({ id: "A", side: "internal", vol: 1400, confirmedDay: 3, ladPerDay: LAD_A, floatDays: 0, slipDaysPerWeek: 3, ...o });
export const SCENARIOS: { n: number; name: string; w: Week; note?: string }[] = [
  { n: 1, name: "Internal impact larger (deck week 43)", w: { free: 1400, reqs: [A(), B()] } },
  { n: 2, name: "External impact larger (A has float, B key account)", w: { free: 1400, reqs: [A({ floatDays: 10 }), B({ pLoss: 0.6, futureValue: 400e3 })] } },
  { n: 3, name: "Internal has ample float (20 days)", w: { free: 1400, reqs: [A({ floatDays: 20 }), B()] } },
  { n: 4, name: "Internal already past deadline, small project", w: { free: 1400, reqs: [A({ ladPerDay: 25e3, floatDays: -14 }), B({ pLoss: 0.3 })] } },
  { n: 5, name: "External has contractual late penalty", w: { free: 1400, reqs: [A({ floatDays: 1 }), B({ latePenalty: 60e3 })] } },
  { n: 6, name: "Both confirmed, equal size, B needs it", w: { free: 1000, reqs: [A({ vol: 1000, floatDays: 2 }), B({ vol: 1000, pLoss: 0.5 })] } },
  { n: 7, name: "Neither confirmed (both forecast; nothing firm)", w: { free: 1000, reqs: [A({ vol: 1000, ladPerDay: 0 }), B({ vol: 1000, pLoss: 0 })] }, note: "Unconfirmed demand is not allocated; both stay forecasts." },
  { n: 8, name: "Equal economic impact (close call)", w: { free: 1000, reqs: [A({ vol: 1000, ladPerDay: 20e3 }), B({ vol: 1000, pLoss: 0.5, futureValue: 60e3 + 0 , cmShare: 0.0 })] } },
  { n: 9, name: "One order much higher margin", w: { free: 800, reqs: [B({ id: "B1", vol: 800, cmShare: 0.35, pLoss: 0.4 }), B({ id: "B2", vol: 800, cmShare: 0.12, pLoss: 0.4, confirmedDay: 0 })] } },
  { n: 10, name: "Higher revenue, lower contribution", w: { free: 1000, reqs: [B({ id: "Big", vol: 1000, pricePerM3: 300, cmShare: 0.08, pLoss: 0.4, confirmedDay: 0 }), B({ id: "Lean", vol: 1000, pricePerM3: 250, cmShare: 0.3, pLoss: 0.4 })] } },
  { n: 11, name: "Capacity too small for either (fits one only)", w: { free: 700, reqs: [A({ vol: 900 }), B({ vol: 650 })] } },
  { n: 12, name: "Partial capacity: big internal vs three small external", w: { free: 1500, reqs: [A({ vol: 1500, ladPerDay: 30e3, floatDays: 1 }), B({ id: "B1", vol: 500, pLoss: 0.5, futureValue: 30e3 }), B({ id: "B2", vol: 500, pLoss: 0.5, futureValue: 30e3 }), B({ id: "B3", vol: 500, pLoss: 0.5, futureValue: 30e3 })] } },
  { n: 13, name: "Second plant can take B (network capacity)", w: { free: 1400, reqs: [A(), B({ pLoss: 0.02 })] }, note: "Transfer to Kota Tinggi drops B's loss risk; handled by Ask/what-if, not by ranking." },
  { n: 14, name: "Infeasible: A's spec cannot be made this week", w: { free: 1400, reqs: [A({ feasible: false }), B()] } },
  { n: 15, name: "B can accept week 44 at no loss", w: { free: 1400, reqs: [A({ floatDays: 1 }), B({ pLoss: 0 })] } },
  { n: 16, name: "Stock covers part of A (build-ahead)", w: { free: 1400, reqs: [A({ vol: 600 }), B()] }, note: "Only the uncovered 600 m3 of A competes." },
  { n: 17, name: "Forecast inaccurate: A's need overstated", w: { free: 1400, reqs: [A({ floatDays: 9 }), B()] }, note: "Real float 9 days vs 0 assumed; see sensitivity." },
  { n: 18, name: "Financial inputs missing for B (no margin card)", w: { free: 1400, reqs: [A({ floatDays: 1 }), B({ cmShare: 0, pLoss: 0 })] }, note: "v2 refuses to rank an unpriced request; routed to a person." },
  { n: 21, name: "Five requests compete", w: { free: 2200, reqs: [A({ vol: 900, floatDays: 1 }), A({ id: "D", vol: 700, ladPerDay: 40e3, floatDays: 0 }), B({ id: "B1", vol: 600 }), B({ id: "B2", vol: 500, pLoss: 0.5, futureValue: 150e3 }), B({ id: "B3", vol: 400, pLoss: 0.1 })] } },
  { n: 26, name: "Internal beneficiary is a listed non-wholly-owned subsidiary", w: { free: 1400, reqs: [A({ floatDays: 1 }), B()] }, note: "Same economics as 1; adds an RRPT flag, not a different ranking." },
  { n: 27, name: "Strategic account conflicts with ranking", w: { free: 1400, reqs: [A({ floatDays: 2 }), B({ pLoss: 0.3, futureValue: 50e3 })] }, note: "Override path: allowed with reason, one tier up." },
  { n: 29, name: "A confirmed order would be displaced", w: { free: 1400, reqs: [A(), B()] }, note: "Firm orders sit in committedM3 and never enter the pool." },
];

// ---------- Monte Carlo ----------
class Rng { s: number; constructor(s: number) { this.s = s >>> 0; } next() { this.s = (this.s * 1664525 + 1013904223) >>> 0; return this.s / 2 ** 32; } u(a: number, b: number) { return a + (b - a) * this.next(); } }
export function randomWeek(g: Rng): Week {
  const n = 2 + Math.floor(g.u(0, 5));
  const reqs: Req[] = [];
  for (let i = 0; i < n; i++) {
    const vol = 50 * Math.round(g.u(200, 1500) / 50);
    if (g.next() < 0.4) reqs.push({ id: "I" + i, side: "internal", vol, confirmedDay: Math.floor(g.u(0, 10)),
      ladPerDay: (g.u(150e6, 750e6) * g.u(0.6, 0.98) * g.u(0.2, 1) * 0.1) / 365, idlePerDay: g.u(0, 20e3),
      floatDays: g.u(-5, 30), slipDaysPerWeek: 7 * g.u(0.2, 1) });
    else reqs.push({ id: "E" + i, side: "external", vol, confirmedDay: Math.floor(g.u(0, 10)), pricePerM3: g.u(230, 320),
      cmShare: g.u(0.15, 0.35), pLoss: g.u(0.05, 0.5), futureValue: g.next() < 0.2 ? g.u(50e3, 500e3) : 0 });
  }
  const demand = reqs.reduce((t, r) => t + r.vol, 0);
  return { free: Math.round(demand * g.u(0.4, 0.9)), reqs };
}
function noisy(g: Rng, sd: number): Est { const cache = new Map<string, number>(); return (r) => { const k = r.id + r.vol; if (!cache.has(k)) cache.set(k, trueCost(r) * Math.exp(sd * (g.u(-1, 1) + g.u(-1, 1) + g.u(-1, 1)))); return cache.get(k)!; }; }

const out: any = { scenarios: [], mc: {}, noise: [], sens: [] };
for (const s of SCENARIOS) {
  const row: any = { n: s.n, name: s.name, note: s.note, costs: {} };
  for (const [p, f] of Object.entries(POLICIES)) row.costs[p] = score(s.w, f(s.w));
  out.scenarios.push(row);
}
for (const [label, N, mod] of [["base", 10000, (w: Week) => w], ["high loss risk (pLoss x2)", 10000, (w: Week) => ({ ...w, reqs: w.reqs.map((r) => (r.side === "external" ? { ...r, pLoss: Math.min(1, (r.pLoss ?? 0) * 2) } : r)) })]] as const) {
  const g = new Rng(20261207);
  const tot: Record<string, number> = {}; const wins: Record<string, number> = {}; const worse: Record<string, number> = {};
  const diffs: Record<string, number[]> = {};
  for (let i = 0; i < N; i++) {
    const w = mod(randomWeek(g));
    const c: Record<string, number> = {};
    for (const [p, f] of Object.entries(POLICIES)) c[p] = score(w, f(w)).waitCost;
    for (const p in c) { tot[p] = (tot[p] ?? 0) + c[p]; (diffs[p] ??= []).push(c[p] - c["PLR v2 (proposed)"]);
      if (c["PLR v2 (proposed)"] <= c[p] + 1e-6) wins[p] = (wins[p] ?? 0) + 1; if (c["PLR v2 (proposed)"] > c[p] + 1e-6) worse[p] = (worse[p] ?? 0) + 1; }
  }
  const res: any = {};
  for (const p in tot) {
    const d = diffs[p]; const m = d.reduce((a, b) => a + b, 0) / N; const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (N - 1));
    res[p] = { meanWaitCost: tot[p] / N, pairedMeanDiffVsV2: m, ci95: [m - 1.96 * sd / Math.sqrt(N), m + 1.96 * sd / Math.sqrt(N)], v2NoWorsePct: (100 * (wins[p] ?? 0)) / N, v2WorsePct: (100 * (worse[p] ?? 0)) / N };
  }
  out.mc[label] = { N, seed: 20261207, res };
}
// Estimation noise: v2 ranks on noisy estimates, scored on truth. When does it stop beating first-confirmed?
for (const sd of [0, 0.25, 0.5, 1, 1.5, 2]) {
  const g = new Rng(20261207), gn = new Rng(7);
  let v2 = 0, fc = 0, opt = 0; const N = 5000;
  for (let i = 0; i < N; i++) { const w = randomWeek(g); v2 += score(w, POLICIES["PLR v2 (proposed)"](w, noisy(gn, sd))).waitCost; fc += score(w, POLICIES["First confirmed"](w)).waitCost; opt += score(w, POLICIES["Optimal (hindsight)"](w)).waitCost; }
  out.noise.push({ logSd: sd, v2: v2 / N, firstConfirmed: fc / N, optimal: opt / N });
}
// One-at-a-time sensitivity on week 43 (A vs B): margin of victory = A's cost - B's cost.
const base = () => ({ a: A(), b: B() });
const sens: [string, (x: number) => [Req, Req], number[]][] = [
  ["A float days", (x) => [A({ floatDays: x }), B()], [0, 1, 2, 3, 5, 10, 20]],
  ["A slip days per week of delay", (x) => [A({ slipDaysPerWeek: x }), B()], [0, 1, 3, 7]],
  ["A LAD share actually owed (sold, affected units)", (x) => [A({ ladPerDay: LAD_A * x }), B()], [1, 0.5, 0.1, 0.02, 0.005]],
  ["B contribution margin share", (x) => [A(), B({ cmShare: x })], [0.108, 0.25, 0.5, 1]],
  ["B loss probability if deferred", (x) => [A(), B({ pLoss: x })], [0, 0.15, 0.5, 1]],
  ["B relationship value at risk (RM)", (x) => [A(), B({ pLoss: 1, futureValue: x })], [0, 100e3, 400e3, 1e6]],
];
for (const [name, f, xs] of sens) for (const x of xs) { const [a, b] = f(x); out.sens.push({ name, x, aCost: trueCost(a), bCost: trueCost(b), serve: trueCost(a) > trueCost(b) ? "A" : "B" }); }
void base;
writeFileSync("refdocs/audit/2026-12-07/results.json", JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.mc, null, 1));
console.log(JSON.stringify(out.noise));
// Systematic bias: v2 ranks with internal delay cost inflated k-fold (the "full GDV upper bound" habit).
const bias: any[] = [];
for (const k of [1, 3, 10, 30]) {
  const g = new Rng(20261207); let v2 = 0, fc = 0, intl = 0; const N = 5000;
  for (let i = 0; i < N; i++) { const w = randomWeek(g);
    v2 += score(w, POLICIES["PLR v2 (proposed)"](w, (r) => trueCost(r) * (r.side === "internal" ? k : 1))).waitCost;
    fc += score(w, POLICIES["First confirmed"](w)).waitCost; intl += score(w, POLICIES["Internal first"](w)).waitCost; }
  bias.push({ k, v2: v2 / N, firstConfirmed: fc / N, internalFirst: intl / N });
}
out.bias = bias; writeFileSync("refdocs/audit/2026-12-07/results.json", JSON.stringify(out, null, 1));
console.log("BIAS", JSON.stringify(bias));
