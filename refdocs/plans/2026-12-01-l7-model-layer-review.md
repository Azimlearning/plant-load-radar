# Plan — L7 model-layer review: fix, then one new model feature (proposed)

> Source: a review of `src/llm/` on 2026-12-01 (user: "review and evaluate to fix, design a new or improve"). Order and exit criteria only, no dates (D-11). The model layer has still **never run live** (L1 needs the user's key); everything here is checked against the scripted stand-in and the SDK's documented call shape.

## What the review found (ranked)

| # | Finding | Where | Why it matters |
|---|---|---|---|
| R1 | `npm run eval:model` cannot see a key kept in `.env`: plain `tsx` does not load `.env` (reproduced: a probe variable read as unset without the flag, set with it). The hand-off tells the user to put the key in `.env`. | `package.json` scripts | The one pending live milestone (L1) would fail at its first command with "not available". |
| R2 | The writer guard only checks that the model adds no *new* number. A model that **drops** a figure (for example the ringgit at stake) or drops the "Draft only. Nothing has been sent" line passes. | `src/llm/writer.ts` | A customer reply or huddle brief could lose the figure the decision rests on, or the line that says nothing was sent (hard constraint 2's honesty line). |
| R3 | `/decisions` calls the model for every draft on **every page render**, one call after another. Each reload re-buys the same text; a page with three pending weeks waits for every call in turn. `/inbox/try` reloads re-buy too. | `src/app/decisions/page.tsx`, `src/llm/drafts.ts`, `src/llm/index.ts` | Cost (CLAUDE.md rule 8) and a slow page during the demo. |
| R4 | The eval pairs the reader's lines with the gold lines **by position**. A model that lists the right lines in another order scores every field wrong. | `src/llm/eval.ts` | The live eval could understate the model and push the choice to a dearer model for the wrong reason. |
| R5 | The eval report has token counts but no cost, which the hand-off asks for. | `scripts/eval-llm.ts` | The live report would need the cost worked out by hand. |
| — | Checked and fine: the SDK call (`messages.parse` + `output_config.format: zodOutputFormat(...)` + `effort: "low"`, `parsed_output` null-guarded, `refusal` and `max_tokens` handled, typed errors) matches the claude-api skill's documented pattern for Claude Haiku 5.5; Haiku 5.5 takes `effort` and structured outputs. Grounding demotes a value the quoted words do not support; photos are capped at inferred; replay refuses the unrecorded; the key stays server-side. | `src/llm/*` | No change. |

Noted, not changed: a model writer could **swap** two figures between parties and still pass a number check; the brief names every party next to its figure and a person approves every text, so this is left to the human checkpoint rather than a fragile parser. The `<message>` wrapper can be closed by a message containing `</message>`; the output is schema-bound and grounded, so an injected instruction cannot get a value confirmed that is not in the text.

## Fixes, in order (build now)

1. **R1 — load `.env` for the eval scripts.** `tsx --env-file-if-exists=.env` on `eval:model` and `eval:rules`.
   - Exit: a probe shows a variable from `.env` is visible to the script; `npm run eval:rules` still runs with no `.env`.
2. **R2 — the writer keeps every figure and the not-sent line.** Fall back to the template if any number in the template is missing from the model's text; if the not-sent line is missing, append it rather than lose the rewording.
   - Exit: tests for a dropped figure (template kept), a dropped not-sent line (line restored), and the existing add/change/too-long cases still green.
3. **R3 — do not re-buy the same answer.** A small in-process cache of good answers, keyed exactly like recordings, in front of the live provider; the drafts for one decision are polished in parallel. A cached answer is re-checked against the schema and does not count against the call cap.
   - Exit: tests show a repeated request reaches the service once, a failure is not cached, the cache is bounded, and parallel drafts keep their order.
4. **R4 — pair lines by content, not position.** Each gold line is matched to the reader's unused line that agrees on the most fields (ties to the earliest).
   - Exit: a test where the reader returns the gold lines reversed scores them right; `npm run eval:rules` reproduces the committed baseline exactly.
5. **R5 — cost in the live report.** Tokens × the published per-million price of the configured model, with the price's source and date; an unknown model prints tokens only.
   - Exit: a unit test of the arithmetic; no change to the rules report.

## New model feature (proposed, not built — needs the user's yes)

**N1 — the model reads "ask the board" questions.** Today `/ask` uses a rules reader (`src/capture/question.ts`) that understands "800 m3 … next week" but not "can we squeeze in another eight hundred cubes for the Johor job the week after next?". The model would read the question into the same `ParsedQuestion` shape (volume, week, place, what it could not read), and **the calculator still answers** (`src/core/ask.ts`). Same guards as intake: the volume must be quoted from the question or it is "not read"; relative weeks are marked as worked out and shown for a person to check; rules reader is the fallback; off unless configured.
- Why this one: it is the last plain-words surface still rules-only, it fits hard constraint 1 (the model reads words, the calculator gives numbers), and it is cheap (one short call per question).
- Rejected: a model "matching" agent that picks the customer (matching is deterministic and must stay explainable); any model that proposes allocations or forecasts (hard constraint 5).
- Exit if approved: gold questions with expected readings, the same eval shape as intake, a model-vs-rules comparison, and the figure-accounting test on `/ask` still green.

## Out of scope
Running the model live (L1: the user's key and money), changing the rule or cost formulas, new pages, deployment.
