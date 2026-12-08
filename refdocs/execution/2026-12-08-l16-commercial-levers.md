# L16 execution — commercial levers

Plan: `refdocs/plans/2026-12-08-l16-commercial-levers.md`.

1. `src/core/levers.ts`: `sellableWeeks`, `patienceOffer`, `termsCostRM` (+ tests).
2. `src/data/levers.ts`: view-model from the scenario, customer records, programmes and the capital-cost range; export `knownDemand` from `addons.ts` for reuse.
3. Page `/levers` (`page.tsx`, `levers.tsx`, honesty test), nav item under Allocation, routes, layout/axe e2e and smoke entries.
4. Checks: unit, lint, typecheck, literals, e2e, smoke; view in the browser.

## Deviations

- None to the steps. Found on the way: the light theme's green failed contrast inside a highlighted row; darkened (`--success: #0a6640`).
