// Customer reliability profile (deck slide 5, add-on 2; ADR D-31). Prices an outside customer on its own record instead of
// an assumed walk chance. Plain statistics, no model: the share of "please wait a week" offers it declined, with a Wilson
// score interval so a short record gives a wide range. Shown beside the assumed range; it does not change the rank.

export interface Band {
  low: number;
  high: number;
}

/**
 * Wilson score interval for `walked` out of `offers`, at normal quantile `z`. With no offers there is no evidence and the
 * caller's assumed band stands, so this returns null.
 */
export function wilson(walked: number, offers: number, z: number): Band | null {
  if (offers <= 0) return null;
  if (walked < 0 || walked > offers || z <= 0) throw new Error("need 0 <= walked <= offers and z > 0");
  const p = walked / offers;
  const z2 = z * z;
  const centre = (p + z2 / (2 * offers)) / (1 + z2 / offers);
  const half = (z * Math.sqrt((p * (1 - p)) / offers + z2 / (4 * offers * offers))) / (1 + z2 / offers);
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

/** Walk chance from the record, or the assumed band when there is no record. `fromRecord` says which. */
export function walkChance(walked: number, offers: number, z: number, assumed: Band): Band & { fromRecord: boolean } {
  const w = wilson(walked, offers, z);
  return w ? { ...w, fromRecord: true } : { ...assumed, fromRecord: false };
}

/** Cost of making the customer wait a week: walk chance × (order margin + account value), as a band. */
export function waitCostBand(walk: Band, marginRM: Band, accountValueRM: number): Band {
  if (accountValueRM < 0) throw new Error("account value must be >= 0");
  return { low: walk.low * (marginRM.low + accountValueRM), high: walk.high * (marginRM.high + accountValueRM) };
}

/** How much narrower `b` is than `a`, as a share of `a`'s width (0 = no narrower; negative = wider). */
export function tightening(a: Band, b: Band): number {
  const wa = a.high - a.low;
  return wa <= 0 ? 0 : 1 - (b.high - b.low) / wa;
}
