// The group view (ADR D-44): one week's demand across the group, internal and outside side by side, against both plants.
// Pure arithmetic, no I/O. It decides nothing: the rule still runs on one plant.

export interface GroupWeekInput {
  capacityM3: number;
  committedInternalM3: number;
  committedOutsideM3: number;
  requestedInternalM3: number;
  requestedOutsideM3: number;
  /** Programme need nobody has ordered yet (early warning). */
  pipelineM3: number;
  /** The sister plant's spare after its own orders: an input, not computed from its book. */
  sisterSpareM3: number;
}

export type GroupStatus = "fits" | "sister-covers" | "short";

export interface GroupWeek {
  internalM3: number;
  outsideM3: number;
  demandM3: number;
  /** capacity − demand at this plant; negative is short. */
  balanceM3: number;
  /** balance + the sister plant's spare. */
  groupBalanceM3: number;
  status: GroupStatus;
}

export function groupWeek(w: GroupWeekInput): GroupWeek {
  const vals = Object.values(w);
  if (vals.some((v) => !Number.isFinite(v) || v < 0)) throw new Error("every volume must be a number >= 0");
  const internalM3 = w.committedInternalM3 + w.requestedInternalM3 + w.pipelineM3;
  const outsideM3 = w.committedOutsideM3 + w.requestedOutsideM3;
  const demandM3 = internalM3 + outsideM3;
  const balanceM3 = w.capacityM3 - demandM3;
  const groupBalanceM3 = balanceM3 + w.sisterSpareM3;
  const status: GroupStatus = balanceM3 >= 0 ? "fits" : groupBalanceM3 >= 0 ? "sister-covers" : "short";
  return { internalM3, outsideM3, demandM3, balanceM3, groupBalanceM3, status };
}
