# L18 execution — Close the gaps

Order: core flip points with tests → decisions view-model and table → demo path (sidebar, toggle, next step) →
Overview fold → labels, glossary, contrast, sign-in note → judge Q&A → gates → docs → deploy.

| Step | Files |
|---|---|
| Flip points | `src/core/flip.ts` (+3 tests) |
| Input check on Decisions | `src/data/decisions.ts` (`inputs`), `src/app/decisions/decisions.tsx` |
| Demo path | `src/app/shell.tsx` (`CORE`, `STORY`, `NextStep`), `src/app/view-toggle.tsx`, `src/app/layout.tsx` (pre-paint script), `globals.css` |
| Overview fold | `src/app/overview.tsx` |
| Labels, glossary, contrast | `globals.css`, `src/app/glossary.tsx`, board, decisions, addons, call-offs |
| Q&A | `refdocs/guides/judge-qa.md` |

## Deviations

- The plan and execution docs were written after the code, in the same session (rule 2 asks for them first).
- The "Step n of 4" label on the Next button was dropped: a page's printed numbers must come from its model, and the
  shell has no model. The button alone carries the path.
- Default is the demo path; the hiding is CSS on `data-extra`, so no page is removed and every address still works.
- The current page's section stays visible in the sidebar even when it is not on the demo path.
