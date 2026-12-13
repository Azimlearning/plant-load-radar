# Plant Load Radar — Claude Context

> Read this file at the start of every session, then run through `.claude/memory/preflight.md` — it's the six-question gate that turns these rules into something you actually did. Plant Load Radar is a **demo/MVP built to pitch** Chin Hin Group's "Capacity & Demand Intelligence" challenge (Kabel YEI 3.0): when a plant can't serve everyone, decide who goes first by the ringgit at stake — one rule, one owner, one board, with a 4-agent AI layer doing the legwork. It is not a production system.
> The PRD is the source of truth; this file is the short operating brief; preflight is the gate. Keep all three short.

---

## Order of authority (when docs conflict, surface it — don't resolve silently)

0. `refdocs/STATUS.md` — **where we are right now.** Phase checklist + the current module's progress. Check this first, every session.
1. `refdocs/plant-load-radar-PRD.md` — **what & why.** Owns scope, architecture, roadmap, Decision Log.
2. `refdocs/changelog/DECISIONS.md` — **settled calls.** Read before re-debating an architectural choice.
3. `refdocs/plans/*.md` — **what to build & why.**
4. `refdocs/execution/*.md` — **how & in what order.**
5. `refdocs/guides/` — **operational reference.** `env_setup.md` (every variable, where to get it), `checklist.md` (pre-ship).
6. `refdocs/plant-load-radar-sources.md` — **raw research** (external references, repos, APIs).
7. `refdocs/context/00–15_*.md` — **founding context** (the pitch pack: brief, research, deck, script, decisions made *before* the build). Read-only history; it is not updated as the build moves. When it conflicts with the PRD, the PRD wins — but say so.

8. `refdocs/Docs/` — **the submitted pitch materials** (slides `.pptx`/`.pdf`, slide script, study notes; user, 2026-10-08: "the version going to be used for the prelim submission", may change for the final). Read-only for us: it is what the audience has seen, so the prototype must not contradict it. It matches the deck in `context/` on every figure checked (RM82k/day, RM18k, 2,000 m3, RM246k). If the prototype differs from a slide, say so in the demo notes, don't edit the slide.

If two docs disagree, stop and ask. Don't pick one and move on.

---

## Mandatory rules

### 1. Update the changelog after every session
After any session that changed code, made a decision, or modified a plan, add an entry to **`refdocs/changelog/CHANGELOG.md`** (format is in that file). Do not skip. Even a one-line fix gets a one-line entry.

### 2. Plan before you build
Before implementing any non-trivial feature, a **plan doc** (`refdocs/plans/`) and an **execution doc** (`refdocs/execution/`) must exist. If they don't, create them before writing code.

### 3. Log decisions as ADRs
New architectural/design decision → add an ADR to `refdocs/changelog/DECISIONS.md` (Decision → Why → Rejected/Trade-off). Mark unresolved assumptions `ASSUMED:` and surface them at the next checkpoint.

### 4. Keep docs current
If you deviate from a plan during execution, update the execution doc to match reality. Stale docs are worse than no docs.

### 5. Never commit without asking
Commit and push only when the user explicitly asks. `git init` and `.gitignore` are fine; a commit is the user's call.

### 6. Run the tests before saying "done"
"Done" means the relevant checks were run and passed (`refdocs/guides/checklist.md`), and the result is in the changelog's **Verified** line. If nothing was run, say so — don't imply otherwise.

### 7. Label every figure: illustrative or sourced
Every RM or m³ figure in code, data, UI, docs and slides is tagged **illustrative** or carries a source. Never present an illustrative number as Chin Hin's. Never use "AI cuts forecast errors 30–50%" (vendor marketing — see context `04_RESEARCH.md` §E).

### 8. Prefer the cheaper option
When two approaches both work, take the cheaper (cost, tokens, effort) and say so in the changelog or ADR. The LLM budget is small pay-per-use.

### 9. Plan by order and exit criteria, not dates
Work is rolling and flexible (user, 2026-10-08). Don't invent deadlines, target dates or "time remaining" arguments. Phases have an order and exit criteria; that is all. Effort estimates are fine; calendar dates are not.

