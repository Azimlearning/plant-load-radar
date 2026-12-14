import { beforeEach, describe, expect, it } from "vitest";
import { linesFromModel, soundsLike, VOICE_CAP, type IntakeOutput } from "./intake";
import { llmConfig } from "./config";
import { resetTranscribeCalls, transcribeAudio } from "./transcribe";

const live = llmConfig({ PLR_LLM_MODE: "live", OPENAI_API_KEY: "test-key-not-real", PLR_LLM_MAX_CALLS: "2" });
const audio = { bytes: new Uint8Array([1, 2, 3]), mediaType: "audio/mp4", filename: "vn.m4a" };
const ok = (body: unknown) => (async () => new Response(JSON.stringify(body), { status: 200 })) as unknown as typeof fetch;

describe("voice-note transcription (ADR D-43)", () => {
  beforeEach(() => resetTranscribeCalls());

  it("is off unless the live OpenAI model is on", async () => {
    const r = await transcribeAudio(audio, [], { config: llmConfig({}), key: "x", fetchFn: ok({ text: "hi" }) });
    expect(r).toMatchObject({ ok: false, reason: "not-configured" });
  });

  it("returns the transcript, and sends the names as a spelling hint with the file", async () => {
    let sent: FormData | null = null;
    const fetchFn = (async (_u: string, init: RequestInit) => {
      sent = init.body as FormData;
      return new Response(JSON.stringify({ text: " Velquin nak 500 kubik " }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await transcribeAudio(audio, ["Velquin Residences"], { config: live, key: "x", fetchFn });
    expect(r).toMatchObject({ ok: true, value: "Velquin nak 500 kubik" });
    expect(String(sent!.get("prompt"))).toContain("Velquin Residences");
    expect(sent!.get("model")).toBe("gpt-4o-mini-transcribe");
  });

  it("refuses an empty or oversized recording, and stops at the call cap", async () => {
    expect(await transcribeAudio({ ...audio, bytes: new Uint8Array() }, [], { config: live, key: "x", fetchFn: ok({ text: "a" }) })).toMatchObject({ ok: false, reason: "invalid" });
    await transcribeAudio(audio, [], { config: live, key: "x", fetchFn: ok({ text: "a" }) });
    await transcribeAudio(audio, [], { config: live, key: "x", fetchFn: ok({ text: "a" }) });
    expect(await transcribeAudio(audio, [], { config: live, key: "x", fetchFn: ok({ text: "a" }) })).toMatchObject({ ok: false, reason: "budget" });
  });

  it("a transcript can never make a field Confirmed", () => {
    const out: IntakeOutput = {
      kind: "order",
      lines: [
        {
          customer: { value: "Velquin", evidence: "Velquin", status: "stated", reason: "" },
          product: { value: "AAC block 100 mm", evidence: "AAC 100mm", status: "stated", reason: "" },
          volumeM3: { value: 500, evidence: "500 kubik", status: "stated", reason: "" },
          neededBy: { value: null, evidence: null, status: "missing", reason: "" },
          reference: { value: null, evidence: null, status: "missing", reason: "" },
        },
      ],
    };
    const [line] = linesFromModel(out, "Velquin nak 500 kubik AAC 100mm", "inferred", { capReason: VOICE_CAP });
    expect([line!.customer.confidence, line!.product.confidence, line!.volumeM3.confidence]).toEqual(["inferred", "inferred", "inferred"]);
    expect(line!.volumeM3.reason).toBe(VOICE_CAP);
  });
});

describe("names heard in a voice note", () => {
  const names = ["Velquin Residences", "Torvelle Heights", "Pelvoro Builders", "Elvarra Park", "Bravento Builders"];
  it("maps a misheard name to the clearly closest known one, and nothing to a stranger", () => {
    expect(soundsLike("Tolvelli Heights", names)).toBe("Torvelle Heights");
    expect(soundsLike("Elvara Park", names)).toBe("Elvarra Park");
    expect(soundsLike("Acme Steel Works", names)).toBeNull();
  });

  it("shows what was heard, and the field stays Inferred", () => {
    const out: IntakeOutput = { kind: "order", lines: [{ customer: { value: "Tolvelli Heights", evidence: "Tolvelli Heights", status: "stated", reason: "" }, product: { value: null, evidence: null, status: "missing", reason: "" }, volumeM3: { value: null, evidence: null, status: "missing", reason: "" }, neededBy: { value: null, evidence: null, status: "missing", reason: "" }, reference: { value: null, evidence: null, status: "missing", reason: "" } }] };
    const [line] = linesFromModel(out, "Tolvelli Heights, 800 kubik", "inferred", { names, capReason: VOICE_CAP, soundsLike: true });
    expect(line!.customer).toMatchObject({ value: "Torvelle Heights", confidence: "inferred" });
    expect(line!.customer.reason).toMatch(/heard as "Tolvelli Heights"/);
  });
});
