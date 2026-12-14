import type { ReactNode } from "react";
import Link from "next/link";
import type { NavCounts, PageHref } from "@/data/routes";
import { Icon, type IconName } from "./icons";
import { NavControls } from "./nav-controls";
import { ThemeToggle } from "./theme-toggle";
import { TourBar } from "./tour-bar";
import { ViewToggle } from "./view-toggle";

export type { NavCounts, PageHref };

interface NavItem {
  href: PageHref;
  label: string;
}
interface Section {
  label: string;
  href: PageHref;
  icon: IconName;
  /** One line under the section in the sidebar's tooltip: what the section is for. */
  hint: string;
  pages: readonly NavItem[];
}

// The workflow, in order (ADR D-28, supersedes D-26's five sections): see the situation, look at what is asked,
// allocate, check the record, then test assumptions. Every older route stays where it was; only its home moves.
const SECTIONS = [
  { label: "Overview", href: "/", icon: "home", hint: "Capacity, shortfall and what needs a decision", pages: [{ href: "/", label: "Plant overview" }] },
  {
    label: "Requests",
    href: "/requests",
    icon: "inbox",
    hint: "Every request for plant capacity",
    pages: [
      { href: "/requests", label: "All requests" },
      { href: "/inbox", label: "Order inbox" },
      { href: "/inbox/try", label: "Order capture" },
      { href: "/calloffs", label: "Call-offs & reserved slots" },
    ],
  },
  {
    label: "Allocation",
    href: "/board",
    icon: "scale",
    hint: "Capacity against demand, ranking and the decision",
    pages: [
      { href: "/board", label: "Capacity & prioritisation" },
      { href: "/decisions", label: "Allocation approval" },
      { href: "/addons", label: "Demand risk & customer reliability" },
      { href: "/levers", label: "Commercial levers" },
      { href: "/fill", label: "Line utilisation" },
      { href: "/group", label: "Group capacity view" },
      { href: "/huddle", label: "Weekly planning review" },
      { href: "/ask", label: "Capacity enquiry" },
    ],
  },
  {
    label: "Decision history",
    href: "/ledger",
    icon: "history",
    hint: "Who decided what, when and why",
    pages: [
      { href: "/ledger", label: "Decision log" },
      { href: "/finance", label: "Finance view" },
      { href: "/outbox", label: "Outbound messages (simulated)" },
    ],
  },
  {
    label: "Data & scenarios",
    href: "/scenarios",
    icon: "layers",
    hint: "Demo dataset, assumptions and what-if scenarios",
    pages: [
      { href: "/scenarios", label: "Dataset & what-if" },
      { href: "/sources", label: "Sources & assumptions" },
      { href: "/value", label: "Cost of current process" },
      { href: "/pilot", label: "Pilot scorecard" },
    ],
  },
] as const satisfies readonly Section[];

const SECONDARY = [
  { href: "/tour", label: "Guided demo", icon: "clock" },
  { href: "/settings", label: "Settings", icon: "settings" },
  { href: "/about", label: "About this demo", icon: "info" },
] as const satisfies readonly { href: PageHref; label: string; icon: IconName }[];

/** The demo path (ADR D-35): the pages a first-time viewer sees in the sidebar, and the order "Next" walks them. */
const CORE = new Set<PageHref>(["/", "/requests", "/board", "/decisions", "/ledger", "/fill"]);
const STORY: readonly { href: PageHref; label: string }[] = [
  { href: "/", label: "Plant overview" },
  { href: "/board", label: "Capacity & prioritisation" },
  { href: "/decisions", label: "Allocation approval" },
  { href: "/ledger", label: "Decision log" },
  { href: "/fill", label: "Line utilisation" },
];
const extra = (core: boolean) => (core ? undefined : "");

const sectionOf = (current?: PageHref): Section | undefined => (SECTIONS as readonly Section[]).find((s) => s.pages.some((p) => p.href === current));
const ALL_PAGES: readonly NavItem[] = [...(SECTIONS as readonly Section[]).flatMap((s) => s.pages), ...SECONDARY];
const pageOf = (current?: PageHref) => ALL_PAGES.find((p) => p.href === current);

/**
 * The frame every screen shares: a navy sidebar with the workflow's five sections (the current one opens to show its
 * pages), a compact top bar with the page's place and the synthetic-data notice, and the page. Layout only: it prints
 * the strings it is given. On narrow screens the sidebar becomes a drawer behind a menu button.
 */