---

## The hard constraints (these are mechanism, not preference)

1. **Numbers come from the calculator, never the model.** Every ringgit / m³ / day figure a user sees is computed by deterministic code in `src/core/`. LLMs may only *write words* around numbers they were handed. Enforced by: no LLM call may return a number that is displayed; a test asserts that agent output numbers are a subset of calculator output (P3). *If you are about to type an RM figure into a prompt, a UI string, or a fixture, stop — it belongs in data or the calculator.*
2. **Nothing is sent or committed without a person.** The scheduler approves every outgoing message and every ledger entry. There is no auto-send path and no "auto-approve" flag.
3. **Chin Hin has given us no data, and none will be assumed.** Everything the demo uses is one of three kinds: **`public`** (public information, found by deep research), **`model-generated`** (produced by a model *we* trained on public data), or **`synthetic`** (seeded, realistic, generated). There is no `real` kind. Each dataset is loaded from `data/` with a row in `data/MANIFEST.md` (kind, source, licence, retrieved date, and for model/synthetic data the seed, code path and what it was calibrated to). **No hard-coded data** in code, prompts or UI. A loader must refuse a file with no manifest row. The pitch must never imply the demo ran on Chin Hin's data.
4. **The brief's own constraints bind the design:** no new ERP, no consultant, no transfer-pricing policy handed down from head office, no escalation up the chain, deliverable within 12 weeks. Success is measured in cash released / margin recovered / delay days avoided — never logins, satisfaction or adoption.
5. **Out of scope until the data is clean:** forecasting models and letting AI decide allocation (context decisions D19, D20; PRD D-02). Don't build them, and don't let them creep in as "just a small forecast".
6. **Secrets never reach git, and never reach the browser.** `.env` is gitignored; the secret-guard hook blocks key-shaped literals at write time. The LLM key is read only in server code — never in a `NEXT_PUBLIC_*` variable or a client component. Variable names go in `.env.example` and `refdocs/guides/env_setup.md`.
7. **It's a demo.** Build for a convincing, honest walk-through of the week-43 story (in the app since ADR D-28: week 51 of 2026), not for production. No auth, multi-tenancy, real WhatsApp/Power Automate integration, or multi-plant support unless an ADR says otherwise.

---

## Stack

**Decided (D-05):** a web app. The user was unsure and told Claude to use whatever is most suitable; nothing is tied to Power Apps. Next.js + TypeScript was chosen as the simplest single-language stack that gives a scheduler-grade screen and a shareable link. Changing it needs a new ADR.

| Layer | Choice |
|---|---|
| App | Next.js (App Router) + TypeScript, Node 24 on the lead's machine (npm 11) |
| Core (rule, cost formulas, planner logic) | Pure TypeScript in `src/core/` — no LLM, no network, no framework imports. Fully unit-tested. |
| Data | JSON / CSV files in `data/`, validated by zod schemas at load time; append-only ledger file |
| Agents | Intake → Matching → Planner → Writer, human checkpoint. Built as plain functions, no orchestration library (ADR D-21): Intake = rules reader (`src/capture/`) plus optional model reader (`src/llm/intake.ts`); Matching = deterministic (`src/capture/matching.ts`); Planner = the calculator (`src/core/`); Writer = templates (`src/writer/`) plus optional model rewording behind a number guard (`src/llm/writer.ts`). "Ask the board" also has an optional model question reader behind the rules reader (ADR D-25) |
| LLM | One provider interface in `src/llm/`; cheapest workable model first. Default provider OpenAI (`gpt-4o-mini`, ADR D-42); Anthropic kept behind `PLR_LLM_PROVIDER=anthropic` |
| Tests / lint | vitest, ESLint, `tsc --noEmit` |
| Offline data pipeline (optional) | Python + uv in `pipeline/`, only if a trained model is actually used (D-06). It emits files into `data/` with manifest rows; the web app never imports it. |

