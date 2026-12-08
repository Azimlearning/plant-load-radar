# L15 execution — light mode and usability review

Plan: `refdocs/plans/2026-12-08-l15-light-mode-and-usability.md`.

1. Tokenise the remaining literal colours in `globals.css` (`#fff` headings, field, sidebar, banner, top bar, alarm wash, hover, chart and bar fills). White text on red stays literal.
2. Add `:root[data-theme="light"]` with the light values (contrast ≥ 4.5:1 for text).
3. Inline script in `layout.tsx` sets `data-theme` from `localStorage["plr.theme"]` before paint; `ThemeToggle` in the top bar flips it.
4. e2e: run the axe sweep again with the light theme set.
5. Check by eye at 1440 and 375 in both themes.
6. Write the usability review.

7. Usability fixes: #2 move `/addons` to Allocation and add an Overview attention item (`AddonsModel.warningWeeks`, new optional `buildOverview` argument); #5 `NameInput` (localStorage `plr.name`); #6 year on cross-year weeks on /addons; #7 short phone banner and dot-only chip; #4 `Intro` component on every page whose intro is model text.

## Deviations

- None. White text on red (buttons, counts, skip link, alert icon) stays a literal `#fff`, as planned.
- #6 is scoped to /addons and the Overview queue, where weeks cross into 2027; `Figures.week` is unchanged because every other page stays inside 2026 and many tests pin "Week 51".
- Board, Value and the page-not-found intros keep their own short layout; they were already one or two lines.
