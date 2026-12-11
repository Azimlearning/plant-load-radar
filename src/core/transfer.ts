// "Move before refuse" (ADR D-37): before a request is pushed to a later week, check whether a sister plant has room
// in the same week and whether hauling it from there costs less than the ringgit at stake; failing that, whether buying
// it in costs less ("make, move or buy", ADR D-39). Pure; no I/O.

import type { Recommendation } from "./planner";
import type { Week } from "./types";

export interface SisterPlant {
  haulCostPerM3RM: number;
  spare: readonly { week: Week; spareM3: number }[];
}

export interface MoveCheck {
  requestId: string;
  volumeM3: number;
  /** Ringgit lost if it waits one more week (the rule's own figure). */
  atStakeRM: number;
  /** The sister plant's spare that week before this request, after any request ahead of it took its share. */
  spareM3: number;
  haulCostRM: number;
  fits: boolean;
  /** True when it fits and hauling costs less than waiting. */
  worthIt: boolean;
  /** When the sister plant cannot or should not take it: the extra cost of buying it in (ADR D-39); null otherwise. */
  buyInCostRM: number | null;
  /** True when buying in costs less than waiting. */
  buyWorthIt: boolean;
}

/** Buying equivalent blocks from another maker through the group's distribution arm (ADR D-39). */
export interface BuyIn {
  premiumPerM3RM: number;
}

/**
 * One check per request the rule pushed back, in the rule's own order (most ringgit at stake first). A request that
 * is worth moving takes its volume out of the sister plant's spare, so the next one sees what is left.
 */
export function moveBeforeRefuse(rec: Recommendation, sister: SisterPlant, buyIn?: BuyIn): MoveCheck[] {
  let left = sister.spare.find((s) => s.week === rec.week)?.spareM3 ?? 0;
  return [...rec.deferred]
    .sort((a, b) => b.valueRM - a.valueRM)
    .map((d) => {
      const haulCostRM = d.volumeM3 * sister.haulCostPerM3RM;
      const fits = d.volumeM3 <= left;
      const worthIt = fits && haulCostRM < d.valueRM;
      const buyInCostRM = !worthIt && buyIn ? d.volumeM3 * buyIn.premiumPerM3RM : null;
      const buyWorthIt = buyInCostRM !== null && buyInCostRM < d.valueRM;
      const check = { requestId: d.requestId, volumeM3: d.volumeM3, atStakeRM: d.valueRM, spareM3: left, haulCostRM, fits, worthIt, buyInCostRM, buyWorthIt };
      if (worthIt) left -= d.volumeM3;
      return check;
    });
}
