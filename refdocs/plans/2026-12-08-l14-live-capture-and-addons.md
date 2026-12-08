# L14 — Live capture to the board, and the two "beyond the brief" add-ons

> Plan doc (CLAUDE.md rule 2). Execution: `refdocs/execution/2026-12-08-l14-live-capture-and-addons.md`. ADR: D-31.

## Why

The user (2026-12-08): "include the beyond the brief functionalities into the system", and "nothing should be hard coded.
everything should be live and working, not just mock up. list down all functionalities and its backend completion, and
work on it". The audit (`refdocs/guides/feature-inventory.md`) found every page already computes from data files through
the calculator, and `check:literals` passes. The real gaps:

1. **Capture stops at reading.** "Read a new message" says "Nothing is saved, added to the board or sent". A confirmed order
   read from a message cannot become a request, so the inbox is a viewer, not an intake.
2. **The deck's two add-ons do not exist** (slide 5: demand early warning; customer reliability profile).
3. **Stale sample dates.** The try-it example still says "Tue 20 Oct" and the as-of fallback is in October, from before the
   dataset moved to December (ADR D-28).

## Scope (user's choice, 2026-12-08: "Rule-based, shown only")

- **Capture to board.** A person adds a read line to the board. The server re-reads the message with the rules reader and
  trusts no figure from the form. Only a **firm** line (a PO or call-off reference: the rule's eligibility step) whose party
  is matched and whose week is in the horizon becomes a request. It is kept per visitor, like call-offs (ADR D-19), and from then on
  every page — board, ranking, decisions, ledger — treats it as any other request.
- **Demand early warning.** Plain arithmetic, no model: each group project's programme (stage, weeks, wall area, block
  thickness) gives m³ per week; what is not yet ordered or reserved is "expected, not allocated". The calculator compares
  free capacity with requests plus expected demand week by week and flags weeks that would go short, with how many weeks of
  warning the programme gave. It never feeds the rule (eligibility: forecasts are shown, not allocated). Build-ahead holding
  cost is shown as a band from the public carrying-cost range.
- **Customer reliability profile.** Each outside customer's record (offers to wait, accepted, orders changed, days to pay)
  gives a walk-chance range (Wilson interval); with no record the deck's assumed 5–50% stands. The cost of making them wait
  = walk chance × (order margin + account value). Shown beside the assumed range with how much tighter it is. It does not
  change the ranking.

Both add-ons are read from new synthetic files with manifest rows; every figure on screen goes through `Figures`.

## Out of scope

Forecasting models (D-02 stands), reliability changing the rank, real WhatsApp/Kingdee/Teams connections, sign-in.

## Exit criteria

- A firm sample message can be added from `/inbox/try` and then appears on `/requests` and the board; refusals are shown in words.
- `/addons` shows both add-ons from data; the honesty test passes (no unregistered figure).
- Unit tests for the core arithmetic and refusals; `npm test`, lint, typecheck, `check:literals`, build pass.
- Inventory doc lists every feature and its backend state.
