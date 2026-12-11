# L20 — Your numbers, a sister plant, mixed-language messages

**Why:** user, 2026-12-11: "do 1,2,3,7" on the suggestion list (7 is L19). #1 lets a judge type their own inputs and
watch the call change; #2 adds "move before refuse": check a second plant before telling a customer to wait; #3 gives
the readers messages in the Malay-English mix real WhatsApp orders use, ready for the first live model run.

## Scope

1. **Your numbers (Decisions).** For each party in the contested week: a project's late penalty a day, days of slip
   per week of waiting, and float; a customer's margin per m³. The call is recomputed in the browser by the same
   calculator (`src/core`). Nothing is recorded; the panel says so.
2. **Sister plant (ADR D-37).** One more fictional plant, Plant T, given only as its spare m³ per week and an
   illustrative haul cost per m³. For each request the rule moves to a later week, a pure function checks whether
   Plant T has room that week and whether hauling costs less than the ringgit at stake. Shown on the decision card as
   advice; the scheduler still decides. Not a second board, not transfer pricing.
3. **Mixed messages.** A separate sample file (`inbox-samples-mixed.json`) with gold readings; `eval:mixed:rules`
   and `eval:mixed:model`; the messages appear in the try page's sample list. The 22-message baseline is untouched.
4. **Dates found on the way:** requests confirmed after the planning date move back whole weeks (part of L19's
   date fix).

**Out of scope:** recording a move in the decision log; a second plant's own board, orders or requests; running the
live model (needs the user's key).

**Exit criteria:** every new number comes from the calculator or labelled data; unit, lint, typecheck, literals,
e2e, smoke pass.
