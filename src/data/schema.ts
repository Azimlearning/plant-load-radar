import * as z from "zod";

// The contract shared by every module (context 03 §10: "agree the data schema on day one").
// The deterministic core uses plain types (src/core/types.ts); schema.test.ts checks at compile time
// that the output of these schemas is assignable to them.

export const WeekSchema = z.string().regex(/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/, 'Week must look like "2026-W43"');
export const IsoDateSchema = z.iso.date();
export const IsoDateTimeSchema = z.iso.datetime();

/** A sister plant, as data only (ADR D-37): its spare m³ in some weeks and what hauling a cubic metre from it costs. */
export const SisterPlantSchema = z.object({
  name: z.string().min(1),
  haulCostPerM3RM: z.number().positive(),
  spare: z.array(z.object({ week: WeekSchema, spareM3: z.number().nonnegative() })),
});

export const TierSchema = z.enum(["firm", "likely", "possible"]);
export const SideSchema = z.enum(["internal", "external"]);
export const ChannelSchema = z.enum(["whatsapp", "paper", "excel"]);

/** How sure the intake agent is about one extracted field (research 03: tag every field). */
export const ConfidenceSchema = z.enum(["confirmed", "inferred", "missing", "conflicting"]);

type FieldLike = { value: unknown; confidence: z.output<typeof ConfidenceSchema> };

/** Value/confidence consistency, kept non-generic so TypeScript can see `value`. */
function checkField(f: FieldLike, ctx: z.RefinementCtx): void {
  if (f.confidence === "missing" && f.value !== null) {
    ctx.addIssue({ code: "custom", path: ["value"], message: "A missing field must have a null value" });
  }
  if ((f.confidence === "confirmed" || f.confidence === "inferred") && f.value === null) {
    ctx.addIssue({ code: "custom", path: ["value"], message: `A ${f.confidence} field needs a value` });
  }
}

/**
 * One extracted field: the value, how sure we are, and where it came from.
 * A `missing` field has no value; a `confirmed` or `inferred` one must have a value.
 * `conflicting` may carry the value we are least unsure of, or null.
 */
function field<T extends z.ZodType>(value: T) {
  return z
    .object({
      value: value.nullable(),
      confidence: ConfidenceSchema,
      /** Where the value came from, e.g. "whatsapp:msg-12#text" or "paper:photo-3#line-2". */
      source: z.string().min(1),
    })
    .superRefine((f, ctx) => checkField(f as unknown as FieldLike, ctx));
}

export const CapacityWeekSchema = z.object({
  plant: z.string().min(1),
  product: z.string().min(1),
  week: WeekSchema,
  capacityM3: z.number().nonnegative(),
});

export const OrderSchema = z.object({
  id: z.string().min(1),
  receivedAt: IsoDateTimeSchema,
  channel: ChannelSchema,
  /** The original message or a description of the document, kept beside the parsed record for audit. */
  raw: z.string(),
  customer: field(z.string().min(1)),
  product: field(z.string().min(1)),
  volumeM3: field(z.number().positive()),
  neededBy: field(IsoDateSchema),
  tier: TierSchema,
});

/** An invented party name and the short form people write in messages (ADR D-40). */
export const PartyNameSchema = z.object({ name: z.string().min(1), alias: z.string().min(1) });

export const ProjectCardSchema = z
  .object({
    projectId: z.string().min(1),
    purchasePriceRM: z.number().nonnegative(),
    projectedHandover: IsoDateSchema,
    handoverDeadline: IsoDateSchema,
    bufferDays: z.number().int().nonnegative(),
    idleSiteCostPerDayRM: z.number().nonnegative().default(0),
    scheduleSensitivity: z.number().min(0).max(1).default(1),
  });

export const CustomerCardSchema = z.object({
  customerId: z.string().min(1),
  pricePerM3RM: z.number().nonnegative(),
  variableCostPerM3RM: z.number().nonnegative(),
  keyAccount: z.boolean().default(false),
  lossRiskRM: z.number().nonnegative().default(0),
});

/** One request in a decision: who, how much, the ringgit at stake, and where a pushed-back request ends up. */
export const LedgerLineSchema = z.object({
  requestId: z.string().min(1),
  partyId: z.string().min(1),
  side: z.enum(["internal", "external"]),
  volumeM3: z.number().positive(),
  valueRM: z.number().nonnegative(),
  /** For a deferred request: the week it is finally served, or null if no week in the horizon has room. Absent when served. */
  movedTo: WeekSchema.nullable().optional(),
});

