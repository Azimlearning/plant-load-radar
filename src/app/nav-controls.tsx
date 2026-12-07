"use client";

// The two sidebar controls: a menu button that opens the sidebar as a drawer on narrow screens, and a collapse button
// that shrinks it to icons on wide ones. State lives on <html> as data attributes so plain CSS does the layout; the
// collapsed choice is a per-browser convenience kept in localStorage (wrapped, since storage can be blocked).

import { useEffect, useState } from "react";
import { useHydrated, useStored, writeStore } from "./client-store";
import { Icon } from "./icons";

const KEY = "plr.sidebar";

export function NavControls() {
  const [open, setOpen] = useState(false);
  const collapsed = useStored(KEY) === "collapsed";
  // The buttons only make sense once this script runs, so the server-rendered page has none (read-only pages stay so).
  const ready = useHydrated();

  useEffect(() => {
    document.documentElement.dataset.sidebar = collapsed ? "collapsed" : "open";
  }, [collapsed]);
  useEffect(() => {
    document.documentElement.dataset.drawer = open ? "open" : "closed";
  }, [open]);
  // Following a link in the drawer closes it.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => (e.target as Element | null)?.closest?.("#sidebar a") && setOpen(false);
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggleCollapsed = () => writeStore(KEY, collapsed ? "open" : "collapsed");

  if (!ready) return null;
  return (
    <>
      <button type="button" className="icon-button menu-button" aria-controls="sidebar" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name={open ? "close" : "menu"} size={20} />
        <span className="sr-only">{open ? "Close navigation" : "Open navigation"}</span>
      </button>
      <button type="button" className="icon-button collapse-button" aria-controls="sidebar" aria-expanded={!collapsed} onClick={toggleCollapsed}>
        <Icon name={collapsed ? "expand" : "collapse"} size={18} />
        <span className="sr-only">{collapsed ? "Expand the sidebar" : "Collapse the sidebar"}</span>
      </button>
      {open ? <button type="button" className="scrim" aria-label="Close navigation" tabIndex={-1} onClick={() => setOpen(false)} /> : null}
    </>
  );
}