**Model layer (2026-10-16; provider changed 2026-12-11, ADR D-42):** OpenAI by plain `fetch` in `src/llm/openai.ts` (default `gpt-4o-mini`, key `OPENAI_API_KEY`); `@anthropic-ai/sdk` stays for `PLR_LLM_PROVIDER=anthropic`. Server code only; the model only reads or rewords, behind grounding and a number-subset guard (ADR D-21).

**Installed 2026-10-08 (P0 Task 1):** Next.js 16.4.0 (upgraded to 16.4.6 on 2026-12-01 for security advisories; zod to 4.6.7), React 19.3.0, TypeScript 5, Tailwind 4, ESLint 9, vitest 5. Next 16 differs from older versions — `AGENTS.md` says to read `node_modules/next/dist/docs/` before writing Next.js code, and to check current docs rather than recall APIs. tsx (script runner), the Anthropic SDK (`src/llm/`, kept behind `PLR_LLM_PROVIDER=anthropic`), Playwright and axe are installed.

## Surfaces

Single app. Everything lives in the repo root. `refdocs/context/` is documentation, not code. `pipeline/`, if it ever exists, is an offline data tool, not a second product.

## Running it

| What | Command | Notes |
|---|---|---|
| Install | `npm install` | Verified 2026-10-08. **Changing dependencies: use `npx npm@11 install ...`**, not the machine's npm 11.6.1, which drops optional WebAssembly packages (`@emnapi/core`, `@emnapi/runtime`) from `package-lock.json`; CI's newer npm then fails `npm ci` ("Missing ... from lock file"). Seen 2026-12-01 |
| Tests | `npm test` | vitest, one run (`npm run test:watch` to watch). Verified 2026-10-08 (smoke tests only so far) |
| Lint | `npm run lint` | ESLint. Verified 2026-10-08 |
| Type check | `npm run typecheck` | Runs `next typegen` first (generates the global `LayoutProps` types), then `tsc --noEmit`. Plain `tsc` fails on a fresh clone. Verified 2026-10-08 |
| Build | `npm run build` | Verified 2026-10-08 (static placeholder page) |
| Regenerate demo data | `npm run generate:synthetic` | Rewrites the 12-week stress scenario `data/synthetic/scenario.json` from `params.json` + public data (tsx). A test fails if the committed file is stale, so run this after changing the generator or params. Verified 2026-10-08 |
| Regenerate the deck-story scenario | `npm run generate:deck-story` | Rewrites `data/synthetic/deck-story.json` (the scenario the app shows, ADR D-20) from `scenario.json` + `deck-story-params.json`. Run `generate:synthetic` first if the base changed. A test fails if the committed file is stale. Verified 2026-10-16 |
| Refresh public data | `npm run fetch:public` | Re-downloads the two DOSM series into `data/public/` (CC BY 4.0). Then update the manifest row's retrieved date by hand. Verified 2026-10-08 |
| Hard-coded figures | `npm run check:literals` | Fails if a numeric literal (3+ digits or a fraction) appears in `src/core` or `src/app` outside a named SCREAMING_CASE constant. Verified 2026-10-08 |
| Dev server | `npm run dev` | Routes: `/` overview (operational dashboard), `/requests`, `/scenarios` (dataset and what-if), `/settings`, `/about` (the former overview), `/board`, `/inbox`, `/inbox/try`, `/decisions` (approve or change, edit drafts, approve and send; writes the ledger and the simulated outbox), `/huddle`, `/ask`, `/calloffs`, `/outbox`, `/ledger`, `/finance` (+ `/finance/export` CSV), `/value`, `/pilot`, `/addons` (early warning and reliability, ADR D-31), `/levers` (commercial levers, ADR D-33), `/fill`, `/group` (group view, ADR D-44), `/tour` (guided demo, ADR D-45), `/sources`, `/do-image/[id]`, `/voice-note/[id]`, `/receipt/[id]`. Dev mode verified 2026-10-09 (the then six routes returned 200); the 2026-10-16 pages were checked against the production build with `npm run smoke`; the production build was run with `npm run build` then `npx next start` and viewed (2026-10-08). After a rebuild, stop the old `next start` process first or it keeps serving the stale build. The ledger is `.ledger/ledger.jsonl` (gitignored; override with `PLR_LEDGER_PATH`); with `PLR_LEDGER_MODE=cookie`, or on Vercel, it is a per-browser cookie (ADR D-19). Hosting steps: `refdocs/guides/deploy.md` |
| Smoke test | `BASE_URL=http://localhost:3111 npm run smoke` | Against a running `next start`: every page answers with what the deck promises, the CSV and image routes behave, no key-shaped text in any page. Verified 2026-10-16 |
| Reader evaluation | `npm run eval:rules` (offline) · `npm run eval:model` (live; needs a key and spends a few cents) | Scores a reader against the 22 invented sample messages. The rules baseline is committed in `refdocs/evals/`. The first live model run was 2026-12-11 (OpenAI `gpt-4o-mini`, ADR D-42): `refdocs/evals/model-reader.md`, `mixed-model-reader.md`, `ask-model-reader.md`. Both load `.env` (plain `tsx` does not). Voice notes: `npm run eval:voice -- --write refdocs/evals/voice-reader.md` (live, ADR D-43); clips rebuilt with `scripts/generate-voice-notes.sh` (macOS only) |
| Question-reader evaluation | `npm run eval:ask:rules` (offline) · `npm run eval:ask:model` (live) | Scores "Ask the board" readers against `data/synthetic/ask-questions.json`; rules baseline in `refdocs/evals/ask-rules-reader.md` (ADR D-25) |
| End-to-end tests | `npm run e2e` (build + Playwright) · `npm run e2e:run` (existing build) | Desktop, phone, axe, keyboard, money path, plus a **replay** project: a second server with the model layer on in replay mode against `e2e/fixtures/replay-recordings.json`, a scripted stand-in (not model output). After changing a prompt or a draft, run `npm run replay:fixture` (a unit test fails until you do). Needs the Playwright Chromium build: `npx playwright install chromium` |
| Deploy | `npm run deploy` | Refuses with uncommitted changes to tracked files, deploys to production with the Vercel CLI, then smokes the live site. `.vercelignore` is an allowlist: only `src`, `data` and the build config are uploaded (L8) |
| CI | `.github/workflows/ci.yml` | On push to `main` and on pull requests: tests, lint, typecheck, literals, build, e2e. No secrets; the model layer is off |
| Model layer switches | `PLR_LLM_MODE=off|live|record|replay`, `OPENAI_API_KEY` (default provider) or `PLR_LLM_PROVIDER=anthropic` with `ANTHROPIC_API_KEY`, `PLR_LLM_MODEL`, `PLR_LLM_MAX_CALLS` | Default off. See `refdocs/guides/env_setup.md` |