/**
 * One approved decision, with the ringgit on each side (the ledger is append-only, ADR D-18). The values are the
 * calculator's, recomputed on the server; `approvedBy` is a named person (there is no auto-approval, ADR D-04).
 */
export const LedgerRowSchema = z
  .object({
    id: z.string().min(1),
    decidedAt: IsoDateTimeSchema,
    week: WeekSchema,
    served: z.array(LedgerLineSchema).min(1),
    deferred: z.array(LedgerLineSchema),
    servedValueRM: z.number().nonnegative(),
    deferredValueRM: z.number().nonnegative(),
    approvedBy: z.string().trim().min(1).max(80),
    mode: z.enum(["recommendation-approved", "changed-by-scheduler"]),
    note: z.string().max(500),
    /** Why the scheduler changed the rule's call (ADR D-26). Optional so rows written before it stay valid. */
    reason: z.enum(["customer-commitment", "programme-changed", "quality-or-spec", "logistics", "other"]).optional(),
    /** On a change: the rule's original recommendation, kept beside the override so the record shows both (ADR D-28). */
    recommended: z.object({ served: z.array(LedgerLineSchema).min(1), servedValueRM: z.number().nonnegative() }).optional(),
  })
  .superRefine((r, ctx) => {
    const close = (a: number, b: number) => Math.abs(a - b) < 0.005;
    if (!close(r.servedValueRM, r.served.reduce((t, l) => t + l.valueRM, 0))) ctx.addIssue({ code: "custom", path: ["servedValueRM"], message: "Must equal the sum of the served lines" });
    if (!close(r.deferredValueRM, r.deferred.reduce((t, l) => t + l.valueRM, 0))) ctx.addIssue({ code: "custom", path: ["deferredValueRM"], message: "Must equal the sum of the deferred lines" });
  });

export type CapacityWeekRecord = z.output<typeof CapacityWeekSchema>;
export type OrderRecord = z.output<typeof OrderSchema>;
export type ProjectCardRecord = z.output<typeof ProjectCardSchema>;
export type CustomerCardRecord = z.output<typeof CustomerCardSchema>;
export type LedgerLine = z.output<typeof LedgerLineSchema>;
export type LedgerRow = z.output<typeof LedgerRowSchema>;

// ---- Public data files (data/public) ---------------------------------------------------------
// Two shapes: a downloaded statistical series (fetch-public-data.mjs) and a hand-curated list of
// sourced facts. Every fact names its source URL and how much to trust it.

/** government/regulator/company filing = primary; press or law-firm write-up = secondary; vendor or calculator site = low-authority. */
export const ReliabilitySchema = z.enum(["primary", "secondary", "low-authority"]);

export const PublicFactSchema = z.object({
  /** Stable dotted key, e.g. "chinhin.seg.aac_precast.revenue.2026q2". */
  key: z.string().min(1),
  label: z.string().min(1),
  value: z.union([z.number(), z.string()]),
  unit: z.string().min(1),
  /** The period the value describes, e.g. "2026-Q2", "2026-08", "as of 2026-10-08". */
  period: z.string().min(1),
  sourceName: z.string().min(1),
  sourceUrl: z.url(),
  reliability: ReliabilitySchema,
  note: z.string().optional(),
});

export const PublicFactsFileSchema = z
  .object({
    meta: z.object({
      title: z.string().min(1),
      retrieved: IsoDateSchema,
      /** What may be done with this data, in words, and the attribution required. */
      licence: z.string().min(1),
      caveats: z.array(z.string()).default([]),
    }),
    facts: z.array(PublicFactSchema).min(1),
  })
  .superRefine((f, ctx) => {
    const seen = new Set<string>();
    f.facts.forEach((fact, i) => {
      if (seen.has(fact.key)) {
        ctx.addIssue({ code: "custom", path: ["facts", i, "key"], message: `Duplicate fact key: ${fact.key}` });
      }
      seen.add(fact.key);
    });
  });

