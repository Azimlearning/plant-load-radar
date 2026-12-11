// Matching: link a party name as written ("Velquin", "velquin residences", "Velquin/Elvarra") to a known party, or say why not.
// It never picks between two plausible parties; it returns both and marks the match `conflicting` (ADR D-16).

import type { Confidence, ExtractedLine, InboxMessage } from "./types";

export interface KnownParty {
  id: string;
  /** e.g. "Velquin Residences" */
  name: string;
  /** Short forms people write, e.g. "Velquin" (ADR D-40). */
  aliases?: string[];
}

export interface PartyMatch {
  raw: string | null;
  candidates: string[];
  chosen: string | null;
  confidence: Confidence;
  reason: string;
}

export type Relation = { id: string; kind: "duplicate" | "confirms" };

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

/** "Velquin/Elvarra" -> ["velquin", "elvarra"]: one key per party named. */
function keysOf(name: string): string[] {
  return name.split("/").map(norm).filter((k) => k !== "");
}

export function matchParty(raw: string | null, known: KnownParty[]): PartyMatch {
  if (!raw) return { raw, candidates: [], chosen: null, confidence: "missing", reason: "no party named" };
  const wanted = keysOf(raw);
  const byKey = new Map(known.flatMap((p) => [p.name, ...(p.aliases ?? [])].map((k) => [norm(k), p.id] as const)));
  const candidates = [...new Set(wanted.map((k) => byKey.get(k)).filter((id): id is string => !!id))];
  if (wanted.length > 1 && candidates.length > 0) {
    return { raw, candidates, chosen: null, confidence: "conflicting", reason: `"${raw}" could mean ${candidates.length} parties` };
  }
  if (candidates.length === 1) return { raw, candidates, chosen: candidates[0]!, confidence: "confirmed", reason: "" };
  return { raw, candidates: [], chosen: null, confidence: "missing", reason: `"${raw}" is not a known party` };
}

/** What makes two lines the same order: who, what, how much, by when. */
export const orderKey = (l: ExtractedLine, partyId: string | null): string | null => {
  if (!partyId || l.product.value === null || l.volumeM3.value === null || l.neededBy.value === null) return null;
  return [partyId, l.product.value, l.volumeM3.value, l.neededBy.value].join("|");
};

export const DUPLICATE_WINDOW_DAYS = 14;
export const receivedMs = (m: InboxMessage): number => new Date(m.receivedAt).getTime();
