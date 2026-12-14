import { describe, expect, it } from "vitest";
import { KIND_NOTE, MESSAGE_KINDS, readKind } from "./kind";

describe("what a message is about (rules fallback)", () => {
  it.each([
    ["cancel the Pelvoro order pls", "cancel"],
    ["batal order Velquin", "cancel"],
    ["boss can u push my Velquin delivery to next week? site not ready", "change"],
    ["tolong tangguh hantar minggu depan", "change"],
    ["where is my delivery?? waiting since morning", "chase"],
    ["lori belum sampai lagi", "chase"],
    ["half the blocks came broken", "complaint"],
    ["how much capacity do you have in week 45?", "enquiry"],
    ["berapa harga AAC 100mm", "enquiry"],
  ] as const)("%s -> %s", (text, kind) => expect(readKind(text, 0)).toBe(kind));

  it("reads an order as an order, and chatter as other", () => {
    expect(readKind("Velquin need 50 m3 AAC Friday PO 4417", 1)).toBe("order");
    expect(readKind("ok thanks boss", 0)).toBe("other");
  });

  it("has a plain note for every kind, with no figure in it", () => {
    for (const k of MESSAGE_KINDS) expect(KIND_NOTE[k]).not.toMatch(/\d/);
  });
});
