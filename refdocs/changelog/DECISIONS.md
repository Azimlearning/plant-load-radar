# Architectural Decisions — Plant Load Radar

> Record decisions here so they aren't re-debated in future sessions.
> Format: **Decision** → **Why** → **Trade-offs / what was rejected**.
> Canonical one-line list lives in `refdocs/plant-load-radar-PRD.md` §7; this file expands the load-bearing ones under the same id.

An ADR is worth writing when the decision (a) is expensive to reverse, (b) will look arbitrary to a future reader, or (c) had a real alternative someone will propose again. Everything else is just a commit message.

Pitch-phase decisions (context D01–D24) are in `refdocs/context/05_DECISIONS.md` and are not duplicated here; the ones that bind the build are re-stated below under project ids.

D-05, D-06, D-08 and D-09 were first written earlier on 2026-10-08 and **revised the same day** after the user corrected the stack, data and timing assumptions. The superseded wording is described in each entry's "Revision" line and in the changelog.

---

## D-01 — The solution is Plant Load Radar 2.0 (2026-10-08, from context D13/D18/D20)

**Decision:** Build the rule + decision rights + board + 4-agent AI layer described in `context/03_PROJECT_PLANT_LOAD_RADAR.md`. Serve whichever request has more ringgit at stake; scheduler applies it weekly; 30-minute huddle for exceptions; one board of committed demand vs capacity.
**Why:** The real brief is about allocation, decision rights, messy data and cash outcomes — not forecasting. Won council rounds 2–4.
**Trade-offs / rejected:** Forecast dashboard (ignores the conflict; data too messy); knowledge-graph copilot (premature with paper/WhatsApp data); order-promising agent that decides (accountability); pricing/demand shaping (needs a transfer-price policy the brief rules out). See `context/06_COUNCIL_DEBATES.md`.

## D-02 — Forecasting and AI-decides-allocation are out of scope (2026-10-08, from context D19/D20)

**Decision:** No forecasting model and no automatic AI allocation in the MVP. The deck tells the panel both are "still premature"; the build must not contradict the deck.
**Why:** Data is on paper, WhatsApp and spreadsheets; someone must stay accountable for allocation.
**Trade-offs:** Less "wow" than a forecast chart. Mitigation: the agent layer and the "ask the board" Q&A carry the AI story. **Note:** D-06 allows a *trained model that generates realistic demo data*; that is data tooling, not a forecasting feature, and its output is never presented as a forecast.

## D-03 — Only the deterministic calculator produces displayed numbers (2026-10-08, from context D20)

**Decision:** Every ringgit / m³ / day figure shown to a user is computed by `src/core/`. LLMs write the words around numbers they are handed. A test (P3) asserts that numbers in agent output are a subset of calculator output.
**Why:** The pitch's central promise: "agents do the legwork, a calculator does the maths, people make the call." A model-produced figure would break it.
**Trade-offs:** Agents need tool-calling plumbing; free-text answers are constrained. Worth it.

## D-04 — Human checkpoint on every send and every ledger entry (2026-10-08, from context D20)

**Decision:** No auto-send, no auto-approve flag. The scheduler approves outgoing messages and ledger writes.
**Why:** Accountability; it is the guardrail the pitch showed (slide 7).
**Trade-offs:** One extra click per decision. Accepted.

## D-05 — MVP stack: a web app — Next.js + TypeScript, pure-TS core, file-based data (2026-10-08, revised same day; CONFIRMED)

**Decision:** Next.js (App Router) + TypeScript on Node, with npm. `src/core/` is pure TypeScript (no framework, no network, no LLM). Data are JSON/CSV files in `data/`, validated by zod at load time; the ledger is an append-only file. Tests with vitest; lint with ESLint and `tsc --noEmit`. Agent orchestration library (LangGraph.js vs the Vercel AI SDK) is chosen in P2 after reading current docs, with its own ADR. An optional Python + uv `pipeline/` exists only if a trained model is actually used (D-06). Power Apps / Excel / SharePoint / Power Automate remain the **production path** the deck describes, not part of the MVP.
**Why:** The user said they are unsure of the stack, that nothing is tied to Power Apps, and that "maybe it is simpler to use webapp tech stack". A web app is the simplest thing that gives a scheduler-grade screen and can be shown from a link; one language for core, agents and UI is cheaper for a team of 5 with unknown skills than two. Node 24.11.0, npm 11.6.1 and pnpm 10.12.1 are present on the lead's machine (checked 2026-10-08). The core being pure TS keeps it trivially testable and unable to call a model.
**Revision:** the first version of this ADR chose Python + uv + LangGraph + Streamlit. Replaced because the user prefers a web-app stack; Streamlit would also have pinned the team to Python for the UI.
**Trade-offs / rejected:**
- *Python + Streamlit:* fastest to a first screen for a data person, but a weaker "real product" feel and a Python-only team assumption. Rejected for the user's web-app preference.
- *Follow the deck exactly (Power Apps + SharePoint + Power Automate):* most faithful to slides 3 and 9, but licence- and tenant-dependent and hard for five people to parallelise. **Tension:** the deck says "built in Excel and Power Apps" — see PRD OQ-04.
- *Next.js front-end + Python (FastAPI) back-end:* clean split, but two deploys and two toolchains for a demo. Rejected (rule 8).
- *Database:* not needed for a demo on file data. **Caveat:** serverless hosts (including Vercel) have ephemeral/read-only filesystems, so an append-only ledger *file* will not persist when hosted. For the demo, either keep the ledger in memory/browser storage, or pick storage in P4 alongside D-09.
- *pnpm over npm:* pnpm is installed on the lead's machine, but npm ships with Node so teammates need nothing extra (rule 8).
**Scaffold settings (P0 Task 1):** `cacheComponents` and `partialPrefetching` (opt-in flags the scaffolder enabled) are turned **off** because they make server code stricter about dynamic data and this demo reads local files (rule 8); fonts use the system stack so the demo builds offline; `@types/node` is `^24` to match the runtime and satisfy vitest 5's peer range; vitest uses Vite's native `resolve.tsconfigPaths` instead of a plugin.
**Confirmed:** user, 2026-10-08: "for solution or tech stack just use most suitable." Claude's judgement is Next.js + TypeScript; no longer provisional. Reopen only with a new ADR (for example if it emerges that the team cannot work in TypeScript).

## D-06 — Data policy: Chin Hin gives no data; public, model-generated or synthetic only; no hard-coded data; manifest enforced (2026-10-08, revised same day)

**Decision:** Chin Hin has provided no data whatsoever and none is assumed. Every dataset in the project is one of:
- **`public`** — public information found by deep research (government statistics, filings, published rates, press), with URL, licence and retrieved date;
- **`model-generated`** — produced by a model *we* trained on public data, recorded with the model's training sources, code path, seed and limits;
- **`synthetic`** — seeded, config-driven, realistic data, recorded with its seed, config file and what it was calibrated to.

There is no `real` kind. Each file under `data/` has a row in `data/MANIFEST.md`; loaders refuse unmanifested files; no figure is hard-coded in code, prompts or UI. `data-steward` owns the manifest and does the research. The pitch must say plainly that the demo does not run on Chin Hin's data.
**Revision:** the first version preferred "real" data, reserved a gitignored `data/private/` for Chin Hin files, and treated Chin Hin sharing data as a possibility (old OQ-06). All of that is removed.
**Why:** User, 2026-10-08: "Chin Hin has given no data whatsoever; everything we will use will either be public information (you will deep research) or data from a model we trained or synthetic data." Honesty with the panel matters more than realism claims.
**Trade-offs:** Order-level plant data does not exist publicly, so the order stream will be model-generated or synthetic and the demo proves the *logic*, not the numbers. Mitigation: calibrate to public aggregates and say so. A trained model adds a Python/data toolchain and a model card to maintain — only build it if the research shows a defensible training source (rule 8).

## D-07 — One repo, one surface; pitch pack kept as read-only context (2026-10-08)

**Decision:** Single repo, single app. The 16 pitch-pack files are unzipped to `refdocs/context/` and treated as read-only founding context. When it conflicts with the PRD, the PRD wins and the conflict is surfaced.
**Why:** User asked to unzip the docs for the project; the PRD paraphrases them and paraphrase loses detail.
**Trade-offs:** Context files can go stale (e.g. interview date). Accepted; they are history, not status.

## D-08 — LLM behind one provider interface in `src/llm/`; cheapest workable model; provider ASSUMED Anthropic (2026-10-08, revised same day)

**Decision:** A single TypeScript module `src/llm/` is the only place that talks to a provider; the model name comes from `PLR_LLM_MODEL`; default to the cheapest model that passes the P2 extraction tests. Provider `ASSUMED:` Anthropic (`ANTHROPIC_API_KEY`); swappable. The key is read server-side only — never in a `NEXT_PUBLIC_*` variable or a client component.
**Revision:** was `llm.py` under the Python stack.
**Why:** User chose "small pay-per-use budget"; no provider was stated. Anthropic is a placeholder pending the team's call.
**Trade-offs:** The abstraction is more code than calling an SDK directly; it is small and keeps the budget lever and a provider switch open.

## D-09 — Deploy target deferred (2026-10-08, revised same day)

