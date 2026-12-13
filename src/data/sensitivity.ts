// How much a week's call depends on the outside margin assumption (ADR D-20). Shared by the board's decision card
// (ADR D-26) and the pilot page. Every number goes through the caller's \`Figures\`, so each page accounts for it.

import { breakEvenMarginShare, contributionMarginRM } from "@/core/costs";
import { recommend } from "@/core/planner";
import type { Figures } from "./board";
import { toPlannedWeekCapacities, toPricedRequests } from "./scenario";
import type { SyntheticScenario } from "./schema";

export interface Sensitivity {
  title: string;
  lines: string[];
}

const PERCENT = 100;

/** The outside margin is the public PBT margin, lower than a contribution margin. This shows how far it would have to rise to change the call. */
export function marginSensitivity(s: SyntheticScenario, fig: Figures): Sensitivity | null {
  const rec = recommend(toPlannedWeekCapacities(s), toPricedRequests(s))[0];
  if (!rec) return null;
  const internal = rec.served.filter((e) => e.side === "internal").reduce((t, e) => t + e.valueRM, 0);
  const outside = rec.deferred.find((e) => e.side === "external");
  if (!outside || internal <= 0) return null;
  const request = s.requests.find((r) => r.id === outside.requestId);
  const customer = s.customers.find((c) => c.customerId === request?.partyId);
  if (!request || !customer) return null;
  const used = contributionMarginRM(outside.volumeM3, customer) / (outside.volumeM3 * customer.pricePerM3RM);
  const needed = breakEvenMarginShare(outside.volumeM3, customer, internal);
  const lead = `${fig.text(customer.name)}${customer.name.endsWith("s") ? "'" : "'s"} order is worth ${fig.rm(outside.volumeM3 * customer.pricePerM3RM)} in sales. The demo gives it the public ${fig.dec(used * PERCENT)}% margin (${fig.rm(outside.valueRM)}).`;
  return {
    title: "How much does this call depend on the margin assumption?",
    lines: [
      lead,
      needed > 1
        ? `To go first it would need a margin of ${fig.n(needed * PERCENT)}% of its sales to match the project's ${fig.rm(internal)}. No margin can be above ${fig.n(PERCENT)}%, so the call holds at any margin, including a contribution margin well above the public figure.`
        : `To go first it would need a margin of ${fig.dec(needed * PERCENT)}% of its sales to match the project's ${fig.rm(internal)}. Above that, the rule would serve the outside order first.`,
    ],
  };
}

