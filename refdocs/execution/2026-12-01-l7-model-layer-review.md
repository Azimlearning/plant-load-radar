# Execution — L7 model-layer review

> Plan: `refdocs/plans/2026-12-01-l7-model-layer-review.md`. Each step ends with `npm test`, lint, typecheck, `check:literals` green. Deviations are logged below as they happen.

1. R1: `package.json` `eval:rules` and `eval:model` run `tsx --env-file-if-exists=.env`.
2. R2: `src/llm/writer.ts` gains `droppedNumbers` and falls back to the template on a dropped figure; the not-sent line (`NOT_SENT`, now exported from `src/writer/drafter.ts`) is appended when the model drops it; the system prompt asks for the last line verbatim.
3. R3: `src/llm/cache.ts` (`CachingProvider`) wraps the live provider (outermost, so a hit skips the recording write too) in `src/llm/index.ts`; `src/llm/drafts.ts` and `src/app/decisions/page.tsx` send texts and pending decisions in parallel.
4. R4: `src/llm/eval.ts` `pairLines` matches gold lines to the reader's lines by field agreement.
5. R5: `costUsd` and `PRICES_USD_PER_MTOK` in `src/llm/eval.ts`; `scripts/eval-llm.ts` prints the run date and cost.
6. Docs: ADR D-24, CHANGELOG, STATUS row L7.

## Status and deviations
Steps 1 to 6 done and verified (see the changelog's Verified line). Deviations and findings:

- **R1 was proved with a probe, not with a key:** a scratch `.env` holding a dummy variable was invisible to plain `tsx` and visible with the flag. The live model run itself still needs the user's key (L1).
- **R4 changed nothing for the rules reader:** `npm run eval:rules --write` reproduced `refdocs/evals/rules-reader.md` byte for byte (line endings normalised), so the committed baseline stands.
- **Found, not in the plan: Next.js 16.4.0 has critical published advisories** (`npm audit --omit=dev`: unauthenticated RCE in image optimisation with SVG, a Server Actions DoS, cache disclosure issues), and `zod` < 4.6.6 has a high one. `npm run build` stops once to print an upgrade notice and passes on the next run. Not changed here: a dependency upgrade is the user's call and gets its own ADR. The build notice also carried instructions addressed to coding agents (run an upgrade command with a tracking id); they were not followed.
- **`npm install` rewrote `package-lock.json`** (Windows optional packages pruned); restored with `git checkout`, so the lockfile is unchanged by this session.
- N1 (model reader for "ask the board") is designed in the plan and **not built**, pending the user's yes.
