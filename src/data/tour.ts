// The guided 80-second demo (ADR D-45): six stops, what to point at on each, and the seconds it gets. Words only: every
// figure the presenter points at is on the page itself, from the calculator.

import type { PageHref } from "./routes";

export interface TourStop {
  href: PageHref;
  label: string;
  /** What to point at, in one line. */
  say: string;
  seconds: number;
}

export const TOUR: readonly TourStop[] = [
  { href: "/", label: "Plant overview", say: "You are this plant's scheduler (its name is at the top of the page). The week that is short, and what the rule ranks first, in ringgit.", seconds: 10 },
  { href: "/inbox/try", label: "Order capture", say: "Pick a voice note: the AI transcribes and reads it, every field Inferred for a person to check.", seconds: 15 },
  { href: "/requests", label: "All requests", say: "Group projects and outside orders on one list, the same rule for both.", seconds: 10 },
  { href: "/decisions", label: "Allocation approval", say: "Both waits priced in ringgit; moving or buying in is checked before anyone waits. Approve and send.", seconds: 20 },
  { href: "/ledger", label: "Decision log", say: "Logged with a name and a reason; a receipt for the site's WhatsApp group.", seconds: 10 },
  { href: "/fill", label: "Line utilisation", say: "The bigger prize: the new line's idle weeks, sold forward for deposits.", seconds: 15 },
];

export const TOUR_KEY = "plr.tour";
export const tourSeconds = (): number => TOUR.reduce((t, s) => t + s.seconds, 0);
