// View-model for the group view (ADR D-44): committed demand across the group's projects and outside customers, week by
// week, against this plant and the sister plant's spare. Arithmetic in src/core/group.ts; every figure goes through
// `Figures`. Read only: nothing here allocates.

import { expectedDemand } from "@/core/earlywarning";
import { committedForWeek } from "@/core/fairness";
import { groupWeek, type GroupStatus } from "@/core/group";
import { weekOfDate, weekStart } from "@/core/weeks";
import { knownDemand, PROGRAMMES_FILE, stagesOf } from "./addons";
import { Figures } from "./board";
import { loadJsonDataset } from "./loaders";
import { ProgrammesFileSchema, type ProgrammesFile, type SyntheticScenario } from "./schema";

const PERCENT = 100;

export interface GroupRow {
  week: string;
  capacity: string;
  internal: string;
  outside: string;
  pipeline: string;
  balance: string;
  sister: string;
  status: GroupStatus;
  statusText: string;
}

export interface GroupModel {
  title: string;
  banner: string;
  intro: string;
  headline: string;
  tiles: { label: string; value: string; note: string }[];
  rows: GroupRow[];
  method: string;
  allowedFigures: string[];
}

const STATUS_TEXT: Record<GroupStatus, string> = { fits: "Fits", "sister-covers": "Sister plant covers it", short: "Short: the rule decides" };

export function buildGroup(s: SyntheticScenario, programmes: ProgrammesFile): GroupModel {
  const fig = new Figures(s.weekLabel);
  const asOf = s.asOf ?? weekStart(s.capacity[0]!.week);
  const today = s.asOf ? weekOfDate(s.asOf) : s.capacity[0]!.week;
  const sister = new Map((s.sisterPlant?.spare ?? []).map((w) => [w.week, w.spareM3] as const));
  const pipeline = new Map<string, number>();
  for (const e of expectedDemand(stagesOf(programmes), knownDemand(s, true))) pipeline.set(e.week, (pipeline.get(e.week) ?? 0) + e.expectedM3);
  const sum = (xs: readonly { volumeM3: number }[]) => xs.reduce((t, x) => t + x.volumeM3, 0);

  const weeks = [...s.capacity].filter((c) => c.week >= today).sort((a, b) => a.week.localeCompare(b.week));
  const computed = weeks.map((c) => {
    const firm = s.firmOrders.filter((f) => f.week === c.week);
    const reserved = committedForWeek([], s.reservations ?? [], c.week, asOf);
    const assured = (s.assured ?? []).filter((a) => a.week === c.week).reduce((t, a) => t + a.m3, 0);
    const req = s.requests.filter((r) => r.week === c.week);
    const g = groupWeek({
      capacityM3: c.capacityM3,
      committedInternalM3: sum(firm.filter((f) => f.side === "internal")) + reserved,
      committedOutsideM3: sum(firm.filter((f) => f.side === "external")) + assured,
      requestedInternalM3: sum(req.filter((r) => r.side === "internal")),
      requestedOutsideM3: sum(req.filter((r) => r.side === "external")),
      pipelineM3: Math.round(pipeline.get(c.week) ?? 0),
      sisterSpareM3: sister.get(c.week) ?? 0,
    });
    return { c, g, pipelineM3: Math.round(pipeline.get(c.week) ?? 0), sisterM3: sister.get(c.week) ?? 0 };
  });
  const rows: GroupRow[] = computed.map(({ c, g, pipelineM3, sisterM3 }) => ({
    week: fig.week(c.week),
    capacity: fig.m3(c.capacityM3),
    internal: fig.m3(g.internalM3),
    outside: fig.m3(g.outsideM3),
    pipeline: fig.m3(pipelineM3),
    balance: `${g.balanceM3 >= 0 ? "+" : "−"}${fig.m3(Math.abs(g.balanceM3))}`,
    sister: sisterM3 > 0 ? fig.m3(sisterM3) : "none listed",
    status: g.status,
    statusText: STATUS_TEXT[g.status],
  }));

  const internal = computed.reduce((t, x) => t + x.g.internalM3, 0);
  const outside = computed.reduce((t, x) => t + x.g.outsideM3, 0);
  const pipe = computed.reduce((t, x) => t + x.pipelineM3, 0);
  const short = computed.filter((x) => x.g.status !== "fits");
  const covered = short.filter((x) => x.g.status === "sister-covers");
  const share = internal + outside > 0 ? Math.round((internal / (internal + outside)) * PERCENT) : 0;

  return {
    title: "Group view",
    banner: "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.",
    intro: "Every cubic metre the group needs, week by week, in one table: group projects (committed, requested and still in their programmes) beside outside customers, against this plant's capacity and the sister plant's spare. Read only: the rule still decides one plant's weeks, and a person approves every move.",
    headline: short.length
      ? `${fig.n(short.length)} of ${fig.n(computed.length)} weeks are short at ${fig.text(s.plant.name)} once programme demand is counted. ${covered.length ? `In ${fig.n(covered.length)} of them the sister plant's spare covers the gap.` : "The sister plant's listed spare covers none of them on its own, so the rule decides who waits, and moving part of an order is checked on each decision card."}`
      : `All ${fig.n(computed.length)} weeks fit at ${fig.text(s.plant.name)}, programme demand included.`,
    tiles: [
      { label: "Group projects", value: fig.m3(internal), note: `${fig.n(share)}% of all demand, programmes included` },
      { label: "Outside customers", value: fig.m3(outside), note: "firm orders, requests and contracts" },
      { label: "In programmes, not yet ordered", value: fig.m3(pipe), note: "the early warning's expected demand" },
    ],
    rows,
    method: fig.text(`Group projects = firm orders + active reserved slots + new requests + programme need nobody has ordered yet (wall area × block thickness, early warning). Outside = firm orders + Supply Assurance contracts + new requests. Balance = capacity − both. The sister plant's spare is an input after its own orders (ADR D-37), not computed from its book. Weeks from ${fig.week(today)}.`),
    allowedFigures: fig.all(),
  };
}

export function loadGroup(s: SyntheticScenario): GroupModel {
  return buildGroup(s, loadJsonDataset(PROGRAMMES_FILE, ProgrammesFileSchema).data);
}
