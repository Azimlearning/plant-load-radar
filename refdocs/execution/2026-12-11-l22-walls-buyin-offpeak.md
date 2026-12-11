# L22 execution

| Step | Files |
|---|---|
| Inputs | `walls` and `buyIn` in `data/synthetic/assurance-terms.json`; `public/hda-billing-stages.json` + manifest |
| Calculator | `src/core/walls.ts`; buy-in in `src/core/transfer.ts`; tests |
| Patience reuse | `patienceFor` extracted from `src/data/levers.ts` |
| View-model | optional `extras` on `buildDecisions`; `loadDecisionExtras` |
| UI | three blocks on the Decisions card |
| Checks | unit, e2e, smoke |

## Deviations

- The new inputs (AAC share of a home's price, buy-in premium) went into `assurance-terms.json` with the L21 terms, so the deck-story scenario did not need regenerating. The HDA walls stage is a new public file.
- `buildDecisions` takes the inputs as an optional sixth argument; without it the card is unchanged, so every existing caller and test stands.
- `patienceFor` extracted from `buildLevers`; `/levers` output is unchanged (its tests pass).
- In the demo story, buying in is never worth it: the only request the sister plant cannot take (Projects C and D) loses nothing by waiting. The card says so in words instead of hiding the option.
- Contractor B gets both a Plant T suggestion and an off-peak draft; the draft is introduced as the fallback ("If Plant T cannot ship it").
- Walls figures rounded to RM10,000: the AAC share is an assumption, so more digits would be false precision.
