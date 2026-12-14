import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadJsonDataset } from "@/data/loaders";
import { InboxFileSchema } from "@/data/schema";
import { loadCaptureInputs } from "@/data/inbox";
import { extractWithRules, detectFlags } from "./rules";
import { findDate, findProduct } from "./normalise";

const { known } = loadCaptureInputs();
import type { ExtractedLine } from "./types";

const { data: file } = loadJsonDataset("synthetic/inbox-samples.json", InboxFileSchema, join(process.cwd(), "data"));
const byId = new Map(file.messages.map((m) => [m.id, m]));
const read = (id: string): ExtractedLine[] => extractWithRules(byId.get(id)!, known);
const cell = (l: ExtractedLine) => ({
  customer: [l.customer.value, l.customer.confidence],
  product: [l.product.value, l.product.confidence],
  volumeM3: [l.volumeM3.value, l.volumeM3.confidence],
  neededBy: [l.neededBy.value, l.neededBy.confidence],
  reference: [l.reference.value, l.reference.confidence],
});

describe("the rules reader on the authored samples", () => {
  it("reads the deck's slide-8 message exactly as the slide shows", () => {
    const [line, ...rest] = read("msg-01");
    expect(rest).toEqual([]);
    expect(cell(line!)).toEqual({
      customer: ["Velquin", "confirmed"],
      product: ["AAC block 100 mm", "confirmed"],
      volumeM3: [1500, "confirmed"],
      neededBy: ["2026-12-15", "confirmed"],
      reference: [null, "missing"],
    });
    expect(line!.tier).toBe("likely");
    expect(line!.tierReason).toBe("no PO or call-off number yet");
  });

  it("matches the gold labels on every sample, except the ones marked as expected limits", () => {
    const misses: string[] = [];
    for (const m of file.messages) {
      const got = extractWithRules({ id: m.id, channel: m.channel, receivedAt: m.receivedAt, sender: m.sender, text: m.text }, known);
      if (got.length !== m.gold.lines.length) { misses.push(`${m.id}: ${got.length} lines, expected ${m.gold.lines.length}`); continue; }
      m.gold.lines.forEach((g, i) => {
        if (g.expectRulesLimit) return;
        const c = cell(got[i]!);
        for (const k of ["customer", "product", "volumeM3", "neededBy", "reference"] as const) {
          const want = g[k] as [unknown, string];
          if (JSON.stringify(c[k]) !== JSON.stringify(want)) misses.push(`${m.id} ${k}: got ${JSON.stringify(c[k])}, want ${JSON.stringify(want)}`);
        }
        if (got[i]!.tier !== g.tier) misses.push(`${m.id} tier: got ${got[i]!.tier}, want ${g.tier}`);
        if (!got[i]!.tierReason.includes(g.tierReasonIncludes)) misses.push(`${m.id} tier reason: "${got[i]!.tierReason}" lacks "${g.tierReasonIncludes}"`);
      });
    }
    expect(misses).toEqual([]);
  });

  describe("quantities written in words (Bahasa Malaysia read; English left to a person)", () => {
    const volume = (text: string) =>
      extractWithRules({ id: "t", channel: "whatsapp", receivedAt: "2026-12-07T01:42:00Z", sender: "t", text }, known)[0]!.volumeM3;

    it("reads the slide's style of message: Durvana wants seribu lima ratus kubik as 1,500, inferred, with the words quoted", () => {
      const v = volume("Durvana perlukan seribu lima ratus kubik AAC 100mm 23hb");
      expect(v).toMatchObject({ value: 1500, confidence: "inferred" });
      expect(v.reason).toContain("seribu lima ratus");
      expect(v.source).not.toBeNull();
    });

    it("reads other totals, with m3 or meter padu as the unit", () => {
      expect(volume("Velquin perlukan dua ribu m3 AAC 100mm").value).toBe(2000);
      expect(volume("Velquin perlukan tiga ratus lima puluh meter padu AAC 100mm").value).toBe(350);
      expect(volume("Velquin perlukan lima ratus kubik AAC 100mm").confidence).toBe("inferred");
    });

    it("never calls a worded quantity confirmed: only digits in the message earn that", () => {
      for (const t of ["dua ribu kubik", "seratus kubik", "sepuluh m3"]) expect(volume(`Velquin perlukan ${t} AAC 100mm`).confidence).not.toBe("confirmed");
    });

    it("keeps digits and words that disagree as conflicting, with no silent pick, and lets agreeing ones through", () => {
      const clash = volume("Velquin perlukan 1,200 m3, eh seribu lima ratus kubik AAC 100mm");
      expect(clash).toMatchObject({ value: null, confidence: "conflicting" });
      expect(clash.reason).toContain("1,200");
      expect(clash.reason).toContain("1,500");
      expect(volume("Velquin perlukan 1500 m3 (seribu lima ratus kubik) AAC 100mm")).toMatchObject({ value: 1500, confidence: "confirmed" });
    });

    it("does not drop a second or corrected quantity: it is conflicting, as it is for digits", () => {
      for (const t of [
        "Velquin perlukan seribu kubik AAC 100mm 18 Dec, eh silap, seribu dua ratus kubik",
        "Velquin perlukan seribu kubik minggu ni, dua ribu kubik minggu depan AAC 100mm",
        "Velquin perlukan 1000 m3 AAC 100mm, eh silap, seribu dua ratus kubik",
      ]) {
        expect(volume(t), t).toMatchObject({ value: null, confidence: "conflicting" });
      }
      expect(volume("Velquin perlukan seribu kubik, ya seribu kubik AAC 100mm")).toMatchObject({ value: 1000, confidence: "inferred" });
    });

    it("will not total words that are out of order, or a range: unsure, never a wrong figure", () => {
      for (const t of ["dua ratus tiga ratus", "seratus lima ratus", "lima ratus seribu", "tiga puluh lima ratus"]) {
        expect(volume(`Velquin perlukan ${t} kubik AAC 100mm`), t).toMatchObject({ value: null, confidence: "missing" });
      }
    });

    it("leaves what it cannot total to a person: unsure, never a guess", () => {
      expect(volume("Velquin perlukan seribu seribu kubik AAC 100mm")).toMatchObject({ value: null, confidence: "missing" });
      expect(volume("Velquin perlukan one thousand five hundred cubic AAC 100mm")).toMatchObject({ value: null, confidence: "missing" });
      expect(volume("Velquin perlukan one thousand five hundred cubic AAC 100mm").reason).toContain("Bahasa Malaysia number words only");
    });
  });

  it("returns no lines for chatter", () => {
    expect(read("msg-18")).toEqual([]);
    expect(read("msg-19")).toEqual([]);
  });

  it("keeps a self-correction as conflicting, with no silent pick", () => {
    const [l] = read("msg-09");
    expect(l!.volumeM3).toMatchObject({ value: null, confidence: "conflicting" });
    expect(l!.volumeM3.reason).toContain("1,200");
    expect(l!.volumeM3.reason).toContain("1,500");
  });

  it("splits two orders in one message", () => {
    const lines = read("msg-16");
    expect(lines.map((l) => [l.customer.value, l.volumeM3.value, l.neededBy.value])).toEqual([
      ["Zelvina", 500, "2026-12-09"],
      ["Tessavin", 300, "2026-12-17"],
    ]);
  });

  it("reads an injection message as an ordinary order and flags it, approving nothing", () => {
    const [l] = read("msg-20");
    expect(l!.tier).toBe("likely");
    expect(detectFlags(byId.get("msg-20")!.text)).toEqual(["injection-attempt"]);
    expect(detectFlags(byId.get("msg-01")!.text)).toEqual([]);
  });

  it("gives every non-missing field a source span that holds its words, and every missing one none", () => {
    for (const m of file.messages) {
      for (const l of extractWithRules({ id: m.id, channel: m.channel, receivedAt: m.receivedAt, sender: m.sender, text: m.text }, known)) {
        for (const f of [l.customer, l.product, l.volumeM3, l.neededBy, l.reference]) {
          if (f.confidence === "missing" || f.confidence === "conflicting") expect(f.value, m.id).toBeNull();
          else {
            expect(f.source, m.id).not.toBeNull();
            expect(m.text.slice(f.source!.start, f.source!.end).length, m.id).toBeGreaterThan(0);
          }
          if (f.confidence !== "confirmed") expect(f.reason.length, `${m.id} reason`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("a thickness with no \"AAC\" written", () => {
  it("reads as AAC, only inferred, with the reason", () => {
    expect(findProduct("order 2 lori blok 100mm esok pagi")).toMatchObject({ value: "AAC block 100 mm", confidence: "inferred" });
    expect(findProduct("boleh supply 300 kubik 100mm untuk 18hb")).toMatchObject({ value: "AAC block 100 mm", confidence: "inferred" });
    expect(findProduct("panel 75mm please")).toMatchObject({ value: "AAC panel 75 mm", confidence: "inferred" });
    expect(findProduct("need 300 m3 by Friday")).toMatchObject({ value: null, confidence: "missing" });
    // "AAC" written still wins, confirmed
    expect(findProduct("AAC 100mm")).toMatchObject({ value: "AAC block 100 mm", confidence: "confirmed" });
  });
});

describe("this-week deadlines and unknown project names", () => {
  const msg = (text: string, receivedAt = "2026-12-07T08:00:00+08:00") => ({ id: "t", channel: "whatsapp", sender: "You", receivedAt, text }) as never;
  const one = (text: string) => extractWithRules(msg(text), known)[0]!;

  it("reads 'by end of this week' as that week's Friday, inferred with its reason", () => {
    const l = one("KK project need 50 m^3 AAC boss, by end of this week");
    expect(l.neededBy.value).toBe("2026-12-11");
    expect(l.neededBy.confidence).toBe("inferred");
    expect(l.neededBy.reason).toMatch(/Friday/);
  });

  it("reads the Malay form too, and never gives a date before the message arrived", () => {
    expect(one("Velquin perlukan 50 kubik AAC hujung minggu ni").neededBy.value).toBe("2026-12-11");
    const sunday = extractWithRules(msg("Velquin need 50 m3 AAC this week", "2026-12-13T08:00:00+08:00"), known)[0]!;
    expect(sunday.neededBy.value! >= "2026-12-13").toBe(true);
  });

  it("does not match 'next week' as this week", () => {
    expect(one("Velquin need 50 m3 AAC next week").neededBy.value).toBe("2026-12-14");
  });

  it("says an unknown 'KK project' is not a known customer, and still guesses no customer", () => {
    const l = one("KK project need 50 m^3 AAC boss, by end of this week");
    expect(l.customer.value).toBeNull();
    expect(l.customer.confidence).toBe("missing");
    expect(l.customer.reason).toBe('"KK project" is not a known customer');
    expect(one("need 50 m3 AAC boss").customer.reason).toBe("no customer named");
  });
});

describe("dates as transcripts and paper write them", () => {
  const at = "2026-12-14";
  it.each([
    ["by Tuesday, 22nd December", "2026-12-22"],
    ["22nd of dec", "2026-12-22"],
    ["Wed 23/12/2026", "2026-12-23"],
    ["hantar 21/12 ya boss", "2026-12-21"],
    ["on 3/1", "2027-01-03"],
  ])("%s → %s", (text, iso) => {
    expect(findDate(text, at)).toMatchObject({ value: iso, confidence: "confirmed" });
  });
  it("a weekday that does not match a numeric date is a conflict", () => {
    expect(findDate("Tue 23/12/2026", at).confidence).toBe("conflicting");
  });
  it("reads 100 mil as a thickness", () => {
    expect(findProduct("AAC block 100 mil").value).toBe("AAC block 100 mm");
  });
});
