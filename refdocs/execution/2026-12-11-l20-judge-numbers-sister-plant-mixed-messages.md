# L20 execution

| Step | Files |
|---|---|
| Sister plant data | `deck-story-params.json` (`sisterPlant`), schema (optional `sisterPlant` on the scenario), `deck-story.ts`, manifest note |
| Move check | `src/core/transfer.ts` + test; `src/data/decisions.ts` (`PendingView.sister`); `decisions.tsx` |
| Your numbers | `src/app/decisions/your-numbers.tsx` (client); page passes the scenario |
| Mixed messages | `data/synthetic/inbox-samples-mixed.json` + manifest row; `scripts/eval-llm.ts` `--set mixed`; try page samples; test |
| Tests | unit tests for each; one e2e for Your numbers |

## Deviations

(filled in as the work goes)
