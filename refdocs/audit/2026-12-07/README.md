# Audit, 2026-12-07: scenario suite and simulation

Offline analysis behind the final deck's Results slide and appendix A5 and A6. Not part of the app.

- `scenario-suite.ts` runs the repo's own rule (`decide()` in `src/core/rule.ts`, unchanged, called "old rule" or "v1") next to six other ways of choosing who waits, including the proposed rule ("new rule" or "v2"), on 22 hand-built scenarios and 10,000 simulated weeks.
- Every policy is scored on one corrected cost model: a project's penalty past its schedule buffer, and an order's margin at risk (chance it walks × margin + account value + penalty).
- The new rule ranks with that same model, so with perfect inputs it has a home advantage. The fair test is the run with noisy estimates (log error 1.0 ≈ 2.7× wrong: RM24.6k a week).
- Seed 20261207. All data is synthetic. Results are a test of the logic, not a saving.

Run from the repo root: `npx tsx refdocs/audit/2026-12-07/scenario-suite.ts` (rewrites `results.json`; takes about a minute).

Headline (RM thousand of waiting cost a week, 10,000 weeks): booking order 71.7 · group first 60.8 · highest revenue 82.5 · highest margin 79.6 · highest delay cost 38.9 · old rule 23.7 · new rule 20.7 · perfect hindsight 20.0.
