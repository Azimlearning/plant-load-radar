# L17 execution — workflow and charts

Plan: `refdocs/plans/2026-12-08-l17-workflow-and-charts.md`.

1. `checkBooking` in `src/data/captured.ts` (+tests); server action `src/app/book-actions.ts`.
2. Ask: `AskModel.booking`; form; error from `bookError`.
3. Inbox: `LineView.fix`, party list; form per needs-person line.
4. `src/app/charts.tsx` + CSS tokens `--series-1`, `--series-2`.
5. Overview, requests, inbox, ask, finance, value, pilot, addons, levers: chart data in view-models, charts in pages.
6. `Method` fold for method paragraphs; trim summaries.
7. Tests, e2e (book it; fix in place), smoke, both themes by eye.

## Deviations

- The overview skyline is replaced by "Demand by week" columns (internal, outside, free-capacity line); the queue list became bars.
- Levers and addons tables are folded under "Show as a table", not removed: each chart keeps a table equivalent.
- The inbox honesty test ("no form") was rewritten: the page now has one form, to complete a line, which sends nothing.
- Charts also went on value (cost ranges), pilot (policy bars), finance (month columns), Ask (week split), inbox and requests (segmented bars).
- `.chart-scroll` needed `position: relative`: absolutely positioned screen-reader text escaped the scroll box on phones.
- The "I am…" role switch (#3 of the workflow list) was not in scope and was not built.