export const SeriesRowSchema = z.object({
  date: IsoDateSchema,
  code: z.string().min(1),
  series: z.enum(["abs", "growth_yoy"]),
  value: z.number(),
});

export const SeriesFileSchema = z.object({
  meta: z.object({
    dataset: z.string().min(1),
    title: z.string().min(1),
    url: z.url(),
    lookupUrl: z.url().optional(),
    retrieved: IsoDateSchema,
    rawSha256: z.string().regex(/^[0-9a-f]{64}$/),
    filter: z.string().min(1),
    units: z.string().min(1),
    codes: z.record(z.string(), z.string()),
    licence: z.string().min(1),
  }),
  rows: z.array(SeriesRowSchema).min(1),
});

export type PublicFact = z.output<typeof PublicFactSchema>;
export type PublicFactsFile = z.output<typeof PublicFactsFileSchema>;
export type SeriesFile = z.output<typeof SeriesFileSchema>;

// ---- Synthetic scenario (data/synthetic) --------------------------------------------------------
// params.json is the generator's configuration; every parameter must carry a provenance note (rule 7).
// The scenario file is the generator's output: one plant, one product, a run of weeks.

const Range = z.object({ min: z.number(), max: z.number() }).refine((r) => r.min <= r.max, "min must be <= max");
const IntRange = z.object({ min: z.number().int(), max: z.number().int() }).refine((r) => r.min <= r.max, "min must be <= max");

export const SynthParamsSchema = z.object({
  seed: z.number().int(),
  startWeek: WeekSchema,
  weekCount: z.number().int().min(4).max(52),
  plant: z.object({ id: z.string().min(1), name: z.string().min(1), product: z.string().min(1) }),
  capacity: z.object({
    availabilityFactor: z.number().gt(0).max(1),
    maxCommittedShareOfCapacity: z.number().gt(0).max(1),
    maintenance: z.array(z.object({ week: WeekSchema, capacityFactor: z.number().min(0).max(1) })),
  }),
  demand: z.object({
    baselineUtilisation: z.number().gt(0).max(1),
    weeklyNoise: z.number().min(0).max(0.5),
    internalShare: z.number().min(0).max(1),
    firmOrdersPerSidePerWeek: IntRange,
    calibrationExcludedYears: z.array(z.number().int()),
  }),
  requests: z.object({
    perWeek: IntRange,
    volumeM3: Range,
    volumeStepM3: z.number().int().positive(),
    confirmLeadDays: IntRange,
  }),
  projects: z.object({
    count: z.number().int().min(1),
    shareOfUnbilledSales: Range,
    deadlineOffsetDays: IntRange,
    projectedFloatDays: IntRange,
    bufferDays: IntRange,
    idleSiteCostPerDayRM: z.number().nonnegative(),
    scheduleSensitivity: Range,
    /** Invented names, in id order (ADR D-40); `alias` is the short form people write. */
    names: z.array(PartyNameSchema).min(1),
  }),
  customers: z.object({
    count: z.number().int().min(2),
    names: z.array(PartyNameSchema).min(2),
    keyAccountCount: z.number().int().nonnegative(),
    pricePerM3RM: z.number().positive(),
    priceSpread: z.number().min(0).max(0.5),
    lossRiskRMKeyAccount: z.number().nonnegative(),
  }),
  margin: z.object({ fixedCostShareOfRevenue: z.number().min(0).max(1), customerNoise: z.number().min(0).max(0.2) }),
  planner: z.object({ stockCapM3: z.number().nonnegative() }),
  story: z.object({
    week: WeekSchema,
    shortfallM3: z.number().nonnegative(),
    internalRequestM3: z.number().positive(),
    externalRequestM3: z.number().positive(),
    featuredProject: z.object({
      name: z.string().min(1),
      purchasePriceRM: z.number().positive(),
      deadlineDaysBeforeWeek: z.number().int(),
      projectedDaysAfterDeadline: z.number().int(),
      bufferDays: z.number().int().nonnegative(),
      scheduleSensitivity: z.number().min(0).max(1),
    }),
  }),
  /** One note per parameter, keyed by its dotted path. A test fails if any parameter lacks one. */
  provenance: z.record(z.string(), z.string().min(1)),
});

export const FirmOrderSchema = z.object({
  id: z.string().min(1),
  week: WeekSchema,
  side: SideSchema,
  partyId: z.string().min(1),
  volumeM3: z.number().positive(),
});

