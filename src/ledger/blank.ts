// Server-side only. "Start from an empty board" (ADR D-48): a per-browser switch for a tour that begins with no open
// requests and no decision history, then fills up from messages and bookings the visitor adds. The plant's capacity and
// its already-confirmed orders stay, so free capacity is the same as in the full story.

import { cookies } from "next/headers";
import type { DemoHistory, SyntheticScenario } from "@/data/schema";

export const BLANK_COOKIE = "plr_blank";
const EIGHT_HOURS_S = 8 * 60 * 60;

export async function isBlank(): Promise<boolean> {
  return (await cookies()).get(BLANK_COOKIE)?.value === "1";
}

export async function setBlank(on: boolean): Promise<void> {
  const jar = await cookies();
  if (on) jar.set(BLANK_COOKIE, "1", { httpOnly: true, sameSite: "lax", path: "/", maxAge: EIGHT_HOURS_S, secure: process.env.NODE_ENV === "production" });
  else jar.delete(BLANK_COOKIE);
}

/** Pure: the scenario with no open requests. Capacity, confirmed orders and the parties stay. */
export const blankScenario = (s: SyntheticScenario): SyntheticScenario => ({ ...s, requests: [] });

/** Pure: the seeded history with no entries. */
export const blankHistory = (h: DemoHistory): DemoHistory => ({ ...h, entries: [] });
