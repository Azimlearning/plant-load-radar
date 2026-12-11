// The new line's economics (ADR D-38): what a utilisation point is worth and how long the line takes to pay back.
// Pure: no I/O. Every input is passed in; the margin per m³ is an illustrative placeholder upstream.

export const PERCENT_POINT = 0.01;

/** Ringgit a year that one utilisation point (1% of capacity) contributes. */
export function valuePerPointRM(capacityM3PerYear: number, marginPerM3RM: number): number {
  if (capacityM3PerYear < 0 || marginPerM3RM < 0) throw new Error("inputs must be >= 0");
  return capacityM3PerYear * PERCENT_POINT * marginPerM3RM;
}

export interface LineEconomics {
  volumeM3: number;
  contributionRM: number;
  /** Simple payback on contribution before fixed costs, in years; null when nothing is made. */
  paybackYears: number | null;
}

/** A line running at `utilisation` (0–1) for a year: volume, contribution and simple payback on `capexRM`. */
export function lineEconomics(capacityM3PerYear: number, utilisation: number, marginPerM3RM: number, capexRM: number): LineEconomics {
  if (utilisation < 0 || utilisation > 1) throw new Error("utilisation must be between 0 and 1");
  if (capexRM < 0) throw new Error("capex must be >= 0");
  const volumeM3 = capacityM3PerYear * utilisation;
  const contributionRM = volumeM3 * marginPerM3RM;
  return { volumeM3, contributionRM, paybackYears: contributionRM > 0 ? capexRM / contributionRM : null };
}