**Decision:** Build first; keep the app runnable locally with `npm run dev`; choose the deploy target in P4. A web app makes a hosted demo link straightforward (Vercel is the obvious candidate), but nothing is committed to it now.
**Why:** User: "decide later, build first."
**Trade-offs:** A hosted demo may take a day to set up late, and the ledger persistence caveat in D-05 must be solved then. Mitigation: keep the app stateless apart from files, and record a backup demo in P4.

## D-10 — Seven subagents (2026-10-08)

**Decision:** doc-keeper, feature-planner, test-runner, ui-reviewer (standard), plus **data-steward** (deep research on public data, the trained-model/synthetic pipeline, no hard-coding, owns `MANIFEST.md`), **ceo-pitch-advisor** (business side, best pitcher and advisor to win) and **idea-catalyst** (sharp ideas and honest feedback), as the user requested.
**Why:** Matches the work: a 5-person team, a data-honesty rule, and a pitch that decides the outcome.
**Trade-offs:** The catalog advises 2–4 because each definition costs context every session. Seven exceeds that; if the cost bites, drop `ui-reviewer` and `test-runner` first (tests run via plain `npm test`).

## D-11 — This is a demo/MVP for the pitch, and planning is by order, not by date (2026-10-08)

**Decision:** The product exists to make a convincing, honest pitch. Scope is the week-43 walk-through end to end on public / model-generated / synthetic data. Production concerns (auth, multi-tenancy, real WhatsApp or Power Automate integration, multi-plant, hardening) are out. Planning uses phase order and exit criteria only — no target dates, no deadline arguments.
**Why:** User, 2026-10-08: "its also just a demo/MVP for the pitching itself" and "its all rolling and flexible basis so don't focus on timing."
**Trade-offs:** Nothing forces a stop; scope creep is guarded instead by the hard constraints, PRD §5 Non-Goals and the "never build the second thing before the first is green" rule. If the team ever needs a date, the user supplies it.

## D-12 — Pitch framing defaults from the secondary research (2026-10-08)

**Decision:** Because the team could not answer OQ-13/14/16/17 (user: "not sure how to answer any of them"), these defaults apply until someone with better information overrides them:

1. **Capacity story (OQ-13):** never claim Chin Hin has a shortage today. Say: *"when capacity binds — in a specific plant, product or week — here is how the decision is made, and the same comparison tells you what to do with slack."* This combines framings 1 (scarcity is local) and 3 (the rule also directs spare capacity) from `research/01` §2. Framing 2 (ramp-up) is mentioned only if the third plant is confirmed as ramping.
2. **ERP (OQ-14):** present Plant Load Radar as the capture-and-decision layer *beside* the ERP: it handles WhatsApp/paper orders the ERP never sees, decides, and hands clean order lines and a decision ledger to whatever system of record Chin Hin uses. Never imply the ERP is Microsoft; never claim to replace or compete with Kingdee's AI Quotation Agent.
3. **Third plant (OQ-15):** do not state that 2.2M m³ is running. Say "once the third line is at full rate" and use the 1.2M m³ figure for anything described as today.
4. **LAD (OQ-16):** present RM82k/day only as a labelled upper-bound illustration. Do not state that a materials delay *causes* LAD; say it *can* contribute where a unit's handover would pass its deadline. Add a schedule-sensitivity factor to the delay-cost card in P0.
5. **Autonomy ladder (OQ-17):** adopt it. Stage 1 (the demo): agents prepare, a person approves. Stage 2 (shown as roadmap only): auto-approve inside a ringgit threshold once the ledger shows the rule matches human choices. Stage 3: autonomous within guardrails. The demo builds Stage 1 only (consistent with D-02/D-04); Stages 2–3 are a slide, not code.

**Why:** the research (`refdocs/research/`) shows each default is the safest honest reading of public evidence: capacity is being added into a soft market (so a shortage claim is attackable); Chin Hin is deploying a Kingdee ERP with AI agents; the third plant's status is unconfirmed; LAD mechanics are per buyer and post-deadline; and Chin Hin's own AI ladder ends in agentic workflows, so "premature" reads better as a stage gate.
**Trade-offs:** (1) is less dramatic than "plants are overloaded"; (4) weakens the biggest number on slide 4 — a judge who attacks it finds it already caveated; (5) promises a roadmap the team won't build. All are cheaper than being caught overclaiming.
**Still open (facts, not choices):** whether the third plant is commissioned (OQ-15) and whether materials shortages extend LAD (OQ-16) — find out via `data-steward` (company releases, Bursa filings) and, for LAD, a short legal read or a Chin Hin question at the pitch.

## D-13 — How the allocation rule is implemented (2026-10-08, P0 Tasks 6–7)

**Decision:** `src/core` implements the rule from context `03` §2 with these precise meanings:
1. **Value at stake = RM lost by deferring a request one more week.** Internal: `slipCostRM(card, 7)` — days of handover slip beyond *deadline + buffer*, times (price × 10% ÷ 365 + idle site cost). External: contribution margin + loss risk. The context example compared "RM82k per day" with "RM18k total"; pricing both as the cost of one more week makes them comparable (the example still holds: ≈RM575k vs RM18k).
2. **Schedule sensitivity (0–1)** is the days of handover slip caused by one day of material delay; delay cost applies only to the part of the slip that crosses deadline + buffer. This implements the "labelled upper bound" decision in D-12: RM82k/day is what you get at sensitivity 1 with the whole block past its deadline.
3. **Close call:** `abs(a − b) ≤ 10% × max(a, b)`. The group of requests within the band *of the current highest value* is ranked by earliest confirmation date, then id. A pairwise banded comparison is not transitive (A≈B, B≈C, A≉C) and would make results depend on sort internals.
4. **Weekly, whole-request, work-conserving:** weeks are processed earliest first; committed capacity (firm orders + active reservations) is never taken back; a request that does not fit carries into the next week and competes again (move before refuse; "unplaced" only if no week in the horizon has room); if the top-ranked request does not fit, a smaller lower-ranked one may still be served so capacity is not left idle. Requests are never split.
5. **Reservations** lapse after their release date unless the call-off is confirmed; a confirmed call-off is a firm order, so it is not also counted as a reservation.
6. **Pre-build** (AAC only, caller decides) fills short weeks from the nearest earlier spare without ever holding more than a stock cap at the end of any week.
7. **Weeks are ISO labels** (`"2026-W43"`), compared as strings; dates are ISO `YYYY-MM-DD`, computed in UTC.

**Why:** each choice removes an ambiguity that would otherwise be decided silently in code; all are covered by tests, and five deliberately planted bugs were each caught by the suite (boundary off-by-one, close-call band, delay-cost start day, reservation lapse, committed capacity ignored).
**Trade-offs / rejected:**
- *External value = full margin* is pessimistic: if the customer merely waits a week, the margin is not lost. It biases the rule slightly toward outside orders, i.e. toward the plant's commercial side, and the deck's example is unaffected. Alternative (probability-weighted loss) needs data we do not have. **ASSUMED** until a better basis exists.
- *Splitting requests* across weeks: more realistic for divisible product, but ranks and prices get ambiguous; rejected for the demo (rule 8).
- *Strict priority (never serve a lower-ranked request first)*: can strand capacity; rejected in favour of work-conserving.
- *Weekly granularity*: ready-mix is dispatched daily and precast by mould slot; the same code can run on days or slots by changing the label, but only weekly AAC is shown.

## D-14 — No trained model for demo data; seeded synthetic generator calibrated to public series (2026-10-08, P0 Task 4)

