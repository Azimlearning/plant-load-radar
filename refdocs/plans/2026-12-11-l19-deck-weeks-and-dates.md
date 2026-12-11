# L19 — The app speaks the deck's weeks; no project hands over in the past

**Why:** user, 2026-12-11, with deck v27: "update from the deck". The deck now uses weeks 41–46 with week 43 short
and puts the plant in December 2026; it asks the app to say "week 43", not W51. The earlier review also flagged
projects with handover dates already past while still ordering blocks, and Project A already late before any decision.
Asked how to show week 43, the user answered "follow the deck".

**Scope**
1. Keep the December 2026 calendar (ADR D-28). Label weeks in the deck's numbering: 2026-W51 is "Week 43", and the
   weeks around it count on (W53 is 45, 2027-W01 is 46). Typed questions ("week 43") mean the deck's week.
2. Project dates: Project A sits exactly on its deadline (31 Mar 2027) with no float, so a week's wait is still
   3 days late and RM435,616. Any project projected to hand over within 8 weeks of the planning date (or already
   past) moves later with its deadline, so float and every ringgit stay the same.

**Out of scope:** changing any figure; renaming data keys or request ids (they keep ISO weeks).

**Exit criteria:** RM435,616 and RM18,073 unchanged; no "W51"-style label left in page text; unit, lint, typecheck,
literals, e2e, smoke pass.