export const RequestSchema = z.object({
  id: z.string().min(1),
  week: WeekSchema,
  side: SideSchema,
  partyId: z.string().min(1),
  volumeM3: z.number().positive(),
  confirmedOn: IsoDateSchema,
});

export const SyntheticScenarioSchema = z
  .object({
    meta: z.object({
      kind: z.literal("synthetic"),
      seed: z.number().int(),
      startWeek: WeekSchema,
      weekCount: z.number().int(),
      paramsFile: z.string().min(1),
      generator: z.string().min(1),
      /** Every number derived from public data, with the key of the fact or series it came from. */
      calibration: z.record(z.string(), z.object({ value: z.number(), from: z.string().min(1) })),
      notes: z.array(z.string()),
    }),
    plant: z.object({ id: z.string().min(1), name: z.string().min(1), product: z.string().min(1) }),
    plannerSettings: z.object({ stockCapM3: z.number().nonnegative() }),
    capacity: z.array(CapacityWeekSchema).min(1),
    projects: z.array(ProjectCardSchema.extend({ name: z.string().min(1), alias: z.string().min(1).optional() })).min(1),
    customers: z.array(CustomerCardSchema.extend({ name: z.string().min(1), alias: z.string().min(1).optional() })).min(2),
    firmOrders: z.array(FirmOrderSchema),
    requests: z.array(RequestSchema),
    /** The demo's "today" (ISO date): what "next week" means, and which reservations are still active (ADR D-22). */
    asOf: IsoDateSchema.optional(),
    /** A sister plant checked before a request is pushed to a later week (ADR D-37). */
    sisterPlant: SisterPlantSchema.optional(),
    /** The plan's own week numbering (ADR D-36): this ISO week is called week `label`, as the deck does. */
    weekLabel: z.object({ iso: WeekSchema, label: z.number().int().min(1) }).optional(),
    /** Capacity held for projects that confirmed call-offs ahead; unused ones are released on `releaseOn` (slide 7). */
    reservations: z
      .array(z.object({ id: z.string().min(1), projectId: z.string().min(1), week: WeekSchema, reservedM3: z.number().positive(), releaseOn: IsoDateSchema, callOffConfirmed: z.boolean() }))
      .optional(),
    /** Volume outside customers committed under Supply Assurance contracts (ADR D-38): held like a reserved slot. */
    assured: z.array(z.object({ id: z.string().min(1), customerId: z.string().min(1), week: WeekSchema, m3: z.number().positive() })).optional(),
    /** Slide 7: call-offs confirmed `aheadWeeks` ahead earn a slot; an unused slot is released `releaseDaysBefore` days before the week. */
    reservationPolicy: z.object({ aheadWeeks: z.number().int().positive(), releaseDaysBefore: z.number().int().nonnegative() }).optional(),
    /** The weekly huddle's time frame and agenda blocks (slide 11: under 30 minutes). */
    huddle: z.object({ minutes: z.number().int().positive(), blocks: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), minutes: z.number().int().positive() })).min(1) }).optional(),
    /** How many weeks the board shows by default (the rest sit behind "show more weeks"). Absent means all of them. */
    displayWeeks: z.number().int().min(1).optional(),
    /** Optional read-only what-if shown on the board: this project is given this many days of float (ADR D-20). */
    whatIf: z.object({ projectId: z.string().min(1), floatDays: z.number().int().positive() }).optional(),
  })
  .superRefine((s, ctx) => {
    (s.reservations ?? []).forEach((r, i) => {
      if (!s.projects.some((p) => p.projectId === r.projectId)) ctx.addIssue({ code: "custom", path: ["reservations", i, "projectId"], message: `Unknown project ${r.projectId}` });
      if (!s.capacity.some((c) => c.week === r.week)) ctx.addIssue({ code: "custom", path: ["reservations", i, "week"], message: `Unknown week ${r.week}` });
    });
    (s.assured ?? []).forEach((a, i) => {
      if (!s.customers.some((c) => c.customerId === a.customerId)) ctx.addIssue({ code: "custom", path: ["assured", i, "customerId"], message: `Unknown customer ${a.customerId}` });
      if (!s.capacity.some((c) => c.week === a.week)) ctx.addIssue({ code: "custom", path: ["assured", i, "week"], message: `Unknown week ${a.week}` });
    });
    if (s.huddle && s.huddle.blocks.reduce((t, b) => t + b.minutes, 0) > s.huddle.minutes) {
      ctx.addIssue({ code: "custom", path: ["huddle", "blocks"], message: "Huddle blocks exceed the huddle's minutes" });
    }
    if (s.whatIf && !s.projects.some((p) => p.projectId === s.whatIf!.projectId)) {
      ctx.addIssue({ code: "custom", path: ["whatIf", "projectId"], message: `Unknown project ${s.whatIf.projectId}` });
    }
    const weeks = new Set(s.capacity.map((c) => c.week));
    const parties = new Set([...s.projects.map((p) => p.projectId), ...s.customers.map((c) => c.customerId)]);
    s.firmOrders.forEach((o, i) => {
      if (!weeks.has(o.week)) ctx.addIssue({ code: "custom", path: ["firmOrders", i, "week"], message: `Unknown week ${o.week}` });
      if (!parties.has(o.partyId)) ctx.addIssue({ code: "custom", path: ["firmOrders", i, "partyId"], message: `Unknown party ${o.partyId}` });
    });
    s.requests.forEach((r, i) => {
      if (!weeks.has(r.week)) ctx.addIssue({ code: "custom", path: ["requests", i, "week"], message: `Unknown week ${r.week}` });
      if (!parties.has(r.partyId)) ctx.addIssue({ code: "custom", path: ["requests", i, "partyId"], message: `Unknown party ${r.partyId}` });
    });
    const ids = [...s.firmOrders.map((o) => o.id), ...s.requests.map((r) => r.id)];
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path: ["requests"], message: "Duplicate order or request id" });
    const committed = new Map<string, number>();
    s.firmOrders.forEach((o) => committed.set(o.week, (committed.get(o.week) ?? 0) + o.volumeM3));
    s.capacity.forEach((c, i) => {
      if ((committed.get(c.week) ?? 0) > c.capacityM3) {
        ctx.addIssue({ code: "custom", path: ["capacity", i], message: `Firm orders exceed capacity in ${c.week}` });
      }
    });
  });

