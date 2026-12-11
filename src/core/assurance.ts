// Supply Assurance contracts (ADR D-38): an outside customer commits m³ a week for a run of weeks, pays a deposit that
// is credited against deliveries, and is owed a credit for any guaranteed week the plant misses. Pure: no I/O.

export interface AssuranceTerms {
  weeks: number;
  m3PerWeek: number;
  pricePerM3RM: number;
  /** Share of the order value paid up front (0–1), credited back against deliveries. */
  depositShare: number;
  /** What the plant owes per m³ of a guaranteed week it misses. */
  creditPerM3RM: number;
}

export interface AssuranceQuote {
  volumeM3: number;
  orderValueRM: number;
  depositRM: number;
  /** Owed for one missed week. */
  creditPerWeekRM: number;
}

export function assuranceQuote(t: AssuranceTerms): AssuranceQuote {
  if (t.weeks <= 0 || t.m3PerWeek <= 0) throw new Error("weeks and m3PerWeek must be > 0");
  if (t.depositShare < 0 || t.depositShare > 1) throw new Error("depositShare must be between 0 and 1");
  if (t.pricePerM3RM < 0 || t.creditPerM3RM < 0) throw new Error("prices must be >= 0");
  const volumeM3 = t.weeks * t.m3PerWeek;
  const orderValueRM = volumeM3 * t.pricePerM3RM;
  return { volumeM3, orderValueRM, depositRM: orderValueRM * t.depositShare, creditPerWeekRM: t.m3PerWeek * t.creditPerM3RM };
}
