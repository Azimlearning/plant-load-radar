// "Terms used here" (usability review #9): the plant's words explained where they are first used. Words only; no figures.

export const TERMS = {
  free: ["Free capacity", "What the plant can still make in a week after confirmed orders and reserved call-off slots."],
  stake: ["Ringgit at stake", "What waiting one more week would cost the requester: late-handover exposure for a project, margin at risk for an outside order. Not a saving."],
  float: ["Float", "Days a project can slip before its handover date is at risk."],
  buildAhead: ["Build-ahead", "Making stock in a quiet week to cover a short one. AAC keeps, so this is often possible."],
  calloff: ["Call-off", "A slot reserved for a confirmed order that is released in parts over several weeks."],
  walk: ["Walk chance", "How likely an outside customer is to buy elsewhere if asked to wait, from its record or assumed."],
  closeCall: ["Close call", "Two requests worth almost the same: the one confirmed first goes first."],
} as const;

export type Term = keyof typeof TERMS;

// "Terms used here" was removed (L30, audit S3): kept as a no-op so call sites compile.
export function Glossary(props: { terms: readonly Term[] }) {
  void props;
  return null;
}