// ---- Deck-story scenario parameters (data/synthetic/deck-story-params.json, ADR D-20) -------------------
// The deck-story scenario is derived from the generated scenario: these are the numbers the revised deck states.

export const DeckStoryParamsSchema = z.object({
  /** Whole weeks the base scenario's calendar is moved later before scripting (ADR D-28: the demo history ends Sun 6 Dec 2026). */
  shiftWeeks: z.number().int().nonnegative().default(0),
  startWeek: WeekSchema,
  weekCount: z.number().int().min(1),
  /** How many weeks the board and its chart show by default; the weeks after them are an outlook behind a control. */
  displayWeeks: z.number().int().min(1),
  /** Weeks copied unchanged from the base scenario (the story week keeps its requests and committed orders). */
  keepWeeks: z.array(WeekSchema),
  /** The deck's week numbering (ADR D-36): this ISO week is the deck's week `label`. */
  weekLabel: z.object({ iso: WeekSchema, label: z.number().int().min(1) }),
  /** A sister plant (ADR D-37). */
  sisterPlant: SisterPlantSchema.optional(),
  /** Weeks authored here: free capacity after confirmed orders, and the new requests asking for the week. */
  scriptedWeeks: z.array(
    z.object({
      week: WeekSchema,
      freeM3: z.number().nonnegative(),
      requests: z.array(z.object({ partyId: z.string().min(1), side: SideSchema, volumeM3: z.number().positive(), confirmedDaysBefore: z.number().int() })),
    }),
  ),
  firm: z.object({
    internalShare: z.number().min(0).max(1),
    splitShares: z.array(z.number().positive()).min(1),
    internalParties: z.array(z.string().min(1)).min(1),
    externalParties: z.array(z.string().min(1)).min(1),
  }),
  featuredProject: z.object({
    projectId: z.string().min(1),
    purchasePriceRM: z.number().positive(),
    /** Days of handover slip caused by one week of material delay (slide 7: 3 days). */
    slipDaysPerWeekOfDelay: z.number().positive().max(7),
    /** Its handover deadline, which it is projected to meet with no float left (L19). */
    handoverDeadline: IsoDateSchema,
  }),
  featuredCustomer: z.object({ customerId: z.string().min(1), orderValueRM: z.number().positive() }),
  whatIf: z.object({ projectId: z.string().min(1), floatDays: z.number().int().positive() }),
  asOf: IsoDateSchema,
  /** No project still taking blocks is projected to hand over sooner than this many days after `asOf` (L19). */
  minHandoverLeadDays: z.number().int().nonnegative(),
  reservations: z.array(z.object({ id: z.string().min(1), projectId: z.string().min(1), week: WeekSchema, reservedM3: z.number().positive(), releaseOn: IsoDateSchema, callOffConfirmed: z.boolean() })),
  reservationPolicy: z.object({ aheadWeeks: z.number().int().positive(), releaseDaysBefore: z.number().int().nonnegative() }),
  huddle: z.object({ minutes: z.number().int().positive(), blocks: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), minutes: z.number().int().positive() })).min(1) }),
  /** One note per parameter, keyed by its dotted path; a test fails if any parameter lacks one. */
  provenance: z.record(z.string(), z.string().min(1)),
});

