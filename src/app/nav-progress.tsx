"use client";

// Instant feedback on navigation (L30 follow-up). Most pages render on the server per request, so a click used to show
// nothing until the answer came back and looked dead ("I gotta press twice"). A click on an internal link (or a form
// submit) shows a progress bar and a busy cursor at once; the bar ends when the new address is in place.

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

const BUSY = "busy";
/** Clear the bar anyway after this long, so a submit that stays on the same address never leaves it running. */
const NAV_TIMEOUT_MS = 10_000;

export function NavProgress() {
  const path = usePathname();
  const query = useSearchParams();
  useEffect(() => {
    delete document.documentElement.dataset.nav;
  }, [path, query]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      document.documentElement.dataset.nav = BUSY;
      clearTimeout(timer);
      timer = setTimeout(() => delete document.documentElement.dataset.nav, NAV_TIMEOUT_MS);
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      start();
    };
    // Capture phase: Next's <Link> cancels the click before it would bubble up to the document.
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", start);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", start);
      clearTimeout(timer);
    };
  }, []);
  return <div className="nav-progress" aria-hidden="true" />;
}
