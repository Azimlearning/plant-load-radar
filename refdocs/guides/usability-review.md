# Usability review — 2026-12-08

> Walk-through of the running app (production build, 1440 px and phone width, dark and light). Ranked by how much each
> issue costs a scheduler during the week-51 story. Each has a proposed fix and a size (S < 1 h, M ≈ half a day).
> Status: all done. #2, #4, #5, #6, #7, #10 in L15; #1, #3, #8, #9 in L18 (#1 as a demo path plus "Show all pages" listing every page, no page search).

| # | Finding | Where | Why it hurts | Proposed fix | Size |
|---|---|---|---|---|---|
| 1 | 20 pages hide behind 5 sections; a section's pages only appear once you are inside it, and the collapsed rail shows icons only | sidebar | Huddle, Ask the board, Call-offs and the new add-ons are hard to find; first-time viewers stay on Overview | Show every section's pages in the expanded sidebar; add a page search (⌘K / "/") over the 20 page names | M |
| 2 | Early warning & reliability sit under "Data & scenarios" | sidebar | They are scheduling tools, not data settings; the pitch calls them out on slide 5 | Move to Allocation, after Capacity & ranking; link the warning from the Overview "Needs attention" queue | **Done: under Allocation; Overview "Needs attention" links it** |
| 3 | The same "Week 51 is 2,000 m³ short" block and strip repeat on Overview, Board and Decisions | 3 pages | Each page re-reads the story before its own job; Decisions starts its form below the fold | Keep the full story on Overview; on Board and Decisions show a one-line summary bar and start with the page's own job | M |
| 4 | Page intros run 3–4 lines and sometimes say the same thing twice (Decisions: "The rule recommends; a person decides" then "The system recommends; you decide") | most pages | Reading load before the first action | One sentence per intro; move the rest under a "How this works" disclosure | **Done: `Intro` shows one sentence, the rest under "How this works"; Decisions' duplicate line removed** |
| 5 | The scheduler types their name for every decision and every "Add to the board" | Decisions, Try it | Repetitive; typos split one person into two in the log | Remember the name per browser (prefilled, editable); still required and still sent to the server | **Done: `NameInput` remembers the name per browser (Decisions, Try it, Call-offs)** |
| 6 | Week labels without a year or date: "Week 1, Week 2" on the add-ons page | /addons | Around New Year, Week 1 reads as last January | Use "Week 1 (from Mon 28 Dec)" or "2027-W01" wherever a week crosses the year | **Done on /addons and the Overview queue: "Week 1 (2027)"** |
| 7 | Phone: the synthetic-data banner wraps to three uppercase lines; the breadcrumb and data chip truncate ("EARLY WARNING …", "SYNTHETIC D…") | every page, 375 px | A fifth of the first screen is chrome before content | Short banner text on phones ("Synthetic demo data — not Chin Hin's"); drop the chip text on phones, keep the dot | **Done: "Synthetic demo data, not Chin Hin's" on phones; chip shows its dot only; full text kept for screen readers** |
| 8 | 11 px uppercase tracked labels everywhere (KPI labels, table heads, banner) | global | Harder to scan than sentence case at that size; a projector makes it worse | Sentence case at 12–13 px for labels; keep uppercase only for status pills | S |
| 9 | Jargon without an explanation outside the KPI cards: build-ahead, call-off, walk chance, free capacity after confirmed orders | Board, Decisions, add-ons | A panel member or new scheduler stalls on terms | Reuse the KPI "What is this?" disclosure as a small glossary tip next to first use on each page | M |
| 10 | Dark only (D-30) was hard to read on a bright projector | global | — | **Done:** light mode toggle in the top bar (D-32) | — |

## What already works well

- One clear headline per screen with the shortage and the money at stake; red is reserved for action and shortage.
- Every figure has a source or "illustrative" label; nothing is sent without a named person.
- Keyboard path, skip link, focus rings and axe (both themes) pass on every route, desktop and phone.
- The requests table has search, filters, sorting and a row count.

## Suggested order

2 → 5 → 6 → 7 → 4 (all small, about half a day together), then 1 and 3 (navigation and de-duplication), then 8 and 9.
