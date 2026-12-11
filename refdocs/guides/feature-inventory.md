# Feature inventory — what works end to end, and what is still simulated

> Audit of 2026-12-08 (user: "nothing should be hard coded… list down all functionalities and its backend completion").
> "Live" here means: the screen is computed on request from data files (each with a manifest row) by tested code, and any
> action is validated on the server and persisted. It cannot mean Chin Hin data: none has been given (hard constraint 3), so
> every dataset is synthetic or public. `npm run check:literals` enforces "no figure typed into code" for `src/core` and `src/app`.

Legend: **Live** = computed and/or persisted for real · **Live (no write)** = computed on request, nothing to save ·
**Simulated by design** = an outside system we are not allowed to connect yet · **Needs user** = blocked on something only the user can provide.

| # | Feature (route) | Backend | State | Note |
|---|---|---|---|---|
| 1 | Overview `/` | planner + ledger + history | Live | Recomputed per request, includes this visitor's decisions and call-offs |
| 2 | All requests `/requests` | scenario + ledger + captured requests | Live | L14: lines added from the inbox appear here |
| 3 | Orders inbox `/inbox` | rules reader, matching, grounding over `inbox-samples.json` | **Live, L17** | The messages are a fixed sample file: there is no WhatsApp connection (constraint 7). L17: a line that needs a person can be completed and added to the board (re-validated server-side) |
| 4 | Read a new message `/inbox/try` | rules reader (model reader if a key is set), calculator | **Live, L14** | Before L14 nothing was saved. Now a firm, matched line can be added to the board (server re-reads; trusts no figure from the form) |
| 5 | Photo of a paper DO | model reader | Needs user | Needs `ANTHROPIC_API_KEY` (L1); rules cannot read pictures |
| 6 | Call-offs & reserved slots `/calloffs` | `checkCallOff`, visitor store | Live | Writes per visitor; reservations flow into every page |
| 7 | Capacity & ranking `/board` | `decide()`, planner, prebuild | Live | |
| 8 | Review & decide `/decisions` | `recordDecision` (server recomputes), ledger | Live | Append-only file locally, per-browser cookie when hosted (D-19). L18: shows how far each input would have to move to change the call (`src/core/flip.ts`, D-35) |
| 9 | Approve and send → outbox `/outbox` | drafts, outbox store | Simulated by design | Persisted, but nothing leaves the app: no WhatsApp/Teams connection (constraints 2 and 7) |
| 10 | Model-reworded drafts | `src/llm/writer.ts` behind a number guard | Needs user | Off without a key; templates are used |
| 11 | Weekly huddle `/huddle` | huddle view + flags store | Live | |
| 12 | Ask the board `/ask` | rules question reader + calculator (model reader optional) | **Live, L17** | "Book it" adds the answered volume to the board with a party, reference and name (same checked path as the inbox) |
| 13 | Decision log `/ledger`, Finance `/finance`, CSV | ledger | Live | |
| 14 | Dataset & what-if `/scenarios` | calculator re-run in the browser | Live (no write) | A what-if is never saved, by design |
| 15 | Sources & assumptions `/sources` | manifest + public files | Live (no write) | |
| 16 | Cost of today's process `/value` | `src/core/value.ts` over assumed bands | Live (no write) | Inputs are labelled assumptions |
| 17 | Pilot scorecard `/pilot` | backtest over seeded weeks | Live (no write) | Baselines empty until a pilot measures them |
| 18 | Settings `/settings` | browser prefs; reset | Live | Reset clears this visitor's decisions, call-offs, outbox, flags and (L14) captured requests |
| 19 | Demand early warning `/addons` | `src/core/earlywarning.ts` over `programmes.json` | **Live, L14** | Arithmetic from programmes, not a forecasting model (D-02, D-31); shown, never allocated |
| 20 | Customer reliability profile `/addons` | `src/core/reliability.ts` over `customer-records.json` | **Live, L14** | Narrows the walk-chance range; does not change the rank (D-31) |
| 22 | Commercial levers `/levers` | `src/core/levers.ts` over the scenario, records, programmes and the public cost-of-capital range | **Live, L16** | Spare capacity to sell, price of patience, margin after payment terms; shown only (D-33) |
| 23 | Demo path | `CORE`/`STORY` in `shell.tsx`, `view-toggle.tsx` | **Live, L18** | Sidebar shows the four-step story by default; "Show all pages" per browser; "Next" walks the story (D-35) |
| 24 | Deck week numbers | `weekLabel` anchor, `Figures(weekLabel)`, `weekNumberOf` | **Live, L19** | The short week reads "Week 43" as in deck v27; dates stay December 2026 (D-36) |
| 25 | Try your own numbers | `src/app/decisions/your-numbers.tsx` | **Live, L20** | Late penalty, slip, float, margin; the call recomputes in the browser; nothing recorded |
| 26 | Sister plant: move before refuse | `src/core/transfer.ts`, `sisterPlant` in the deck params | **Live, L20** | Plant T (fictional) checked before anyone is moved; advice only (D-37) |
| 27 | Mixed Malay-English samples | `inbox-samples-mixed.json`, `eval:mixed:*` | **Live, L20** | Rules baseline in `refdocs/evals/mixed-rules-reader.md`; live model run needs a key |
| 28 | New-line utilisation and payback | `src/core/utilisation.ts`, `src/data/fill.ts`, `/fill` | **Live, L21** | Slider from the Kota Tinggi precedent (35%) to plan (75%); public capacity, capex and ramp-up facts cited; margin illustrative (D-38) |
| 29 | Supply Assurance contracts | `src/core/assurance.ts`, `src/data/assurance.ts`, `/fill` | **Live, L21** | Outside customers commit weekly volume, pay a refundable deposit, get a guaranteed week; held like a reserved slot, no rule change (D-38) |
| 30 | Idle-week offer list | `sellableFor` in `src/data/levers.ts`, `/fill` | **Live, L21** | Ranks customers by walk-away bound then payment days; drafts for a person to send, nothing sent |
| 31 | Walls-stage billing line | `src/core/walls.ts`, Decisions card | **Live, L22** | Internal deliveries: about RM3.9m–5.6m of billing for Project A's 1,500 m³ (HDA 10% walls stage; AAC share illustrative); not added to ringgit at stake (D-39) |
| 32 | Make, move or buy | `buyIn` in `src/core/transfer.ts`, Decisions card | **Live, L22** | After the sister plant, buy in through the distribution arm when cheaper than waiting; premium illustrative (D-39) |
| 33 | Off-peak offer draft | `patienceFor` in `src/data/levers.ts`, Decisions card | **Live, L22** | Outside customer moved later gets a drafted discount at the low end of the price of patience; a person sends it |
| 21 | Hosting | Vercel, `npm run deploy` | Needs user | Redeploy needs the user's go-ahead |

## Still not live, and why

- **Inbound messages and outbound sends** (3, 9): connecting WhatsApp Business, Teams or Kingdee needs Chin Hin's accounts and
  an ADR lifting constraint 7. The app is built so a connector only has to produce `InboxMessage`s and consume approved drafts.
- **Model readers and writer** (5, 10): built and tested against a scripted stand-in; a live run needs a key (L1).
- **Chin Hin data**: none exists in the repo by rule. Every figure is labelled illustrative or sourced.
