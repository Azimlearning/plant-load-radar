// How far one request's ringgit at stake would have to move before the rule changes its call for a week (ADR D-35).
// The anti-gaming check: whoever owns an input can see how much it would have to be inflated or cut to change the
// answer. Pure: it re-runs the same rule with one request's cost scaled, and searches for the factor that flips it.

import { recommend } from "./planner";
import type { PricedRequest, WeekCapacity } from "./types";

/** Bisection steps: enough to place the factor within a fraction of a percent. */
const STEPS = 30;
/** The search stops here: a request that needs its cost multiplied by more than this is treated as "no plausible change". */
export const MAX_FLIP_FACTOR = 1000;

export interface FlipPoint {
  requestId: string;
  /** Served now: true. Moved now: false. */
  served: boolean;
  /**
   * The factor its cost would have to be multiplied by to change its own outcome: below 1 for a served request
   * (it would lose its place), above 1 for a moved one (it would be served). Null if no factor in range flips it.
   */
  factor: number | null;
}

function servedIn(weeks: readonly WeekCapacity[], reqs: readonly PricedRequest[], week: string, id: string): boolean {
  const rec = recommend(weeks, reqs).find((r) => r.week === week);
  // If scaling the cost un-contests the week, the request is served.
  return rec ? rec.served.some((e) => e.requestId === id) : true;
}

const scaled = (reqs: readonly PricedRequest[], id: string, k: number): PricedRequest[] =>
  reqs.map((r) => (r.id === id ? { ...r, deferralCostRM: (w: number) => k * r.deferralCostRM(w) } : r));

/** Flip points for every request competing in `week`, in the rule's order (allocated first). */
export function flipPoints(weeks: readonly WeekCapacity[], reqs: readonly PricedRequest[], week: string): FlipPoint[] {
  const rec = recommend(weeks, reqs).find((r) => r.week === week);
  if (!rec) return [];
  const ids = [...rec.served.map((e) => ({ id: e.requestId, served: true })), ...rec.deferred.map((e) => ({ id: e.requestId, served: false }))];
  return ids.map(({ id, served }) => {
    // Served: search k in (0, 1) for the largest k that loses its place. Moved: search k in (1, MAX] for the smallest that wins.
    let lo = served ? 0 : 1;
    let hi = served ? 1 : MAX_FLIP_FACTOR;
    const flipped = (k: number) => servedIn(weeks, scaled(reqs, id, k), week, id) !== served;
    if (!flipped(served ? 0 : MAX_FLIP_FACTOR)) return { requestId: id, served, factor: null };
    for (let i = 0; i < STEPS; i++) {
      const mid = (lo + hi) / 2;
      // Served: flips at low factors, so keep the largest that flips. Moved: flips at high ones, keep the smallest.
      if (flipped(mid) === served) lo = mid;
      else hi = mid;
    }
    return { requestId: id, served, factor: served ? lo : hi };
  });
}
