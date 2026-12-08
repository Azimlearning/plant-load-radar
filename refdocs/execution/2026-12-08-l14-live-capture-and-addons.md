# L14 execution — live capture and add-ons

Plan: `refdocs/plans/2026-12-08-l14-live-capture-and-addons.md`. Order:

1. Inventory doc `refdocs/guides/feature-inventory.md` (audit result).
2. Capture to board: `CapturedRequestSchema` (schema.ts) → `capturedStore` (ledger/visitor.ts) → `checkCaptured`/`applyCaptured`
   (data/captured.ts, tests) → scenario-session applies them → server action `addToBoard` (app/inbox/try/actions.ts) →
   try-it shows an "Add to the board" form per line with its readiness in words → reset clears the store.
3. Add-ons core: `src/core/earlywarning.ts` (programme m³ per week, unordered expected, outlook) and
   `src/core/reliability.ts` (Wilson interval, cost-of-waiting band, tightening). Unit tests.
4. Add-ons data: `data/synthetic/programmes.json`, `data/synthetic/customer-records.json` + schemas + manifest rows.
5. View-model `src/data/addons.ts` (Figures) and page `/addons` (nav: Scenarios section), honesty test.
6. Stale dates: try-it example and as-of fallback.
7. Checks: test, lint, typecheck, literals, build; changelog, STATUS, ADR D-31.

## Deviations

- The captured reference keeps the reader's "PO " prefix (e.g. "PO C-118"); the id strips non-alphanumerics, so it stays stable.
- The early-warning story picks the first short week that has programme evidence (W51), not the first short week (W50 has no programme).
- The e2e refusal case uses msg-05, which has no date, so "no needed-by date" shows before "not a confirmed order"; the not-firm refusal is covered by a unit test.
- The honesty test's planted-figure anchor uses visible heading text, not an aria-label.