---

## Build sequence

P0 Foundation (skeleton, schemas, data + provenance, rule calculator) → P1 Board (capacity vs demand, planner logic, dashboard) → P2 Capture (intake + matching agents, orders inbox, LLM interface) → P3 Decide & write (writer agent, ledger, "ask the board", human checkpoint) → P4 Pitch-ready (data realism, rehearsal, backup demo, deploy decision).

**Never build the second of anything until the first is green end-to-end.**

---

## Subagents (`.claude/agents/`)

| Agent | Use it when |
|---|---|
| `doc-keeper` | End of every session; "update the docs" |
| `feature-planner` | Before any non-trivial feature; start of a phase |
| `test-runner` | Before claiming anything works |
| `ui-reviewer` | After any dashboard change |
| `data-steward` | Any data question: deep research on public sources, the trained-model/synthetic pipeline, keeping `MANIFEST.md`, catching hard-coded numbers |
| `ceo-pitch-advisor` | Business case, pitch narrative, "will this win?", Q&A prep |
| `idea-catalyst` | Stuck, or want sharper ideas and honest feedback |

## When blocked

- **Open question:** check the PRD's Open Questions section. If unresolved, write your assumption to `DECISIONS.md` as `ASSUMED:`, proceed, surface at the next checkpoint.
- **Doc conflict:** stop. Quote both passages and ask. Don't pick silently.
- **Ambiguous spec:** prefer the cheaper option. Log the choice.

---

*Companion brief to `refdocs/plant-load-radar-PRD.md`. Last updated: 2026-10-16.*
