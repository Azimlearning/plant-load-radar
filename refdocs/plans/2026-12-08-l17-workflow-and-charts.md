# L17 — Faster workflow for sales and the scheduler, charts everywhere, fewer words

**Why:** user, 2026-12-08: "build 1 and 2, also apply relevant and helpful visualisations to all. and the dashboard too make it more chart based … make everything less wordy".

**Scope**
1. **Book it** on Ask the board: an answer with a week that has room gets a form (customer, week, PO or call-off reference, name) that puts the order on the board.
2. **Fix in place** on the Orders inbox: a line that needs a person gets a form prefilled with what was read (customer, needed-by date, volume, reference); the person completes it and adds it to the board.
   Both post to one server action that re-validates everything (known party, whole volume, week inside the horizon, a reference so only confirmed orders compete, no duplicate) and stores per visitor, as L14.
3. **Charts:** one small HTML/CSS chart kit (columns, bars with ranges, segmented bar, legend), no library. Overview: demand by week split internal/external against free capacity (the brief's "viewed together"), the priority queue as bars, spare capacity to sell. Charts on requests, inbox, ask, ledger/finance, value, pilot, early warning, levers. Colours: blue and aqua series (validated for colour-blind separation in both themes), red only for shortage.
4. **Fewer words:** method paragraphs fold under "How this is worked out"; summaries cut to one line.

**Out of scope:** changing the rule; sending anything.

**Exit criteria:** unit, lint, typecheck, literals, e2e (axe in both themes), smoke pass; each chart has a text equivalent (the table or a list) and a hover title.
