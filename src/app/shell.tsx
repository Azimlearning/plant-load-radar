import type { ReactNode } from "react";
import Link from "next/link";
import type { NavCounts, PageHref } from "@/data/routes";

export type { NavCounts, PageHref };

interface NavItem {
  href: PageHref;
  label: string;
}
interface Section {
  label: string;
  href: PageHref;
  icon: string; // an SVG path for the phone tab bar; decorative
  pages: readonly NavItem[];
}

// Five sections, by task (ADR D-26). Each section's other pages sit in a sub-navigation row, so every page stays one
// click away without a 13-item sidebar. The overview (/) is the brand link. The route list itself is unchanged.
const SECTIONS = [
  {
    label: "Today",
    href: "/board",
    icon: "M4 20V12M10 20V6M16 20V9M20 20H3",
    pages: [
      { href: "/board", label: "Board" },
      { href: "/huddle", label: "Weekly huddle" },
      { href: "/ask", label: "Ask the board" },
      { href: "/calloffs", label: "Call-offs" },
    ],
  },
  {
    label: "Inbox",
    href: "/inbox",
    icon: "M4 13l2.5-7h11L20 13v6H4zM4 13h5l1 2h4l1-2h5",
    pages: [
      { href: "/inbox", label: "Orders inbox" },
      { href: "/inbox/try", label: "Try it" },
    ],
  },
  {
    label: "Decisions",
    href: "/decisions",
    icon: "M5 12l4 4 10-10",
    pages: [
      { href: "/decisions", label: "Decisions" },
      { href: "/outbox", label: "Outbox" },
    ],
  },
  {
    label: "Ledger",
    href: "/ledger",
    icon: "M6 4h12v16H6zM9 8h6M9 12h6M9 16h4",
    pages: [
      { href: "/ledger", label: "Ledger" },
      { href: "/finance", label: "Finance" },
    ],
  },
  {
    label: "Proof",
    href: "/value",
    icon: "M11 5a6 6 0 1 0 0 12a6 6 0 0 0 0-12zM20 20l-4.5-4.5",
    pages: [
      { href: "/value", label: "Cost of today" },
      { href: "/pilot", label: "Pilot scorecard" },
      { href: "/sources", label: "Sources" },
    ],
  },
] as const satisfies readonly Section[];

const sectionOf = (current?: PageHref) => SECTIONS.find((s) => s.pages.some((p) => p.href === current));
const countFor = (s: Section, counts?: NavCounts): string | undefined => counts?.[s.href];

/**
 * The frame every screen shares: the synthetic-data notice first (it must be the first thing a reader meets), a top
 * bar with five sections, a sub-navigation row for the current section, the page, and a bottom tab bar on phones.
 * Layout only: it prints the strings it is given.
 */
export function Shell({ current, banner, title, lede, kicker, counts, hero, children }: { current?: PageHref; banner: string; title: string; lede?: ReactNode; kicker?: string; counts?: NavCounts; hero?: ReactNode; children: ReactNode }) {
  const section = sectionOf(current);
  return (
    <div className="app">
      <div className="banner" role="note">
        {banner}
      </div>
      <a className="skip-link" href="#content">
        Skip to the page content
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" href="/" aria-current={current === "/" ? "page" : undefined}>
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Plant Load Radar
          </Link>
          <nav className="mainnav" aria-label="Pages">
            {SECTIONS.map((s) => (
              <Link key={s.href} href={s.href} aria-current={section?.href === s.href ? (current === s.href ? "page" : "true") : undefined}>
                {s.label}
                {countFor(s, counts) ? <span className="nav-count"> {countFor(s, counts)}</span> : null}
              </Link>
            ))}
          </nav>
        </div>
        {section && section.pages.length > 1 ? (
          <nav className="subnav" aria-label={`${section.label} pages`}>
            <div className="subnav-inner">
              {section.pages.map((p) => (
                <Link key={p.href} href={p.href} aria-current={p.href === current ? "page" : undefined}>
                  {p.label}
                  {counts?.[p.href] ? <span className="nav-count"> {counts[p.href]}</span> : null}
                </Link>
              ))}
            </div>
          </nav>
        ) : null}
      </header>
      <main id="content" className="content" tabIndex={-1}>
        {hero ?? (
          <div className="page-head">
            <h1 className="title">{title}</h1>
            {kicker ? <p className="page-for">{kicker}</p> : null}
            {lede ? <div className="lede">{lede}</div> : null}
          </div>
        )}
        {children}
      </main>
      <nav className="tabbar" aria-label="Sections">
        {SECTIONS.map((s) => (
          <Link key={s.href} href={s.href} aria-current={section?.href === s.href ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d={s.icon} />
            </svg>
            {s.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