**Decision:** The demo's order stream and cards are produced by a plain, seeded, config-driven generator (`synthetic`), calibrated to the public series in `data/public/`. No model is trained and `pipeline/` is not created. The `model-generated` data kind stays legal in the manifest for a future case.
**Why:** The OQ-11 gate (D-06) required a defensible public training source. Task 4 found none: no public plant-, order- or utilisation-level data exists (see the manifest's "Searched and not found" table), and the public series that do exist are aggregates — 46 quarterly points of construction GDP and about 390 monthly points of one price index. A model trained on 46 points would add a Python toolchain and a model card while adding no information a seeded generator with documented parameters does not already carry, and it would be harder to explain to a panel. Rule 8: prefer the cheaper option.
**Trade-offs:** The generator's demand dynamics are assumptions anchored to public aggregates (scale, regional split, seasonality, price trend), not learned from data; the pitch says so. Revisit only if a genuine order-level public dataset appears.
**OQ-10 verdict:** order-level data is not findable. **OQ-11 verdict:** a trained model is not justified.

## D-15 — How the board is built and what it will and will not show (2026-10-08, P1)

**Decision:**
1. **View-model + dumb component.** `src/data/board.ts` computes and formats everything; `src/app/board.tsx` only lays out strings from it and does no arithmetic. Every number is produced through a `Figures` registry that records it, and a test renders the page to HTML and fails if any figure a reader can see or hear (text, tooltips, aria labels) is missing from the registry. This is hard constraint #1 made mechanical in the UI. It was checked by planting a typed-in `RM246,000` and a computed number in the component; both were caught.
2. **Only KPIs with a real source today.** Weeks short, decisions waiting and largest shortage are shown. The deck's "protected this month" and "orders to check" tiles are **left out**, not stubbed with zeros: they need the ledger (P3) and intake (P2) and would otherwise be invented numbers.
3. **Approve and Change are inert**, visibly disabled with the reason beside them. Writing the ledger is a later phase and must be human-gated (D-04); a live-looking button that does nothing would mislead.
4. **Pre-build is a shown alternative, not hidden and not the default answer.** The card leads with the rule's decision given today's capacity and then shows what building ahead (within a stock limit) would change. The stock limit is an **assumed, visible parameter** (`planner.stockCapM3` = 1,000 m3). Measured on the committed scenario: below 500 m3 Contractor B is still pushed out; from 500 m3 B is served but two other requests are pushed instead (building ahead changes who loses, not only whether someone does); at 2,000 m3 or more the week-43 contest disappears. The cap is set where the contest remains, and this is stated on screen.
5. **A hand-written SVG chart, no chart library.** A diverging bar (spare above the line, short below) per the dataviz skill: two poles validated with the skill's script in light and dark (CVD separation ΔE about 19 to 22), bars at most 24px with rounded data ends, hairline solid grid, direct labels only on short weeks and the largest spare week, a legend, and a table twin. Short versus spare differs by direction and label, not colour alone. Text never wears a series colour (a small red label failed contrast at 3.85:1 in light mode and was changed to a text token with a red dot).
6. **Static page.** `/` is prerendered at build from the committed scenario through the manifest-enforcing loader; no runtime file reads.

**Why:** the pitch's promises are "numbers come from the calculator" and "people make the call"; each choice above keeps the screen from quietly breaking one of them, and the plan's own risk table named the pre-build question as the thing most likely to make the demo dishonest.
**Trade-offs / rejected:** a chart library (more weight, harder to verify); a client-side week selector (the page would stop being static and the honesty check would need a browser); showing pre-build's stock cost in ringgit (needs a placeholder price and a low-authority carrying rate, so it would overstate precision); stubbing the two missing KPIs (fabrication). The phone layout scrolls the chart sideways (with a hint) rather than shrinking text to unreadable size.

## D-16 — How capture is built: rules first, model second, grounding always; no framework; photos deferred (2026-10-08, P2 plan)

**Decision:**
1. **Offline-first, rules before model.** A deterministic extractor handles clean messages and is the baseline and the fallback. A model extractor (behind a one-method client interface in `src/llm/`) handles what rules cannot. Both emit the same typed output.
2. **Grounding is a separate, mandatory step after every extractor.** A field may be `confirmed` only if its value can be found in the message text; otherwise it is downgraded to `inferred` or `missing`. It never raises confidence. This is what makes "if the AI isn't sure, it asks; it never guesses" mechanical.
3. **No orchestration framework in the MVP.** The pipeline is four plain, typed steps (extract, ground, match, decide-needs-a-person). The deck's "LangGraph or Microsoft Foundry" stays the production path (the same honest-framing rule as PRD OQ-04: say the demo is a hand-built pipeline and the production path is a graph or Foundry).
4. **Photos of paper delivery orders are deferred.** There is no real photo corpus, no key to run a vision model, and synthetic images would prove nothing; the text path emits the schema a vision step would later feed. PRD §6 P2 exit criteria are amended accordingly.
5. **No live-model claims without a live run.** There is no API key in this environment. The model path is tested against a scripted fake (plumbing, validation, grounding, caps, cache); `npm run eval:llm` is a separate command that refuses to run without a key and reports differences, never a headline accuracy. Until it has run, STATUS says "live path not run".
6. **Cheapest model first, hard spend caps, a cache** (rule 8, D-08). The model id and structured-output method are chosen in P2 Task 5 from the current docs, not from memory.

**Why:** the project's own constraints (no hard-coded numbers, nothing sent or committed without a person, honest data) apply to the AI layer too, and a model that cannot be checked offline cannot be trusted on stage. A framework adds a dependency and a learning curve for four steps; a vision pipeline with no real images adds a claim with no evidence.
**Trade-offs / rejected:** LangGraph.js or the Vercel AI SDK now (more weight than the problem needs; revisit in production); model-only extraction (cannot be run or tested without a key, and costs per message); trusting the model's own confidence labels (the point of grounding is to not rely on them); synthetic photos (look like evidence, are not). **Known weakness:** the rules and the gold labels share an author, so accuracy on the samples is optimistic; results are reported as behaviour checks, not accuracy.

## D-17 — Prototype first, business side next: re-scope P2 and add a business-case phase (2026-10-08)

**Decision:** The end goal is a **working prototype for the pitch**, and the business side is what needs refining (user, 2026-10-08). So:
1. **P2 is cut to the demo-critical path:** rules-based intake, the grounding check, matching, the pipeline, the inbox screen and the board's "Orders to check" tile. All of it works offline.
2. **Deferred until an API key exists:** the LLM client, spend caps, cache, the model extractor and the eval harness (P2 Tasks 5 and 6). They cannot be demonstrated without a key, and building more unverifiable machinery is gold-plating. The inbox labels its reader honestly as a rules reader; the model path is described as the next step, not shown.
3. **New phase P2b, the business case:** a `/value` page that quantifies what today's arrangement costs (working capital in excess stock, margin lost on missed outside orders, project delay days), using the calculator, the public parameters in `data/public/`, and low/base/high bands — the brief's "quantify it and show your working" ask, which the prototype does not yet answer. Then a business-side refinement pass with the CEO/pitch advisor agent (business case, pilot plan, success measures, Q&A).
4. **Engineering stops short of polish.** From here each task must serve either the demo walk-through or the business case.

**Why:** the pitch is judged on the decision, the owner, the board and the business outcome, and on honesty about data. A live-looking model integration with no key adds risk and no pitch value; the missing quantification is a direct gap against the brief.
**Trade-offs:** the demo's Intake is not an LLM, so the pitch must say so plainly ("a rules reader today; a model reader is the next step"), which slightly weakens the "agentic" slide; the cost is smaller than being caught implying a live model. If the team gets a key, Tasks 5 and 6 are still specified in the P2 execution doc and can be built then.

## D-18 — Decide & write: a file ledger, a server-recomputed approval, templated drafts (2026-10-08)

**Decision:**
1. **Ledger = an append-only JSON Lines file** (`PLR_LEDGER_PATH`, default `.ledger/ledger.jsonl`, gitignored), written only by a server action. It is runtime state, not project data, so it needs no manifest row; every load validates each line with zod and fails loudly on a bad one. No update or delete path exists.
2. **The server recomputes everything.** The approval form sends only the week, the mode (approve or change), the chosen request, a named approver and a note. The calculator produces the ringgit on both sides; any number in the request is ignored. One decision per week.
3. **A named person is required** (typed name, no auth: D-11). There is no auto-approve flag and no approval without a name (D-04).
4. **`LedgerRowSchema` is extended** to lists of served and deferred requests with their values, because the week-43 decision defers three requests and the P0 shape held one.
5. **Drafts are templated** behind a `Drafter` interface (D-17: no key, no live model). They are marked "not sent": there is no WhatsApp or Power Automate integration (D-11).
6. **"Ringgit at stake", not "protected".** The ledger page and board tile sum the value at stake in decisions taken, labelled as such; a "saved" or "protected" figure would be a benefit claim nothing has measured (business review, 2026-10-08).
7. **Ask the board answers fixed-shape questions** (can we take N m³ for a party in week W?) with the calculator, through a plain GET form. No free-text understanding is claimed.

**Why:** the pitch's central sentence is "people make the call". A button that visibly writes a validated, append-only record under a name is the cheapest honest proof of it, and recomputing on the server means the ledger cannot be made to say something the calculator did not.
**Trade-offs / rejected:** a database (more weight than a demo needs, rule 8); trusting the client's numbers (breaks hard constraint 1); a model for drafts or questions (no key; unverifiable). **Known weakness:** a file ledger needs a writable filesystem, so it works locally and with `next start` but not on static hosting; the deploy choice (P4) must account for it. A typed name is not identity.

## D-19 — Light app-shell UI, deck palette, and a per-browser ledger for the shareable deploy (2026-10-09)

**Decision:**
1. **Light theme only, app-shell layout** (top bar, left navigation, card canvas), in the pattern language of Microsoft 365 and Amazon seller tools, using the deck's own palette (brand green `1F6B45` for navigation and buttons, red `B03A2E` for the decision card). No logos or brand marks are copied.
2. **Chart colours stay blue (spare) and red (short).** The deck's green and red fail the colour-blind check (ΔE 5.8 under protanopia); position, labels and legend still carry the meaning.
3. **On Vercel the ledger is a per-browser cookie**, selected by `PLR_LEDGER_MODE=cookie` or the `VERCEL` variable. Every read re-derives each row from the scenario and drops any that does not match, so an edited cookie cannot display a figure the calculator did not produce. A "Start the demo again" button exists in cookie mode only. Locally the append-only file ledger (D-18) is unchanged.
4. **Deploy from the GitHub repo.** The `data/` files are included in the server bundle explicitly because they are read at request time.

**Why:** the demo has to be openable by judges without a shared writable file, and one judge's approval must not change what the next judge sees. A cookie is the cheapest per-visitor store (rule 8): no database, no secret to configure.
**Trade-offs / rejected:** a hosted database (more setup, a secret, shared state); `/tmp` on the function (shared and ephemeral, so judges would see each other's decisions); a dark theme (the user asked for light); the deck's green for spare bars (fails the colour-blind check). **Known weakness:** a cookie ledger is not append-only at the server level, and a visitor can clear it; it is the visitor's own demo state, and nothing outside their browser is affected.

---

## D-20 — Align the demo to the revised deck's numbers; build-ahead-covered weeks are not decisions (2026-10-16)

**Decision:**
1. The app's scenario becomes a **deck-story** scenario (`data/synthetic/deck-story.json`), derived from the generated scenario plus `deck-story-params.json`: weeks 41 to 46 with the slide-9 spare figures; Project A from RM530m (an upper bound: Avantro's GDV, as slide 7 says) with a 3-day slip for a week's wait; Contractor B from an illustrative RM167k order; every outside customer at the 10.8% AAC and precast PBT margin (public, Q2 FY26). The 12-week generated scenario stays as the stress case the unit tests use.
2. **Outside margin is the segment PBT margin**, as slide 15 states, replacing D-13's "PBT plus an assumed fixed-cost share". PBT is the lower number, so it tilts the rule slightly toward internal projects; the float what-if and the ledger show both sides, so the tilt is visible.
3. **A short week that building ahead fully covers is shown as covered, not as a decision** (slide 9: "one is already covered by pre-build, the other needs a call"). It is a proposed production plan the huddle confirms; this screen changes nothing.
4. The slide rounds (RM145k × 3 = RM435k); the app shows the exact figure and its working (RM145,205 a day × 3 days = RM435,616).

**Why:** the user asked (2026-10-16) for the prototype to match the revised deck, and a judge who has read the slides must not see different numbers. **Rejected:** keeping the generated numbers and explaining the gap (the user chose alignment); editing the deck (read-only for us).
**Trade-off:** two scenarios to maintain. Kept cheap by deriving one from the other and testing both.
**Superseded in part:** D-13 assumption 11 and the fixed-cost share for the demo scenario only; the rule itself is unchanged.

---

## D-21 — The model layer: cheapest model, behind guards, off by default; no trained model for the MVP; chart colours (2026-10-16)

**Decision:**
1. **`src/llm/` is one provider interface** (`LlmProvider.structured`) with three implementations: the Anthropic SDK (server only), a record wrapper and a replay player. **Default mode is `off`**: the rules reader and the templates are used, so the app never needs a key and never breaks without one. Modes: `off`, `live`, `record`, `replay` (`PLR_LLM_MODE`).
2. **Model:** `claude-haiku-5-5`, the cheapest current model (CLAUDE.md rule 8; the claude-api skill's default of the most capable model is overridden by the user's "small pay-per-use" and the project rule). Adaptive thinking left at its default (omitted), effort `low`, no sampling parameters, structured outputs via the SDK's `messages.parse`, `refusal` handled. A per-run call cap (`PLR_LLM_MAX_CALLS`, default 60) is the cost brake.
3. **Guards, in order:** (a) the message is sent as data with fixed instructions; (b) the model returns each field with the exact words it came from; a field is `confirmed` only if those words are in the message; (c) the existing grounding step then demotes any value not found in the text; (d) the tier is set by rules code, not the model; (e) a photo's fields are capped at `inferred`; (f) the writer's text may contain no number that is not already in the template draft, else the template is used. Tests prove each guard with a scripted fake provider.
4. **No model result is claimed.** No key exists in the build environment: the live path has never run. `scripts/eval-llm.ts model` is the first live check; `scripts/eval-llm.ts rules` ran offline and is committed as the baseline a model must beat (`refdocs/evals/rules-reader.md`).
5. **Recordings are local files** (`.llm/`, gitignored): they are model output, not data we trained or generated, so committing one needs its own manifest decision.
6. **A trained model is not needed for the MVP.** The cheap reader is a rules reader plus an API model with grounding; the data is synthetic, so a trained model would learn our own generator. A small model *could* make sense after the pilot's first month, when there are real messages: a token-classification tagger for the five fields (quantity, date, party, product, reference), fine-tuned on a few hundred labelled WhatsApp and paper-DO lines, to cut per-message cost and keep messages on the plant's own machine. **Forecasting stays out of scope** (D19, D20). Revisit when real messages exist and the eval shows the API reader's cost or privacy is a problem.
7. **Chart colours (supersedes D-19 item 2):** spare is the deck's dark green, short is a coral with a diagonal hatch and a darker outline, so shape and position carry the meaning as well as colour. Measured colour distance under colour-blind simulation (Machado 2009, severity 1): protanopia 32.5, deuteranopia 49.0, tritanopia 90.6 (the deck's own green and red measured 5.8 under protanopia, which is why D-19 kept blue).

