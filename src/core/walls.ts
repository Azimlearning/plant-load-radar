// Walls-stage billing (ADR D-39): under HDA Schedules G and H a developer bills a share of the price once the walls are
// up. AAC blocks are those walls, so each cubic metre delivered unlocks a slice of that billing. Pure: no I/O.

import type { Band } from "./reliability";

/**
 * Billing a delivery unlocks: blocks' value ÷ (blocks' share of the price) × walls stage share. A higher AAC share
 * means blocks are a bigger part of each home, so each cubic metre unlocks less; the band runs from high share to low.
 */
export function wallsBillingRM(volumeM3: number, pricePerM3RM: number, wallsStageShare: number, aacShareOfPrice: Band): Band {
  if (volumeM3 < 0 || pricePerM3RM < 0) throw new Error("volume and price must be >= 0");
  if (wallsStageShare < 0 || wallsStageShare > 1) throw new Error("walls stage share must be between 0 and 1");
  if (aacShareOfPrice.low <= 0 || aacShareOfPrice.high < aacShareOfPrice.low) throw new Error("AAC share must be a positive band");
  const blocks = volumeM3 * pricePerM3RM;
  return { low: (blocks / aacShareOfPrice.high) * wallsStageShare, high: (blocks / aacShareOfPrice.low) * wallsStageShare };
}
