// The backtest (ADR D-27): the same invented weeks, decided four ways. Each week is the deck's contested week with seeded
// changes to every group project's float and every request's volume, so some weeks favour the project, some the outside
// order, and some are not short at all. The calculator prices every week (src/core); this file only builds the weeks
// and adds up what each habit makes people wait for. Invented weeks, not history: it shows how the habits differ, not a
// saving anyone would bank.

import { z } from "zod";
import { comparePolicies, type PolicyId } from "@/core/policies";
import { loadJsonDataset } from "./loaders";
import { toPlannedWeekCapacities, toPricedRequests, withProjectFloat } from "./scenario";
import type { SyntheticScenario } from "./schema";
import { Rng } from "./synth";

export const BACKTEST_PARAMS_FILE = "synthetic/backtest-params.json";

const Range = z.object({ min: z.number(), max: z.number() }).refine((r) => r.min <= r.max, "min must not exceed max");
export const BacktestParamsSchema = z.object({
  seed: z.number().int(),
  baseWeek: z.string().regex(/^\d{4}-W\d{2}$/),
  pastWeeks: z.number().int().min(1).max(52),
  floatDays: Range,
  volumeScale: Range.refine((r) => r.min > 0, "scale must be positive"),
  volumeStepM3: z.number().int().positive(),
  notes: z.record(z.string(), z.string()),
});
export type BacktestParams = z.output<typeof BacktestParamsSchema>;

export const loadBacktestParams = (dir?: string): BacktestParams => loadJsonDataset(BACKTEST_PARAMS_FILE, BacktestParamsSchema, dir).data;

export interface PolicyTotals {
  policy: PolicyId;
  /** Sum over the weeks of what the requests made to wait would cost for one week's wait. */
  waitingRM: number;
  /** Outside orders made to wait. */
  outsideWaits: number;
  /** Group-project requests made to wait while waiting cost them something (no float left). */
  projectsLate: number;
}

export interface Backtest {
  weeks: number;
  contested: number;
  totals: PolicyTotals[];
}

/** One invented week: the base scenario with seeded float and volumes for the base week's requests. */
export function inventWeek(s: SyntheticScenario, p: BacktestParams, rng: Rng): SyntheticScenario {
  let out: SyntheticScenario = s;
  const here = s.requests.filter((r) => r.week === p.baseWeek);
  for (const projectId of new Set(here.filter((r) => r.side === "internal").map((r) => r.partyId))) {
    out = withProjectFloat(out, projectId, rng.int(p.floatDays.min, p.floatDays.max));
  }
  return {
    ...out,
    requests: out.requests.map((r) =>
      r.week !== p.baseWeek ? r : { ...r, volumeM3: Math.max(p.volumeStepM3, Math.round((r.volumeM3 * rng.float(p.volumeScale.min, p.volumeScale.max)) / p.volumeStepM3) * p.volumeStepM3) },
    ),
  };
}

export function runBacktest(s: SyntheticScenario, p: BacktestParams): Backtest {
  const rng = new Rng(p.seed);
  const totals = new Map<PolicyId, PolicyTotals>();
  let contested = 0;
  for (let i = 0; i < p.pastWeeks; i += 1) {
    const week = inventWeek(s, p, rng);
    const weeks = toPlannedWeekCapacities(week);
    const reqs = toPricedRequests(week);
    const cap = weeks.find((w) => w.week === p.baseWeek);
    const here = reqs.filter((r) => r.requestedWeek === p.baseWeek);
    if (cap && here.reduce((t, r) => t + r.volumeM3, 0) > Math.max(0, cap.capacityM3 - cap.committedM3)) contested += 1;
    for (const o of comparePolicies(weeks, reqs, p.baseWeek)) {
      const t = totals.get(o.policy) ?? { policy: o.policy, waitingRM: 0, outsideWaits: 0, projectsLate: 0 };
      t.waitingRM += o.waitingRM;
      for (const id of o.waitingIds) {
        const r = here.find((x) => x.id === id);
        if (!r) continue;
        if (r.side === "external") t.outsideWaits += 1;
        else if (r.deferralCostRM(0) > 0) t.projectsLate += 1;
      }
      totals.set(o.policy, t);
    }
  }
  return { weeks: p.pastWeeks, contested, totals: [...totals.values()] };
}
