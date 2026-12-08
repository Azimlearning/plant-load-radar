// Commercial levers (ADR D-33): three calculations on figures the rule already has. Shown only; none changes what the rule
// allocates. Pure: no I/O, no clock, every rate is an input.

import type { Band } from "./reliability";
import type { Week } from "./types";

export interface WeekUse {
  week: Week;
  /** Capacity left after confirmed orders and reservations (build-ahead already taken out). */
  freeM3: number;
  /** Volume the rule places in this week: requests served here, including ones moved in from earlier weeks. */
  placedM3: number;
  /** Programme demand not yet ordered (early warning, D-31): kept back, not sold. */
  expectedM3: number;
}

export interface SellableWeek extends WeekUse {
  /** free − placed − expected, never negative: capacity nobody is going to ask for. */
  sellableM3: number;
}

/** Capacity the plant can offer outside customers without touching any request, reservation or programme. */
export function sellableWeeks(weeks: readonly WeekUse[]): SellableWeek[] {
  return weeks.map((w) => ({ ...w, sellableM3: Math.max(0, w.freeM3 - w.placedM3 - w.expectedM3) }));
}

/**
 * The most worth offering an outside customer to wait a week: the expected loss if it is not offered anything
 * (walk chance × what the plant loses if it walks), and never more than how far the rule's choice beats serving that
 * customer first (`ruleAdvantageRM`), so following the rule and paying the offer still costs the plant less.
 */
export function patienceOffer(walk: Band, valueAtRiskRM: number, ruleAdvantageRM: number): Band {
  if (valueAtRiskRM < 0 || ruleAdvantageRM < 0) throw new Error("value at risk and rule advantage must be >= 0");
  const cap = (x: number) => Math.min(x, ruleAdvantageRM);
  return { low: cap(walk.low * valueAtRiskRM), high: cap(walk.high * valueAtRiskRM) };
}

/** Financing cost of waiting `daysToPay` for `revenueRM`, at an annual cost of capital. */
export function termsCostRM(revenueRM: number, daysToPay: number, annualRate: number, daysPerYear: number): number {
  if (revenueRM < 0 || daysToPay < 0 || annualRate < 0 || daysPerYear <= 0) throw new Error("inputs must be >= 0");
  return (revenueRM * annualRate * daysToPay) / daysPerYear;
}