// ---- Pitch references (data/public/pitch-references.json) -----------------------------------------------

export const PitchReferencesSchema = z.object({
  meta: z.object({ kind: z.literal("public"), note: z.string().min(1) }),
  references: z.array(z.object({ id: z.number().int().positive(), citation: z.string().min(1) })).min(1),
  assumptions: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).min(1),
});
export type PitchReferences = z.output<typeof PitchReferencesSchema>;

// ---- Per-visitor demo state: call-offs and the simulated outbox ------------------------------------------

export const CallOffSchema = z.object({
  id: z.string().min(1),
  createdAt: z.iso.datetime(),
  projectId: z.string().min(1),
  week: WeekSchema,
  volumeM3: z.number().int().positive(),
  requestedBy: z.string().trim().min(1).max(80),
});
export type CallOff = z.output<typeof CallOffSchema>;

/** A Supply Assurance contract an outside customer signed (ADR D-38). Figures are recomputed from the scenario, never stored from the form. */
export const AssuranceContractSchema = z.object({
  id: z.string().min(1),
  createdAt: z.iso.datetime(),
  customerId: z.string().min(1),
  startWeek: WeekSchema,
  weeks: z.number().int().positive(),
  m3PerWeek: z.number().int().positive(),
  signedBy: z.string().trim().min(1).max(80),
});
export type AssuranceContract = z.output<typeof AssuranceContractSchema>;

const Note = z.string().min(1);
/** Terms and the new-line facts the Line utilisation page uses (ADR D-38). Every value carries why. */
export const AssuranceTermsFileSchema = z.object({
  meta: z.object({ kind: z.literal("synthetic"), note: Note }),
  depositShare: z.object({ value: z.number().min(0).max(1), why: Note }),
  creditPerM3RM: z.object({ value: z.number().nonnegative(), why: Note }),
  maxWeeks: z.object({ value: z.number().int().positive(), why: Note }),
  utilisationSteps: z.object({ value: z.number().int().positive(), why: Note }),
  aacShareOfPrice: z.object({ low: z.number().gt(0).max(1), high: z.number().gt(0).max(1), why: Note }).refine((b) => b.low <= b.high, "low must not exceed high"),
  buyInPremiumPerM3RM: z.object({ value: z.number().nonnegative(), why: Note }),
});
export type AssuranceTermsFile = z.output<typeof AssuranceTermsFileSchema>;

/** An order line a named person added to the board from a read message (L14). The server re-read the message; no figure came from the form. */
export const CapturedRequestSchema = z.object({
  id: z.string().min(1),
  createdAt: z.iso.datetime(),
  week: WeekSchema,
  side: SideSchema,
  partyId: z.string().min(1),
  volumeM3: z.number().int().positive(),
  confirmedOn: IsoDateSchema,
  addedBy: z.string().trim().min(1).max(80),
  /** The order reference read from the message (PO or call-off number). */
  reference: z.string().trim().min(1).max(60),
  /** Set when a person added a new outside customer by name (ADR D-48). */
  customerName: z.string().trim().min(2).max(60).optional(),
});
export type CapturedRequest = z.output<typeof CapturedRequestSchema>;

