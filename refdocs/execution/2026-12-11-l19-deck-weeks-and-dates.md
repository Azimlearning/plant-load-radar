# L19 execution — Deck weeks and dates

| Step | Files |
|---|---|
| Week helpers | `src/core/weeks.ts` (`weeksBetween`, `weekNumberOf`, `weekOfNumber`, `WeekLabel`) + tests |
| Anchor in data | `deck-story-params.json` (`weekLabel`, `minHandoverLeadDays`, `featuredProject.handoverDeadline`), schema, `deck-story.ts` |
| Labels | `Figures(weekLabel)` and `fig.shortWeek` in `board.ts`; every view-model passes `s.weekLabel`; year suffixes dropped when the anchor is set |
| Questions | `parseQuestion` and the model question reader take the anchor |
| Tests | expectations moved to the deck's numbers; replay fixture regenerated |

## Deviations

- Plan and execution docs written after the code, in the same session.
- Request ids (`req-2026-W51-01`) still carry the ISO week: they are identifiers, not labels.
- The base 12-week scenario (`scenario.json`) is unchanged and keeps ISO labels; only the deck story has the anchor.
