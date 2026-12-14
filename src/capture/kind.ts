// What a message is ABOUT (ADR D-48). A fixed list, never free text: nothing here can carry a number, a customer or an
// instruction, so the label is safe to show. It only explains the message to a person; it never adds, moves or removes
// an order line, and it never decides anything.

export const MESSAGE_KINDS = ["order", "change", "cancel", "enquiry", "chase", "complaint", "other"] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

/** One plain sentence per kind, shown on the Try page. */
export const KIND_NOTE: Record<MessageKind, string> = {
  order: "a new order",
  change: "a change to an existing order (a different date, volume or site)",
  cancel: "a cancellation",
  enquiry: "an enquiry (price, capacity or availability), not an order",
  chase: "a delivery chase (where is my order?)",
  complaint: "a complaint (damage, quality or a late delivery)",
  other: "something that is not about an order",
};

/** The kinds that are not a new order: a person replies, and any order line read from them is checked first. */
export const NOT_A_NEW_ORDER: readonly MessageKind[] = ["change", "cancel", "enquiry", "chase", "complaint"];

// The rules reader's fallback, English and Bahasa Malaysia. Deliberately plain: the model reader does this properly.
const RULES: readonly (readonly [MessageKind, RegExp])[] = [
  ["cancel", /\b(cancel|batal|tak jadi|x jadi)\b/i],
  ["complaint", /\b(damaged?|broken|crack(?:ed)?|rosak|pecah|complain|poor quality|short delivery|kurang)\b/i],
  ["chase", /\b(where is|where's|dah sampai|mana (?:lori|delivery|barang)|still waiting|waiting since|belum sampai|status of)\b/i],
  ["change", /\b(push|postpone|reschedule|bring forward|change (?:my|the|to)|tukar|tangguh|ubah|anjak)\b/i],
  ["enquiry", /\b(how much|price|harga|quote|capacity|available|availability|when can|boleh ke|ada stok|berapa)\b|\?/i],
];

/** The rules reader's guess at what a message is about; "order" when nothing else fits and an order was read. */
export function readKind(text: string, orderLines: number): MessageKind {
  for (const [kind, re] of RULES) if (re.test(text)) return kind;
  return orderLines > 0 ? "order" : "other";
}