/** A pending decision flagged for the weekly huddle by a named person. A marker only: it changes no figure and decides nothing. */
export const HuddleFlagSchema = z.object({
  id: z.string().min(1),
  week: WeekSchema,
  flaggedBy: z.string().trim().min(1).max(80),
  flaggedAt: z.iso.datetime(),
});
export type HuddleFlag = z.output<typeof HuddleFlagSchema>;

export const OutboxRowSchema = z.object({
  id: z.string().min(1),
  sentAt: z.iso.datetime(),
  week: WeekSchema,
  channel: z.enum(["whatsapp", "teams"]),
  to: z.string().trim().min(1).max(120),
  text: z.string().trim().min(1).max(1200),
  approvedBy: z.string().trim().min(1).max(80),
});
export type OutboxRow = z.output<typeof OutboxRowSchema>;

// ---- Seeded demo history (data/synthetic/demo-history.json) -------------------------------------------

export const DemoHistorySchema = z.object({
  meta: z.object({ kind: z.literal("synthetic"), note: z.string().min(1) }),
  entries: z.array(
    z.object({
      id: z.string().min(1),
      week: WeekSchema,
      decidedOn: IsoDateSchema,
      approvedBy: z.string().trim().min(1).max(80),
      /** Which side the rule allocated first. */
      servedSide: z.enum(["internal", "external"]),
      projectId: z.string().min(1),
      /** Internal first: days of handover slip avoided for the project. External first: 0, because the project had float. */
      daysAvoided: z.number().int().nonnegative(),
      customerId: z.string().min(1),
      /** The outside order: pushed back a week when the project went first, allocated first when the project had float. */
      volumeM3: z.number().positive(),
      note: z.string().min(1),
    }),
  ),
  provenance: z.record(z.string(), z.string().min(1)),
});
export type DemoHistory = z.output<typeof DemoHistorySchema>;

export type SynthParams = z.output<typeof SynthParamsSchema>;
export type DeckStoryParams = z.output<typeof DeckStoryParamsSchema>;
export type FirmOrder = z.output<typeof FirmOrderSchema>;
export type ScenarioRequest = z.output<typeof RequestSchema>;
export type SyntheticScenario = z.output<typeof SyntheticScenarioSchema>;

// ---- Inbox samples (data/synthetic/inbox-samples.json) -------------------------------------------
// Invented, WhatsApp-style messages with hand-written expected readings ("gold"). The rules and the gold are
// written by the same author, so agreement proves behaviour, not real-world accuracy (ADR D-16).

const Cell = <T extends z.ZodType>(value: T) => z.tuple([value.nullable(), ConfidenceSchema]);

export const GoldLineSchema = z.object({
  customer: Cell(z.string()),
  product: Cell(z.string()),
  volumeM3: Cell(z.number()),
  neededBy: Cell(IsoDateSchema),
  reference: Cell(z.string()),
  tier: TierSchema,
  /** A phrase that must appear in the stated reason for the tier. */
  tierReasonIncludes: z.string().min(1),
  /** The known party this should resolve to, or null when it must stay ambiguous. */
  partyId: z.string().min(1).nullable(),
  partyCandidates: z.array(z.string().min(1)).optional(),
  /** Set when a plain rules extractor is expected to be unable to read this line correctly (documented, not hidden). */
  expectRulesLimit: z.string().min(1).optional(),
});

export const InboxMessageSchema = z.object({
  id: z.string().min(1),
  channel: z.enum(["whatsapp", "excel"]),
  receivedAt: IsoDateTimeSchema,
  sender: z.string().min(1),
  text: z.string().min(1),
  gold: z.object({
    lines: z.array(GoldLineSchema),
    needsPerson: z.boolean(),
    relatesTo: z.object({ id: z.string().min(1), kind: z.enum(["duplicate", "confirms"]) }).optional(),
    flags: z.array(z.string().min(1)).optional(),
  }),
});

export const InboxFileSchema = z
  .object({
    meta: z.object({
      kind: z.literal("synthetic"),
      note: z.string().min(1),
    }),
    messages: z.array(InboxMessageSchema).min(1),
  })
  .superRefine((f, ctx) => {
    const ids = f.messages.map((m) => m.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path: ["messages"], message: "Duplicate message id" });
    f.messages.forEach((m, i) => {
      if (m.gold.relatesTo && !ids.includes(m.gold.relatesTo.id)) {
        ctx.addIssue({ code: "custom", path: ["messages", i, "gold", "relatesTo"], message: `Unknown message ${m.gold.relatesTo.id}` });
      }
    });
  });

