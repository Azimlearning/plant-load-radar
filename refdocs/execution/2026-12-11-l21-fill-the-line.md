# L21 execution

| Step | Files |
|---|---|
| Public precedent | `data/public/kota-tinggi-rampup.json` + manifest row |
| Policy | `assurancePolicy` in `deck-story-params.json` → scenario; schema |
| Calculator | `src/core/utilisation.ts`, `src/core/assurance.ts` + tests |
| Contracts | `AssuranceContractSchema`, `assuranceStore` (visitor), `src/data/assurance.ts` (check, apply), `toWeekCapacities` adds assured volume |
| Page | `src/data/fill.ts`, `src/app/fill/*` (page, actions, client slider) |
| Nav | `/fill` in Allocation, demo path and Next |
| Checks | honesty test, e2e, smoke |

## Deviations

- The terms (deposit share, credit, longest contract, slider step) live in their own file, `data/synthetic/assurance-terms.json`, not in the deck-story params, so the deck-story scenario did not need regenerating.
- Contracts are held in a new `assured` list on the scenario, not as reservations: reservations belong to projects, contracts to outside customers. `toWeekCapacities` adds them to committed volume, so every page sees them.
- The spare-capacity calculation moved out of `buildLevers` into `sellableFor` so both pages share it; `/levers` output is unchanged (its tests pass).
- Customers are ranked by the top of their walk-away range (Wilson bound), not the raw rate, so 22 of 24 beats 5 of 5.
- Big line figures are rounded to the nearest RM1,000; the margin is a placeholder, so more digits would be false precision.
- Added a "requests waiting" column so the short week does not look idle in the committed-demand table.
