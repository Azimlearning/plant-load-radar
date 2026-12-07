"use client";

// Per-browser conveniences kept in localStorage, read through useSyncExternalStore so the server render and the first
// client render agree. Storage can be blocked (private windows, policies), so every access is wrapped.

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};

export function readStore(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(key: string, value: string | null): boolean {
  let ok = true;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    ok = false;
  }
  listeners.forEach((l) => l());
  return ok;
}

/** The stored value, or `serverValue` while rendering on the server (and in the hydration pass). */
export function useStored(key: string, serverValue: string | null = null): string | null {
  return useSyncExternalStore(subscribe, () => readStore(key), () => serverValue);
}

const noop = () => () => {};
/** True once running in the browser after hydration; false on the server. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