export function Shell({ current, banner, title, lede, kicker, counts, hero, actions, children }: { current?: PageHref; banner: string; title: string; lede?: ReactNode; kicker?: string; counts?: NavCounts; hero?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const section = sectionOf(current);
  const page = pageOf(current);
  return (
    <div className="app">
      <a className="skip-link" href="#content">
        Skip to the page content
      </a>
      <p className="banner" role="note">
        <span className="data-dot" aria-hidden="true" />
        <span className="banner-long">{banner}</span>
        <span className="banner-short" aria-hidden="true">
          Synthetic demo data, not Chin Hin&apos;s
        </span>
      </p>
      <div className="frame">
      <aside className="sidebar" id="sidebar" aria-label="Main">
        <div className="sidebar-head">
          <Link className="brand" href="/">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="brand-text">
              <span className="brand-name">Plant Load Radar</span>
              <span className="brand-sub">Capacity allocation</span>
            </span>
          </Link>
        </div>
        <nav className="sidenav" aria-label="Sections">
          <ul>
            {SECTIONS.map((s) => {
              const open = section?.href === s.href;
              const count = counts?.[s.href];
              const corePages = s.pages.filter((p) => CORE.has(p.href)).length;
              return (
                <li key={s.href} className={open ? "open" : undefined} data-extra={extra(CORE.has(s.href) || open)}>
                  <Link href={s.href} className="sidenav-section" aria-current={current === s.href ? "page" : open ? "true" : undefined} title={s.hint}>
                    <Icon name={s.icon} />
                    <span className="sidenav-label">{s.label}</span>
                    {count ? <span className="nav-count" aria-label={`${count} waiting`}>{count}</span> : null}
                  </Link>
                  {s.pages.length > 1 ? (
                    <ul className="sidenav-pages" data-extra={extra(corePages > 1 || (open && !CORE.has(current!)))}>
                      {s.pages.map((p) => (
                        <li key={p.href} data-extra={extra(CORE.has(p.href) || p.href === current)}>
                          <Link href={p.href} aria-current={p.href === current ? "page" : undefined}>
                            <span className="sidenav-label">{p.label}</span>
                            {counts?.[p.href] ? <span className="nav-count">{counts[p.href]}</span> : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>
        <nav className="sidenav sidenav-secondary" aria-label="Settings and help">
          <ul>
            {SECONDARY.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="sidenav-section" aria-current={current === s.href ? "page" : undefined}>
                  <Icon name={s.icon} />
                  <span className="sidenav-label">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ViewToggle />
          <p className="sidenav-note">Decision support only. A named person approves every allocation.</p>
        </nav>
      </aside>
      <div className="main-col">
        <header className="topbar">
          <NavControls />
          {counts?.plant ? (
            <span className="plant-chip" data-testid="plant-chip">
              {counts.plant}<span className="plant-chip-role"> <span aria-hidden="true">·</span> scheduler view</span>
            </span>
          ) : null}
          <nav className="crumbs" aria-label="You are here">
            {section && section.href !== current ? (
              <>
                <Link href={section.href}>{section.label}</Link>
                <span aria-hidden="true">/</span>
              </>
            ) : null}
            <span aria-current="page">{page?.label ?? title}</span>
          </nav>
          <a className="data-chip" href="/scenarios">
            <span className="data-dot" aria-hidden="true" />
            <span className="data-chip-text">Synthetic demo dataset</span>
          </a>
          <ThemeToggle />
        </header>
        <main id="content" className="content" tabIndex={-1}>
          <TourBar />
          {hero ?? (
            <div className="page-head">
              <div className="page-head-text">
                {kicker ? <p className="page-for">For: {kicker}</p> : null}
                <h1 className="title">{title}</h1>
                {lede ? <div className="lede">{lede}</div> : null}
              </div>
              {actions ? <div className="page-actions">{actions}</div> : null}
            </div>
          )}
          {children}
          <NextStep current={current} />
        </main>
      </div>
      </div>
    </div>
  );
}

/** "Next" along the demo path, so a walk-through is one button per step. */
function NextStep({ current }: { current?: PageHref }) {
  const i = STORY.findIndex((p) => p.href === current);
  const next = i >= 0 ? STORY[i + 1] : undefined;
  if (!next) return null;
  return (
    <nav className="next-step" aria-label="Next step">
      <Link className="button" href={next.href}>
        Next: {next.label}
      </Link>
    </nav>
  );
}
