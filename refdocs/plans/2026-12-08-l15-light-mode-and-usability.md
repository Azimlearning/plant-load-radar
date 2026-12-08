# L15 — Light mode and a usability pass

**Why:** the user asked (2026-12-08) for a usability analysis with improvements, and for a light mode. D-30 made the app dark only; on a projector in a bright room dark is harder to read (D-30's own trade-off).

**Scope**
1. Light mode as a choice, not a replacement: the D-30 dark look stays the default. A toggle in the top bar switches it; the choice is kept per browser (localStorage) and applied before first paint, so there is no flash.
2. Every colour in `globals.css` goes through a token, so a theme is one block of variables. No component changes colour logic.
3. A usability review written to `refdocs/guides/usability-review.md`: findings ranked by impact, each with a proposed fix. Only the review is in scope; the fixes wait for the user's pick.

**Out of scope:** changing layout or copy beyond what the theme needs.

**Exit criteria:** both themes pass axe (contrast included) on every route, desktop and phone; unit tests, lint, typecheck, literals, e2e and smoke pass; screens checked by eye in both themes.

**Scope added 2026-12-08** (user: "Yes, do them"): usability fixes #2, #4, #5, #6, #7 from the review.
