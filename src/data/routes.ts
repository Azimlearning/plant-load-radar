// The app's page addresses, and the shape of the counts shown beside them in the navigation. Here, below the UI, so
// server code (src/ledger/nav-session.ts) can build the counts without importing from src/app (L8 review). The
// navigation in src/app/shell.tsx is typed against this list, so the two cannot drift apart.

export const PAGE_HREFS = ["/", "/requests", "/scenarios", "/settings", "/about", "/board", "/inbox", "/inbox/try", "/decisions", "/huddle", "/ask", "/calloffs", "/outbox", "/ledger", "/finance", "/value", "/pilot", "/sources", "/addons", "/levers", "/fill", "/group", "/tour"] as const;

export type PageHref = (typeof PAGE_HREFS)[number];

/** Counts shown beside a nav item, as slide 9 shows "Orders inbox (3)". Strings come from the view-model, never computed in the UI. */
/** The counts beside the navigation items, keyed by page, plus the plant whose scheduler is using the app (ADR D-46). */
export type NavCounts = Partial<Record<PageHref, string>> & { plant?: string };
