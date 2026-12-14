// Demand early warning (deck slide 5, add-on 1; ADR D-31). Plain arithmetic, no model: a project's programme says which
// walls go up in which weeks; wall area × block thickness is the block volume; spread evenly over the stage's weeks it is
// the volume the project will call off. Whatever is not yet ordered or reserved is "expected": shown, never allocated
// (the rule's eligibility step). Not a forecasting model (PRD D-02 stands).

import type { Week } from "./types";

export const MM_PER_M = 1000;

export interface ProgrammeStage {
  projectId: string;
  stage: string;
  /** Inclusive week range in which the stage's walls are built. */
  weeks: Week[];
  wallAreaM2: number;
  blockThicknessMm: number;
}

/** Block volume of one stage: wall area × thickness. */
export function stageVolumeM3(st: ProgrammeStage): number {
  if (st.wallAreaM2 < 0 || st.blockThicknessMm <= 0) throw new Error("wall area must be >= 0 and thickness > 0");
  return (st.wallAreaM2 * st.blockThicknessMm) / MM_PER_M;
}

/** m³ a project's programme needs in each week (stages spread evenly over their weeks). Key: `${projectId}|${week}`. */
export function programmeNeed(stages: readonly ProgrammeStage[]): Map<string, number> {
  const need = new Map<string, number>();
  for (const st of stages) {
    if (st.weeks.length === 0) continue;
    const perWeek = stageVolumeM3(st) / st.weeks.length;
    for (const w of st.weeks) need.set(`${st.projectId}|${w}`, (need.get(`${st.projectId}|${w}`) ?? 0) + perWeek);
  }
  return need;
}

export interface KnownDemand {
  projectId: string;
  week: Week;
  /** Already firm, requested or reserved for this project and week. */
  volumeM3: number;
}

export interface ExpectedLine {
  projectId: string;
  week: Week;
  programmeM3: number;
  knownM3: number;
  /** programme − known, never negative: volume the programme needs that nobody has ordered yet. */
  expectedM3: number;
}

/** Programme need minus what is already known, per project and week. */
export function expectedDemand(stages: readonly ProgrammeStage[], known: readonly KnownDemand[]): ExpectedLine[] {
  const knownBy = new Map<string, number>();
  for (const k of known) knownBy.set(`${k.projectId}|${k.week}`, (knownBy.get(`${k.projectId}|${k.week}`) ?? 0) + k.volumeM3);
  return [...programmeNeed(stages)].map(([key, programmeM3]) => {
    const [projectId, week] = key.split("|") as [string, Week];
    const knownM3 = knownBy.get(key) ?? 0;
    return { projectId, week, programmeM3, knownM3, expectedM3: Math.max(0, programmeM3 - knownM3) };
  });
}

export interface OutlookWeek {
  week: Week;
  /** Free capacity after firm orders and reservations. */
  freeM3: number;
  requestedM3: number;
  expectedM3: number;
  /** free − requested − expected: negative means the week is at risk of shortfall. */
  marginM3: number;
  /** True when requests alone fit but requests plus expected demand do not: the warning. */
  warning: boolean;
}

/** Week by week: does free capacity cover requests plus what the programmes say is coming? */
export function outlook(weeks: readonly { week: Week; freeM3: number; requestedM3: number }[], expected: readonly ExpectedLine[]): OutlookWeek[] {
  return weeks.map((w) => {
    const expectedM3 = expected.filter((e) => e.week === w.week).reduce((sum, e) => sum + e.expectedM3, 0);
    const marginM3 = w.freeM3 - w.requestedM3 - expectedM3;
    return { week: w.week, freeM3: w.freeM3, requestedM3: w.requestedM3, expectedM3, marginM3, warning: w.freeM3 - w.requestedM3 >= 0 && marginM3 < 0 };
  });
}

/**
 * Cost of building `volumeM3` ahead and holding it `weeksHeld` weeks: volume × cost per m³ × annual carrying rate ×
 * weeks ÷ weeks a year. Rates and costs are inputs (a sourced band), never literals here.
 */
export function holdingCostRM(volumeM3: number, costPerM3RM: number, annualCarryingRate: number, weeksHeld: number, weeksPerYear: number): number {
  if (volumeM3 < 0 || costPerM3RM < 0 || annualCarryingRate < 0 || weeksHeld < 0 || weeksPerYear <= 0) throw new Error("inputs must be >= 0");
  return (volumeM3 * costPerM3RM * annualCarryingRate * weeksHeld) / weeksPerYear;
}