export type GoldLine = z.output<typeof GoldLineSchema>;
export type InboxMessageRecord = z.output<typeof InboxMessageSchema>;
export type InboxFile = z.output<typeof InboxFileSchema>;

// ---- Business-case inputs (data/synthetic/value-inputs.json) ---------------------------------------
// Assumed low/base/high bands for the /value worked example. Each says why and what real data replaces it.

const AssumedBand = z
  .object({
    low: z.number().nonnegative(),
    base: z.number().nonnegative(),
    high: z.number().nonnegative(),
    unit: z.string().min(1),
    why: z.string().min(1),
    replaceWith: z.string().min(1),
  })
  .refine((b) => b.low <= b.base && b.base <= b.high, { message: "Band must satisfy low <= base <= high" });

export const ValueInputsSchema = z.object({
  meta: z.object({ kind: z.literal("synthetic"), note: z.string().min(1) }),
  excessStockWeeksOfOutput: AssumedBand,
  shortWeeksPerYear: AssumedBand,
  outsideM3LostPerShortWeek: AssumedBand,
  delayDaysPerYear: AssumedBand,
});

export type ValueInputs = z.output<typeof ValueInputsSchema>;

/** Hand-written capacity questions with their expected readings, for the "ask the board" readers' evaluation (ADR D-25). */
export const AskQuestionsFileSchema = z.object({
  meta: z.object({ kind: z.literal("synthetic"), note: z.string().min(1), asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }),
  questions: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1),
        /** What a careful reader should take from the words. null = the words do not say it (a reader must not invent it). */
        gold: z.object({ volumeM3: z.number().int().positive().nullable(), week: z.string().regex(/^\d{4}-W\d{2}$/).nullable(), place: z.string().nullable() }),
        /** Why the case is in the set, in plain words. */
        why: z.string().min(1),
      }),
    )
    .min(1),
});

export type AskQuestionsFile = z.output<typeof AskQuestionsFileSchema>;

// ---- The deck's two add-ons (ADR D-31) --------------------------------------------------------------------

/** Construction programmes for the demand early warning: arithmetic from wall areas, not a forecasting model. */
export const ProgrammesFileSchema = z.object({
  meta: z.object({ kind: z.literal("synthetic"), note: z.string().min(1) }),
  programmes: z.array(
    z.object({
      projectId: z.string().min(1),
      /** When the programme was received: how early it could have warned. */
      issuedOn: IsoDateSchema,
      stages: z.array(z.object({ stage: z.string().min(1), weeks: z.array(WeekSchema).min(1), wallAreaM2: z.number().nonnegative(), blockThicknessMm: z.number().positive() })).min(1),
    }),
  ),
});
export type ProgrammesFile = z.output<typeof ProgrammesFileSchema>;

const Why = z.string().min(1);
/** Outside customers' order records for the reliability profile. */
export const CustomerRecordsFileSchema = z.object({
  meta: z.object({ kind: z.literal("synthetic"), note: z.string().min(1) }),
  assumedWalkChance: z.object({ low: z.number().min(0).max(1), high: z.number().min(0).max(1), why: Why }).refine((b) => b.low <= b.high, "low must not exceed high"),
  confidenceZ: z.object({ value: z.number().positive(), level: z.number().gt(0).lt(1), why: Why }),
  records: z.array(
    z
      .object({
        customerId: z.string().min(1),
        ordersPlaced: z.number().int().nonnegative(),
        ordersChanged: z.number().int().nonnegative(),
        waitOffers: z.number().int().nonnegative(),
        waitOffersDeclined: z.number().int().nonnegative(),
        avgDaysToPay: z.number().nonnegative(),
      })
      .refine((r) => r.waitOffersDeclined <= r.waitOffers && r.ordersChanged <= r.ordersPlaced, "declined must not exceed offers; changed must not exceed placed"),
  ),
});
export type CustomerRecordsFile = z.output<typeof CustomerRecordsFileSchema>;
