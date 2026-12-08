# L18 — Close the gaps from the honest review

**Why:** user, 2026-12-08, after an honest gap review: "fix all". The review's ten gaps split into what code can fix
and what only evidence, a key or a pilot can fix. This plan does the first and writes prepared answers for the second.

**Scope (code)**
1. **Demo path (gap 6).** The sidebar shows the four-step story by default (Overview, Requests, Capacity & ranking,
   Review & decide, Decision log); "Show all pages" reveals the rest and shows every section's pages (usability #1).
   A "Next" button walks the story. The Overview folds its queue, recent decisions, spare capacity and dataset panel
   under "More detail".
2. **Could an input be gamed? (gap 4).** On Decisions, for each competing request: how far its ringgit at stake would
   have to move before the call changes (re-running the same rule), and who should state and check that input
   (proposed for the pilot, not a Chin Hin policy).
3. **Usability #3, #8, #9:** shorter board lede; sentence-case labels at 12-13px; a "Terms used here" glossary on
   Board, Decisions, Early warning and Call-offs.
4. **Contrast:** light-mode chart series darkened to pass 3:1 (validator).
5. **Approval identity (gap 7):** say plainly that the name is typed, not a login, and what a pilot would use.

**Scope (no code):** `refdocs/guides/judge-qa.md`: honest answers for gaps 1, 2, 3, 5, 7, 8, 10.

**Out of scope:** a live model run (needs `ANTHROPIC_API_KEY`, which this machine does not have); connectors
(constraint 7); per-product capacity; a Bahasa Malaysia interface; logins.

**Exit criteria:** unit, lint, typecheck, literals, e2e (both themes, axe) and smoke pass; redeployed.