**Why:** the deck promises four agents with a human checkpoint and numbers only from tools; this is the smallest layer that makes that true and testable without a key. **Rejected:** a model that outputs figures; LangGraph (a plain typed pipeline is cheaper and readable; the deck says "LangGraph or Foundry"); committing recordings; raw `fetch` (the SDK is the supported path).
**Trade-off:** the live path is untested against the real API until someone with a key runs the eval.

---

## D-22 — Demo state beyond the ledger: as-of date, reserved slots, call-offs and the simulated outbox (2026-10-16)

**Decision:**
1. The scenario carries an **as-of date** (Monday of week 42, 9:42 AM, the day slide 10's message arrives). "Next week" in "ask the board" and which reservations are still active are read from it, never from the machine's clock, so the demo gives the same answer on any day.
2. **Reserved slots** (slide 7, guardrail 2) are committed volume until their release date, using the core's existing `committedForWeek`: free capacity on the board is after reservations. Two are seeded; a visitor can add a call-off only for a week at least `aheadWeeks` (4) ahead, which is Week 46 in the six-week horizon, so a call-off can never change the Week 43 decision. An unconfirmed slot is released 14 days before its week (ASSUMED: the deck says only "unused slots are released").
3. **Per-visitor stores** for call-offs and the outbox use the same two modes as the ledger (a file next to it locally, a cookie when hosted), are re-validated on every read, and are cleared by "Start the demo again". A cookie store is capped near 3.5 KB; a write that does not fit is refused.
4. **The outbox is simulated.** Recipients are fixed by the server from its own drafts; a person can change only the words, and the page says nothing was sent (hard constraint 2). "Send to the huddle" is a link to the huddle page, not a stored state.
5. **A short week that building ahead covers is not a decision** (D-20) and the **seeded history** (five invented decisions) feeds the board tile and the finance view; both are labelled illustrative.

**Why:** each is a slide-6 or slide-7 promise that needed a working analogue for a TRL 3 demo, at the lowest cost (rule 8): no database, no clock, no new rule. **Rejected:** a database (a secret and shared state); letting call-offs touch any week (they could change a recorded decision); real sending.
**Trade-off:** state is per browser; clearing cookies clears it. The 14-day release is an assumption a plant would replace.

---

## D-23 — Local development: a longer data horizon, huddle flags, number words, chat import, browser tests (2026-10-20)

**Decision:**
1. **Twelve weeks in the data, six on screen.** The deck story keeps weeks 41 to 46 exactly as slide 9 and adds six quiet scripted weeks (47 to 52: free capacity, no new requests). `displayWeeks` (6) in the scenario makes the board's chart and week table show the first six; `/board?weeks=all` shows twelve. The rule, decisions, KPIs and "ask the board" always use every week. Call-offs can now reserve weeks 46 to 52; they still cannot reach a decided week (a test reserves in three later weeks and asserts every recommendation is unchanged).
2. **Reserved slots are listed on the board** (slide 7, guardrail 2), through a shared `slotViews` in `src/data/slots.ts`.
3. **"Send to the huddle" is a stored marker**, not a link: a per-visitor flag (same store pattern as the outbox) set by a named person on a week that has a decision waiting. It changes no figure and decides nothing; the huddle lists flagged weeks first; recording the decision spends the flag.
4. **Bahasa Malaysia number words** ("seribu lima ratus kubik") are read by the rules reader as **inferred**, never confirmed, with the words quoted; words that disagree with digits are **conflicting**; unparseable words stay **missing**. English number words remain unread (documented limit, covered by a unit test). Sample msg-21's gold changed from "missing, rules cannot read" to "inferred 1,500"; the committed rules baseline moved from 15 right / 1 wrong to 16 / 0 on volume. "Invented and confirmed" stays 0.
5. **A pasted WhatsApp chat export** (iPhone and Android shapes, d/m/y Malaysian time) is split deterministically into messages and goes through the same pipeline; system and media lines are dropped; capped at 3,000 characters and 15 messages (`TRY_MAX_CHARS` rose from 1,500 so a short chat fits in a GET address). The sample chat is a new synthetic file with a manifest row.
6. **Playwright and axe as dev dependencies** for end-to-end tests run against the production build in cookie mode (the hosted mode), at desktop and phone width.

**Why:** each closes a gap the hand-off listed, at the lowest cost (rule 8): no database, no new rule, no model. The 22-message sample set stays fixed so the model evaluation is comparable. **Rejected:** adding messages to the 22-sample file (it feeds the inbox counts, the eval and the docs); a POST form for long pastes (a server action and a body parser for a demo box); recomputing the board from six weeks only (the rule must see the weeks a call-off can reserve).
7. **Margin sensitivity on `/pilot`:** a break-even (the margin an outside order would need to match the project's value) instead of a second margin figure, so no new assumed number is introduced. For the story week it is 261% of sales, so D-20's public PBT margin does not decide the call.

**Trade-off:** the rules reader's volume now beats the sample the model was meant to beat, so a live model run has less to prove on that row. A pasted export from another year is read faithfully and will mostly fall outside the board's weeks.

---

## D-24 — Model writer guard works both ways; good model answers are remembered per server run (2026-12-01)

**Decision:**
1. **The writer may neither add nor drop a figure.** A model text that leaves out any number the template held falls back to the template, as an added number already did. The not-sent line is not the model's to drop: if it is missing, it is appended to the model's text rather than discarding the rewording.
2. **An in-process memory of good answers** (`CachingProvider`, keyed like recordings, bounded at 200 entries, failures never kept, a hit re-checked against the schema and reported as zero tokens) sits in front of the live provider. Drafts and pending decisions are polished in parallel.
3. **The eval pairs lines by content**, and the live report prints its date and cost from a dated price table.

**Why:** a reply or brief that silently loses the ringgit at stake, or the line saying nothing was sent, breaks hard constraints 1 and 2 as surely as an invented figure. `/decisions` re-bought every draft on every render, one call after another (rule 8: cost; and a slow page in the demo). A positional eval would have scored a correctly-read but reordered message as all wrong and could have pushed the model choice up a tier for the wrong reason.

**Rejected:** parsing each figure's owner to catch two figures swapped between parties (fragile; the brief names each party beside its figure and a person approves every text); a shared cache (Redis, KV) across serverless instances (a demo with the model off on the hosted link; per-process is enough and free); a cross-request cache of failures (would pin a transient outage).

**Trade-off:** the writer falls back to the template more often (a reworded "two thousand" for "2,000" now fails); the template is always a correct, if plainer, text. The memory lives only as long as the server process.

---

## D-25 — A model reader for "Ask the board", behind the rules reader; red-team fixes to the intake and writer (2026-12-01)

**Decision:**
1. **The model may read an Ask-the-board question, never answer it.** The rules reader reads first; only when it cannot (unit synonyms such as "cubes" or "kubik", relative weeks such as "the week after next" or "minggu depan") and the model layer is on, the model reads. It returns a structured reading; this code applies the guards: the **volume's digits must be written by the asker** (a volume in words is not read), a quantity in another unit is refused, the week is a *reference* (week number, date, or weeks from now) that this code turns into an ISO week from the as-of date and bounds, a date must agree with its quoted words, and a place must be in the question. The calculator answers exactly as before, and the answer says which reader read the words.
2. **A gold set of 12 invented questions** with a manifest row, an eval that counts *invented* values per field, and a committed rules baseline. The live comparison waits for L1.
3. **Red-team fixes:** a message aimed at the reader that yields no order line goes to a person; a model that finds no order where the rules reader finds one does not win; the writer refuses digits from other scripts, amounts in words and links the draft did not have; closing tags in the data are neutralised.

**Why:** "Ask the board" was the last plain-words surface that was rules-only, and it fits hard constraint 1 if the model only reads. The model is called only on what the rules cannot read (rule 8). The red-team findings were each a way for a hijacked or simply wrong model to hide an order or put a figure on screen.

**Rejected:** reading volumes written in words (the number on screen would be the model's); letting the model compute the ISO week (date arithmetic belongs in code); a model that answers capacity questions in prose (the calculator answers); a model "matching" agent (matching stays deterministic and explainable); any allocation or forecast by a model (hard constraint 5).

**Trade-off:** a question with a volume in words gets "write it in m3" rather than an answer. The model reader is still unmeasured live; its value is unknown until L1 runs `npm run eval:ask:model`.

---

## D-26 — Option A visual system: quiet precision, five-item navigation, task-first Today screen (2026-12-07)

**Decision:**
1. **Theme (supersedes D-19 item 1's palette and font clause):** ground #F5F5F7, surface #FFFFFF, ink #1D1D1F, secondary #5E5E63, line #E5E5EA, accent #1A7F4B (hover #146B3E, tint #EAF4EE), short #B4440E with tint #FDF1EA, error #C4261D. System font stack led by `-apple-system` / SF Pro, then `Segoe UI`, Inter (only if installed), Roboto. No web font is downloaded, so the build stays offline (D-19's reason is kept). Light only.
2. **Chart colours (supersedes D-21 item 7):** spare = #3A3A3C charcoal, short = hatched orange (#E8A07A fill stripes on white, #B4440E outline). Lightness carries the difference as well as hue, and shape (hatch, below the line) carries it a third way.
3. **Navigation:** five top-level sections in a top bar: Today (/board), Inbox, Decisions, Ledger, Proof. Each section has a sub-navigation row for its other pages (huddle, ask, call-offs; try it; outbox; finance; cost of today, pilot, sources). The overview (/) is reached from the brand mark. Phones get a fixed bottom tab bar. No route changes, so every link and test keeps working.
4. **Today screen:** a summary line, the chart and the decision card share the first screen; build-ahead and the what-if move into tabs inside the decision card; covered weeks become one line under the chart.
5. **Overrides need a reason:** "Change" requires a reason code (customer commitment, programme changed, quality or spec, logistics, other); "other" requires a note. Stored on the ledger row as an optional `reason` so older rows stay valid.
6. **Removed patterns:** gradient top bar and hero, uppercase eyebrows, coloured left borders, identical card grids on the overview, monospace drafts, the duplicate synthetic badge.

**Why:** the impeccable-ux-audit scored the build 13/20: the decision was buried under seven sections, navigation was grouped by persona with 13 items, body text was 13 to 15 px, and the overview used template patterns. The user chose Option A from the style board ("cleaner and clearer", corporate standard, Apple-like).

**Rejected:** Option B (dark control room: harder to read in a projected pitch, needs a second theme); Option C (deck match: closest to the slides, but keeps the cream-and-gradient look the user wanted to leave); a web font (breaks the offline build).

**Trade-off:** the app no longer uses the deck's exact greens, so slides 18 and 19 need new screenshots. Measured colour-blind distance for the new chart pair: see the L10 execution doc (re-measured with the same method as D-21).

---

## D-27 — Backtest on invented weeks, on the pilot page; sensitivity on the decision card (2026-12-07)

**Decision:** the pilot page shows a backtest: twelve invented weeks built from the deck's week-43 contest, each with seeded float for every group project (-7 to 21 days) and seeded volumes (x0.6 to x1.4), decided by the rule and by three habits (first confirmed first, group projects first, outside orders first) through the existing `comparePolicies`. Parameters live in `data/synthetic/backtest-params.json` with a manifest row and a provenance note per parameter. The margin sensitivity moves to `src/data/sensitivity.ts` and also appears as a "How sure" tab on the board's decision card.

**Why:** the review found the demo proved the rule is faster, not that it is better. A same-weeks comparison answers that honestly without claiming a saving. Reusing the pilot page and `comparePolicies` is the cheaper option (rule 8): no new route, no new calculator.

**Rejected:** a new /backtest route (one more nav item); carrying waits into the next week (more realistic, but a second planner); calling the difference a saving.

**Trade-off:** each invented week is decided alone, so a request that waits does not crowd the next week. The note on the page says the weeks are invented and the pilot repeats this on real history in month 1.

---

## D-28 — L11 overhaul: Chin Hin-inspired admin shell, Overview landing, override audit, dataset moved 8 weeks to Dec 2026 (2026-12-07)

**Decision:** (1) a persistent left sidebar (232 px, collapsible to icons on desktop, a drawer under 64rem) with six areas: Overview, Requests, Allocation, Decision history, Data & scenarios, Settings; existing pages sit under these areas, none removed. (2) `/` becomes an operational Overview (four KPI cards, capacity chart, needs-attention list, recommended priority, recent decisions, dataset facts, a dismissible seven-step guide); the former overview moves to `/about`. (3) New `/requests` (search, filters, sort, details drawer), `/scenarios` (dataset facts plus a client-side what-if that runs the same `recommend()`; saved only in localStorage, resettable, never written to the ledger) and `/settings` (browser resets, governance labelled proposed). (4) Palette tokens: navy #0F172A, red #DE2228 for primary action and critical only, ground #F3F5F7; muted text darkened to #4B5A6E because the proposed #64748B fails AA on the ground. Supersedes D-26's green accent and five-item top bar. (5) An override stores the rule's own recommendation on the ledger row (`recommended`, optional in `LedgerRowSchema`) and the ledger page shows it beside the change. (6) The deck-story inputs move 8 weeks later (`shiftWeeks: 8` in `deck-story-params.json`, applied by `shiftScenario` in `src/data/deck-story.ts`): history ends Sun 6 Dec 2026, planning date Mon 7 Dec 2026, the contested week is 2026-W51 (deck "week 43"), the build-ahead week W50.

**Why:** the user's master prompt asked for a desktop-first admin dashboard in a Chin Hin-inspired palette, Overview as landing, a request table, transparent ranking, an auditable override and a dataset ending 6 Dec 2026 with today 7 Dec 2026. The user chose "Shift story to W50". 8 weeks, not 7: with 7 the contested week would be the current week, too late to allocate.

**Rejected:** a 7-week shift (contest falls in the current week); rewriting every page (kept business logic and pages, restyled through tokens and class names); a component library (offline build, bundle size); storing what-if scenarios on the server (would mix them with the demo history).

**Trade-off:** the deck and script say "week 43/44"; the app now says week 51/52 and dates in Dec 2026. Slide screenshots and the script need updating, and the demo notes must say so. The stress scenario (`scenario.json`) is unchanged. DO images (`/do-image/*`) still show October dates. Inbox sample messages carry receivedAt dates up to 14 Dec, after the planning date.

---

## D-29 — Art direction: navy instrument hero, the load strip as signature, editorial layout (2026-12-07)

**Decision:** a second visual pass on top of D-28, with no business-logic change. Character: exact, weighty, accountable. World: a plant production office (navy instrument panels, engineering grid paper, a schedule board). (1) Overview opens with a navy hero: status tag, the shortage as an oversized headline, a mono readout (free / requested / short) and the **load strip**. (2) The load strip (`src/data/load.ts`, `src/app/load-strip.tsx`) is the signature visual: one contested week's free capacity sliced into the requests the rule serves, unallocated capacity, a capacity tick, and red-hatched requests that move past it; its key lights up the matching segment on hover/focus through CSS `:has()`, so read-only pages stay free of buttons. It also appears on the board and decisions pages. (3) "Load by week" rows put every week on one scale (fits / spare / overhang past the tick). (4) Asymmetric editorial grids (8/4, 7/5) replace the uniform card grid; KPI tiles become one readout band; the priority list becomes a ranked queue with the lead decision in red; recent decisions become a timeline; empty states get a grid-paper treatment. (5) Type: uppercase mono 11 px labels, mono tabular figures, display-size headline; system fonts only (offline build). (6) Motion: segment and bar growth plus a translate-only page rise, all inside `prefers-reduced-motion: no-preference`.

**Why:** the user's prompt said the D-28 UI felt generic and flat. Five generic patterns identified first: identical bordered white cards; four equal KPI tiles; a bar chart that never showed capacity composition; flat type with no figure face; repeated icon-box rows.

**Rejected:** a web font (offline build rule); a client-side chart library for the strip (CSS and percentages from the model suffice, and keep pages script-free); an opacity fade on page entry (axe measured contrast mid-fade and failed 20+ pages, so the rise is transform-only).

**Trade-off:** the uppercase mono labels are a stylistic choice the unslop guidance warns against; kept short and only for section meta. Slide screenshots of the app predate this look.

---

## D-30 — "Control room" dark theme, chosen from three concepts; Arial, solid fills, no glow (2026-12-07)

**Decision:** supersedes D-29's light look (its structure, load strip and honesty rules stay). The whole app goes dark: deep navy panels (#0d1526) on a near-black engineering grid, rounded 14–20 px panels, white figures, red only for the primary action, shortage and the request served first. Overview opens with two panels: an alarm panel (status pill, the shortage as an oversized headline, the rule's lead, actions) and a capacity gauge (requested as a share of free capacity, e.g. 211%, with fits/past-capacity arcs and a free/requested/short readout). The load strip gets its own panel with key cards; "Load by week" becomes a **load skyline** (one column per week, bar = requested, white line = free capacity). The priority queue numbers 01–04 with the lead in red. Every other page is restyled through the same class names. Font: Arial everywhere, tabular figures (no monospace). No diagonal hatching anywhere (strip, rows, board chart): demand past capacity is solid red. No glow: depth from hairlines and surface steps only.

**Why:** the user wanted a "WOW" total overhaul. Three concepts were rendered from the app's real numbers (A control room, B broadsheet, C schedule board, in `design-concepts/`); the user chose A, "not too much glowy", no stripes ("garis2"), "standard corporate Arial".

**Rejected:** concepts B and C; an icon-only rail (kept labelled navigation for usability); a monospace figure face (user asked for Arial).

**Trade-off:** dark UI on a projector in a bright room is less legible than light; the deck screenshots predate the look. The skyline scrolls sideways on phones (a focusable region, per axe).

---

## D-31 — Live capture to the board; the two "beyond the brief" add-ons as rule-based calculations, shown only (2026-12-08)

**Decision:** (1) A line read in "try it" can be added to the board by a named person. The form carries only the message text, the line number and the name; the server re-reads the text with the rules reader, so no figure comes from the form. Only a firm line (it has a PO or call-off reference), with a matched party, a needed-by date and a week inside the horizon is accepted; a duplicate is refused in words. The line is stored per visitor (`capturedStore`, the same cookie/file store as call-offs) and every page then treats it as a request. (2) The deck's slide-5 add-ons are built as plain arithmetic on a new page, `/addons`. **Demand early warning**: a project programme's wall area × block thickness, spread over the stage's weeks, minus what is already firm, requested or reserved, is "expected" demand; a week warns when requests fit but requests plus expected do not. It is shown, never allocated (the rule's eligibility step). **Customer reliability profile**: the share of "wait a week" offers a customer declined, with a Wilson score interval at 80%, replaces the assumed walk-chance band where there is a record; it is shown beside the assumed band and does not change the ranking. Both read new synthetic files (`programmes.json`, `customer-records.json`) with manifest rows.

**Why:** the user asked that the add-ons be part of the system and that nothing be a mock-up. The audit found that capture stopped at reading. The user chose "Rule-based, shown only".

**Rejected:** a forecasting model for early warning and a learned customer score (PRD D-02 and constraint 5 stand: these are calculations, not forecasts); letting the reliability band re-rank requests (it would put an unvalidated number into the rule); trusting figures posted by the form; adding unconfirmed lines to the board.

**Trade-off:** programmes and customer records are synthetic, so the warnings and bands are illustrative. A Wilson interval on a short record is wide, which is honest but less striking.

---

## D-32 — Light mode as an option; dark stays the default (2026-12-08)

**Decision:** amends D-30. Every colour in the stylesheet is a token; a `data-theme="light"` block on `<html>` swaps them for a light palette (white panels, navy ink, the same red for action and shortage). A sun/moon button in the top bar switches theme; the choice is kept per browser in localStorage and applied by a small inline script before the first paint. Dark remains the default.

**Why:** the user asked for a light mode. D-30 already noted that a dark UI on a projector in a bright room is less legible.

**Rejected:** following the operating system's setting by default (the D-30 look is the agreed house style; a demo should look the same on every laptop unless the presenter chooses otherwise); a cookie read on the server (would make every page dynamic for a cosmetic choice); a second stylesheet.

**Trade-off:** two palettes to keep in contrast; the axe sweep runs in both.

---

## D-33 — Commercial levers page: spare capacity to sell, price of patience, margin after payment terms (2026-12-08)

**Decision:** a new page `/levers` under Allocation with three calculations, shown only (as D-31). (1) Sellable spare per week = free capacity − the rule's placements − build-ahead − expected programme demand, valued at the outside customers' margin band. (2) For an outside request the rule moves, a break-even "wait a week" offer = walk chance × (order margin + account value), capped by how much the rule's choice beats serving that request first, so following the rule and paying the offer still costs less. Internal projects are never offered money (no transfer pricing). (3) Each outside customer's margin after the financing cost of its payment days, at the public cost-of-capital range.

**Why:** the user asked for low-effort features that benefit the company in the brief's own measures: idle capacity, margin kept, working capital.

**Rejected:** letting the offer or payment terms change the ranking (would put unvalidated inputs into the rule; can be an ADR later); sending offers automatically (constraint 2); a Chin Hin discount policy (none exists; the figure is a ceiling a person may use).

**Trade-off:** all inputs are synthetic or a wide public range, so every figure is illustrative; the cost-of-capital sources disagree (6–15%), shown as a band.

---

## D-34 — One checked booking path for Ask and the inbox; a dependency-free chart kit (2026-12-08)

**Decision:** (1) "Book it" (Ask the board) and "Complete and add" (Orders inbox) post to one server action that takes the person's values (party, week or date, volume, reference, name) and re-validates them all: a known party, a whole volume within a sanity bound, a week inside the horizon and not in the past, a PO or call-off reference (only confirmed orders compete), no duplicate. Stored per visitor like L14. Unlike L14 the volume comes from the form: here a person is supplying or confirming it, which is the point of the step. (2) Charts are HTML/CSS from a small in-repo kit, with widths as percentages computed in the view-model and every printed label registered with `Figures`. Series colours: blue and aqua (dataviz validator: CVD ΔE ≥ 18 in both themes); red stays reserved for shortage.

**Why:** the user asked for the two workflow fixes and charts on every page, with fewer words.

**Rejected:** a chart library (bundle, theming, and numbers rendered outside the honesty test); SVG with computed coordinates in components (the hard-coded-figure check and no arithmetic in components).

**Trade-off:** HTML charts are simpler than a library's (no axes ticks beyond what each chart needs); tables stay as the exact view.

---

## D-35 — A demo path by default, and a flip-point check against gamed inputs (2026-12-08)

**Decision:** (1) The sidebar shows the four-step story by default; every other page is one "Show all pages" switch
away (per browser, applied before first paint, CSS-only hiding, every address still works). A "Next" button walks the
story. (2) Decisions shows, for each request competing in the week, how far its ringgit at stake would have to move
before the rule changes its call. It re-runs the same rule with that one request's cost scaled and bisects for the
flip factor (`src/core/flip.ts`). Beside it, a proposed owner for each input (project director for handover and
float; sales for price and terms; finance checks), labelled as a proposal for the pilot to agree.

**Why:** the honest review found a first-time viewer meets about 20 pages (gap 6), and that whoever controls an input
controls the ranking (gap 4). Showing the flip point turns "can it be gamed?" into a number a finance reviewer can
check: a small change that flips the call is the one to look at.

**Rejected:** deleting pages (they are the depth judges ask about later); a role switch that reshapes every page
(more work, and the story is the same for everyone in a first demo); an input-change audit log (no input-editing
screen exists to log).

**Trade-off:** extra pages are harder to find until the switch is used; the flip check assumes one input moves at a time.

---

## D-36 — Weeks are named as the deck names them; the calendar stays in December 2026 (2026-12-11)

**Decision:** the deck story carries an anchor (`weekLabel: { iso: "2026-W51", label: 43 }`). Every page names weeks
from it: the short week is "Week 43", and weeks count on across the year end (2026-W53 is 45, 2027-W01 is 46), so no
week needs a year. A typed "week 43" means the deck's week 43. Dates, data keys and ids stay on the real calendar.

**Why:** deck v27 tells the story in weeks 41–46 and asks the app to match it; the user chose "follow the deck". The
December calendar (D-28) keeps the planning date current for a December pitch.

**Rejected:** moving the data back to October 2026 (planning date in the past, undoes D-28); moving it to October 2027
(the deck says December 2026); relabelling only the headline (labels would disagree between pages).

**Trade-off:** someone who checks an ISO calendar will see that week 43 falls in October. The Sources page says the
week numbers are the deck's.

---

## D-37 — A sister plant as one input: "move before refuse" (2026-12-11)

**Decision:** the demo gets a second fictional plant (Plant T) as data only: its spare m³ per week and an illustrative
haul cost per m³. Before a request is pushed to a later week, `src/core/transfer.ts` checks whether Plant T has room in
the same week and whether hauling it costs less than its ringgit at stake. The decision card shows the result as advice;
the scheduler decides, and the ledger is unchanged. Plant T's spare is handed out in the rule's own order (most ringgit
at stake first).

**Why:** the brief is about capacity across a group; telling a customer "wait a week" when a sister plant has room is
the costliest miss. CLAUDE.md says multi-plant needs an ADR (constraint 7); this is the smallest form that shows the idea.

**Rejected:** a full second board with its own orders and requests (schema, board and rule all assume one plant; weeks
of work); a transfer price between plants (the brief rules out head-office transfer pricing, so only the haul cost
counts); naming it after a real Chin Hin plant.

**Trade-off:** Plant T's spare is a stated input, not computed from its own orders, and the haul cost is illustrative
with no public source. A move is advice only: recording it is the next step if the pilot wants it.

---

## D-38 — Supply Assurance contracts and the "Fill the line" page (2026-12-11)

**Decision:** an outside customer can commit m³ a week for a run of weeks that starts at least as far ahead as a
reserved slot. It pays a deposit (a share of the order value, credited against deliveries) and gets a guaranteed week;
if the plant misses, it owes an agreed credit per m³. The committed volume is held exactly like a reserved slot
(committed volume the rule never takes back), so no rule changes. The page also shows the new line's utilisation and
payback and an idle-week offer list. Deposit share, credit and margin are illustrative inputs; capacity, capex and the
Kota Tinggi ramp-up are public.

**Why:** the brief's demand-planning half asks for one view of committed demand; contracting it is cheaper and more
honest than forecasting it (D-02). Forward volume fills the new line, deposits bring cash in early (the brief's success
measure), and a customer who commits money is not inflating urgency.

**Rejected:** raising the price in a short week (anti-profiteering optics, and it punishes loyal customers); offering
contracts to internal projects (a transfer price, which the brief rules out); folding the credit into the rule's
ringgit at stake (unnecessary once the volume is held as committed).

**Trade-off:** contracts compete with walk-in orders for the same weeks; the minimum lead time and the spare-capacity
check keep them out of weeks that are already short. Customers may refuse a deposit; the pilot tests that.

---

## D-39 — Walls-stage billing, buy-in and off-peak offers on the decision card (2026-12-11)

**Decision:** three advice-only additions to each short week's decision card. (1) For internal deliveries, the
walls-stage progress billing the blocks unlock (HDA Schedules G/H: 10% of the price), as a band from an illustrative
share of a project's price that AAC makes up. (2) After the sister plant, a buy-in option through the distribution arm
at an illustrative premium per m³, suggested only when it costs less than the ringgit at stake. (3) For an outside
customer moved to a later week, a drafted off-peak offer capped by the price of patience (D-33). None changes the rule
or what is recorded.

**Why:** walls billing shows a developer why a guaranteed week matters (the pricing anchor for D-38); buy-in makes
"never refuse" true at group level; the off-peak draft turns an existing figure into an action a person can send.

**Rejected:** adding walls billing to the ringgit at stake (a week's delay of a progress claim costs interest, not a
penalty, so it would double-count against the late-handover cost); buying in automatically (a person decides).

**Trade-off:** three more blocks on an already long card; each is one short list.

---

## D-40 — Proper invented names for every party; the reader matches known names (2026-12-11)

**Decision:** plants, projects and contractors get invented names (e.g. "Velquin Residences", "Pelvoro Builders",
"Bukit Selasih plant") with a short form people write in messages ("Velquin", "Pelvoro"). The "(fictional)" suffix
is dropped; the synthetic-data notice at the top of every page says it once. The rules reader now finds a party by
matching the known parties' names and short forms, not by the pattern "Project X"/"Contractor X". Mapping to the deck's
letters: `refdocs/guides/party-names.md`. Names are coined words checked by web search for no exact match with a real
company, development or person (user, 2026-12-11: "name must not clash with real life person/company/etc except for
chin hin's plants"); plants are exempt.

**Why:** user, 2026-12-11. Letters read as a toy; names read as a real plant's week. Matching against the known party
list is also how a real reader would work (a plant knows its customers).

**Rejected:** keeping the letters beside the names (user chose names only and will update the deck); a first draft of everyday Malay names (Seri Ara, Taman Kenari, Bina Jaya), which likely match real firms or developments.

**Trade-off:** the deck and the app disagree until the deck is updated. A party the plant has never heard of is no
longer picked out of a message by the rules reader; it shows as "no customer named", and a person adds it.

## D-41 — The pilot scorecard counts business outcomes only (2026-12-11)

**Decision:** the "under 30 minutes a week for the decision huddle" measure is removed from the pilot scorecard. Three
measures remain: project delay days caused by AAC supply, confirmed outside orders bumped, and days of finished AAC held.
The weekly huddle itself stays as the place exceptions are settled.

**Why:** the brief: success is "a real business outcome ... Not dashboard logins, satisfaction scores, or process
adoption". Meeting time is a process measure. Found in the brief analysis of 2026-12-11; user: "drop".

**Rejected:** rewording it as management hours saved in RM (still a process proxy, and adds another assumed input).

**Trade-off:** deck slide 11 still states the under-30-minutes target; the app no longer measures it. Say so in the demo
notes until the deck is updated.

**Amendment (2026-12-11, same day):** a fourth measure added to match deck slide A9: "Outside orders lost after a wait
offer", counted by Sales. A business outcome, so it fits this ADR. The demo column counts only the wait offers in the
seeded history ("3 of 5 decisions offered an outside order a later week"); cancellations are not simulated, so no order
is ever shown as lost.

## D-42 — OpenAI is the default model provider (2026-12-11)

**Decision:** the model layer calls OpenAI by default: `src/llm/openai.ts`, Chat Completions with a strict JSON schema
generated from the same zod schemas (`z.toJSONSchema`, every object closed and every property required), and the answer
validated with zod again. Plain `fetch`, no SDK. Default model `gpt-4o-mini`; `PLR_LLM_MODEL` overrides it. The
Anthropic provider stays behind `PLR_LLM_PROVIDER=anthropic`. Nothing else changes: the rules reader is still the
default, the model is off unless `PLR_LLM_MODE=live`, the number guard and call cap apply to both providers.

**Why:** user, 2026-12-11: "can we use openai instead of claude. i only have api for openai." This resolves ASSUMED #2
(provider) for the demo. `gpt-4o-mini` is $0.15 / $0.60 per million tokens (developers.openai.com pricing, read
2026-12-11), takes images (the paper-DO photo path) and supports strict JSON schemas.

**Rejected:** `gpt-6-luna` (cheaper at $0.10 / $0.50, but its image and structured-output support was not confirmed;
try it with `PLR_LLM_MODEL` after the first live run); the `openai` SDK (one endpoint, plain fetch is enough, no new
dependency); removing the Anthropic provider (it is tested and costs nothing to keep).

**Trade-off:** none of this was checked live until the user's key was added (same day).

**Amendment (2026-12-11, first live run):** the model's answer is now cleaned up by the rules reader's own finders before
grounding: the product and the customer are turned into catalogue and known-party names (the model copies "AAC 100mm",
"Velquin site"); a weekday or relative date is worked out from the quoted words by code, not by the model (it put
"Monday" two days early); the PO prefix is kept; a one-line message with two volumes goes to a person; and a customer
who is not a known party is replaced by the one known party the message names (a greeting, "Salam Siti", was read as the
customer). Result on the 22 samples: every field 95 to 100%, nothing invented and confirmed. Also fixed: empty lines
copied from `.env.example` were read as values (`PLR_LLM_MAX_CALLS=` as a cap of 0, `PLR_DATA_DIR=` as the repo root).

---

## D-43 — WhatsApp voice notes are transcribed, then read like a photo (2026-12-11)

**Decision:** a voice note is transcribed by OpenAI's `gpt-4o-mini-transcribe` (plain fetch, server only, same key and
call cap as the reader), and the transcript is read by the same model reader. Every field is capped at Inferred: the
transcript is the model's own words, not the sender's, so a person listens and checks. Five invented sample clips are
made with the macOS Malay voice; a judge may upload their own clip (3 MB cap, never stored). No in-browser recording:
the microphone stays blocked by our security headers.

**Why:** site supervisors order by voice note; it is the clearest remaining case where AI genuinely helps (the brief's
fourth ask). Reusing the reader and its guards keeps one honesty mechanism.

**Rejected:** a local speech model (heavy, slow on a laptop); Confirmed fields from a transcript (the words are the
model's); recording in the browser (needs the microphone permission we deny on every page).

## D-44 — A read-only group view of both plants and the project pipeline (2026-12-11)

**Decision:** one page shows, week by week, both plants' capacity, committed demand split into group projects and outside
customers, and the programme pipeline still to be ordered. It decides nothing: the rule still runs on one plant, and the
sister plant appears only as data (as in D-37). This is the ADR CLAUDE.md hard constraint 7 asks for multi-plant views.

**Why:** the brief asks for "a single view of committed demand across the group"; slide 9 listed it as a limitation.

**Rejected:** allocating across plants (a different rule, not tested, more than a demo needs).

## D-45 — Decision receipt and a guided 80-second demo (2026-12-11)

**Decision:** (1) every logged decision has a PNG receipt built from the ledger entry and the calculator (who is served,
who waits until when, ringgit on each side, approver, time), for a person to paste into the site's WhatsApp group;
nothing is sent. (2) `/tour` walks six stops with a step bar; the tour state is one localStorage key (`plr.tour`) in the browser, nothing on the server.

**Why:** the output goes back where the plant already works; the demo fits the deck's 80-second slot.

**Rejected:** sending the receipt (constraint 2: a person sends); a stored tour state (no reason to store anything).

---

## Working assumptions (`ASSUMED:`)

Not decisions — guesses made to keep moving. Each one must be confirmed or killed before anything load-bearing is built on it. When one is resolved, delete it here and write a real ADR above.

1. **ASSUMED: team of 5 (Azim as lead); roles and skills unknown.** Module ownership waits on this (PRD OQ-02).
2. ~~ASSUMED: LLM provider is Anthropic~~ resolved by D-42 (OpenAI, the user's key); budget figure still unknown (OQ-05).
3. **ASSUMED: hosted LLM APIs may see any project data.** The user said so earlier; it is now low-stakes because the project holds only public, model-generated and synthetic data.
4. **ASSUMED: the web-app MVP satisfies the panel** although the deck promises Power Apps (OQ-04).
5. **ASSUMED: Node (current LTS or later) and npm are installable on all five machines** (OQ-09). Confirmed only on the lead's: Node 24.11.0, npm 11.6.1.
6. **ASSUMED: no auth, multi-tenancy or database needed** — demo scope (D-11).
7. **ASSUMED: the 6 Oct pre-interview was passed and the team is formed** (user: "passed, I have a team"); Kabel's next dates are unknown and deliberately not planned around.
8. **ASSUMED: platform deliverables (proposal PDF + 3–5 min video, 16 Oct) are still not required** (context D14, pre-interview); unconfirmed now (OQ-03).
9. **ASSUMED: ordinary laptops, no GPU.** If a trained model is built (D-06) it must be small enough to train on CPU or on a free notebook tier.
10. ~~ASSUMED: a defensible public training source may not exist.~~ **Resolved by D-14:** none exists; plain synthetic data it is.
11. **ASSUMED: external order value = contribution margin + loss risk (full margin treated as at risk when deferred).** Pessimistic; see D-13.
12. **ASSUMED: a stock limit of 1,000 m3 for pre-build** (about a third of a day of nominal output). It decides whether the week-43 contest survives, and it is shown on screen. See D-15.

## D-46 — Real plant names: Serendah and Kota Tinggi (2026-12-13)

**Decision:** the app's plant is named **Serendah plant** and its sister plant **Kota Tinggi plant**, the two Starken AAC
plants Chin Hin has named in public (Serendah, Selangor; Kota Tinggi, Johor). Everything about them stays synthetic:
weekly capacity, spare capacity, haul cost, customers, orders and every ringgit. The notice at the top of each page now
reads "Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data."

**Why:** user, 2026-12-13: "use chin hin ACTUAL AAC Plant in serendah and johor for the app". It ties the demo to the
panel's own plants and to the deck (the pilot is on the new Serendah line; Kota Tinggi is the ramp-up precedent). The
naming rule already exempted Chin Hin's plants.

**Trade-off:** a real name next to an invented capacity (18,269 m³ a week) could be read as Serendah's real capacity.
Per-plant capacity is not public (public statements give group nameplate only), so the figure cannot be calibrated per
plant. Kept honest by the page notice, the manifest row and this ADR. **Rejected:** keeping coined plant names (the
user's call), and inventing a per-plant capacity split from press statements (sources disagree on which plant holds
which capacity).

**Whose view (2026-12-13):** the user is Serendah plant's scheduler. A header label says so on every page ("Serendah
plant · scheduler view", from the scenario's plant name). Kota Tinggi appears only as the sister plant's spare capacity;
no per-plant sign-in or plant switch is built (the brief frames the call as one plant's, and CLAUDE.md hard constraint 7
keeps auth and multi-plant support out of the demo). The group view stays read-only.

**Sources:** The Edge, "Chin Hin in consolidation mode" (Nov 2024); Chin Hin 2016 management discussion (Kota Tinggi
land); The Sun on the third plant at Serendah (2025).

## D-47 — Every input number has a stated basis; haul and buy-in re-based on public figures (2026-12-13)

**Decision:** every input is Public, Derived, Assumed-with-a-basis or Story, recorded in
`refdocs/research/2026-12-13-numbers-audit.md` with the basis of every formula. Two inputs had no basis and are
re-derived: the Serendah to Kota Tinggi haul is **RM60/m³** (390 km, public diesel price RM4.37/L, fuel alone about
RM34/m³, doubled for tolls, driver and lorry) and the buy-in premium is **RM115/m³** (public retail RM347/m³ less own
variable cost RM232/m³). The decision card's move check now says hauling Pelvoro's 600 m³ costs RM36,000 against an
RM18,073 wait: let it wait.

**Why:** user, 2026-12-13: "make sure no number is used just because". The real plant names (D-46) made the old RM25/m³
"short haul" wrong: the plants are about 390 km apart.

**Trade-off:** the deck's "move before refuse" example no longer moves anyone; the mechanism still runs on every short week
and moves load when a nearby plant has room (break-even about RM30/m³ here). **Rejected:** keeping RM25/m³ (false at
390 km); treating the new Serendah line as the sister plant (its start-up is not confirmed).


## D-48 — Any input a judge brings: message kinds, new customers, own photos, an empty board (2026-12-14)

**Decision:** (1) the model reader labels every message with a kind (order, change, cancel, enquiry, chase, complaint,
other); a message that is not a new order adds nothing and goes to a person, with a rules fallback when the model is off.
(2) Typed text is read by the model by default when it is on, and "Add to the board" re-reads with the same reader.
(3) A firm line whose customer is not on the list can be added as a new outside customer, named by a person, priced at the
dataset's average price and variable cost per m³, with no key-account flag and no loss risk. (4) A visitor may upload a
photo of an order; it is read once and dropped. (5) Settings can start this browser from an empty board: capacity and
confirmed orders stay; open requests, the seeded history and the sample inbox are hidden.

**Why:** user, 2026-12-14: judges may type their own case and ask for a blank-canvas tour; nothing may be hard-coded to the
samples. Before this, an unknown customer was refused, a cancellation could read as nothing at all, and photos were
limited to two samples.

**Trade-off:** the average price is an assumption, not the customer's price; the screen says so. A new internal project is
not supported (its late-handover penalty and float cannot come from a message). The empty board works in cookie mode only
(the hosted site); in file mode the button is explained, not hidden. **Rejected:** letting the model set a new customer's
price (numbers come from the calculator); auto-adding unknown names without a person (hard constraint 2).

## D-49 — Send on WhatsApp: a click-to-chat link, sent by a person (2026-12-14)

**Decision:** each approved WhatsApp message in the Outbox gets a "Send on WhatsApp" link,
`https://wa.me/?text=<the approved words>`. It opens WhatsApp with the text typed in; the person picks the chat and presses
send. No phone number is in the link (the demo's parties are fictional), nothing is sent by the server, and Teams messages
get no link.

**Why:** user, 2026-12-14: "add the whatsapp send button", so the demo can show a real send without a Meta account. It
keeps hard constraint 2 (a person sends everything) and needs no key, no cost and no webhook.

**Trade-off:** delivery is not recorded; the Outbox row means "approved", not "delivered". **Rejected for the demo:** the
WhatsApp Business Platform (Cloud API) or a partner such as Twilio or Azure Communication Services. That is the pilot path:
it needs Chin Hin's verified business number and approved templates, and it would add incoming messages by webhook.
Hard constraint 7 is relaxed only this far: a link, not a connection.
