# L26 execution — any judge input works

1. `src/capture/kind.ts` (kinds, notes, regex fallback) + `kind` in `IntakeOutputSchema`; `src/data/try.ts` intake step
   says what a non-order message is. Tests: `kind.test.ts`, `try.test.tsx`, fixtures in `src/llm/*.test.ts`.
2. `src/capture/normalise.ts` (this week, bata ringan), `src/capture/rules.ts` (unknown project named), `src/llm/intake.ts`
   (thickness fallback, `datedField`).
3. `src/ledger/blank.ts` (cookie), `scenario-session.ts` (`loadScenario`, `loadVisitorHistory`, `loadVisitorCapture`),
   pages switched; `startBlank`/`startStory` actions; Settings card; empty-board headline in `src/data/overview.ts`.
4. `src/data/captured.ts` (`newCustomerFor`, `newPartyId`; `applyCaptured` adds the customer card);
   `CapturedRequestSchema.customerName`; Try page preview and form; server action re-reads with the page's reader.
5. Photo upload: `readPhotoUpload` action, `photoLines`/`photoTranscript` in `src/llm/intake.ts`, page reads the kept reading.
6. Live probe of typed texts, photos and voice notes (scratchpad script, not committed); demo inputs folder in Downloads.
7. Gates, docs, deploy, smoke.

## Deviations

- Probe scripts stay out of the repo (lint, and they spend model calls).
- The inbox's "Complete and add to the board" needs sample lines, so on an empty board booking is through Ask the board.
