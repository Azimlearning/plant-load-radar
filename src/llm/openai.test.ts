import { describe, expect, it } from "vitest";
import { z } from "zod";
import { IntakeOutputSchema } from "./intake";
import { OpenAIProvider, jsonSchemaFor } from "./openai";
import type { StructuredRequest } from "./provider";

const Out = z.object({ text: z.string(), n: z.number().nullable() });
const req: StructuredRequest<z.infer<typeof Out>> = { purpose: "writer", system: "sys", text: "hello", schema: Out, maxTokens: 50 };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const ok = (content: string, finish = "stop") => reply({ choices: [{ finish_reason: finish, message: { content } }], usage: { prompt_tokens: 7, completion_tokens: 3 } });

describe("the OpenAI provider, with a stubbed fetch (ADR D-42)", () => {
  it("turns every zod schema into a strict JSON schema: closed objects, every property required", () => {
    const s = JSON.stringify(jsonSchemaFor(IntakeOutputSchema));
    expect(s).not.toContain("$schema");
    expect(s).not.toContain('"additionalProperties":true');
    expect(jsonSchemaFor(Out)).toMatchObject({ type: "object", additionalProperties: false, required: ["text", "n"] });
  });
  it("sends the system prompt, the data, the schema and the cap; returns the parsed value and usage", async () => {
    let sent: { url: string; init: RequestInit } | null = null;
    const p = new OpenAIProvider("gpt-4o-mini", 5, "k", async (url, init) => ((sent = { url: String(url), init: init! }), ok('{"text":"x","n":null}')));
    expect(await p.structured(req)).toEqual({ ok: true, value: { text: "x", n: null }, usage: { inputTokens: 7, outputTokens: 3 } });
    const body = JSON.parse(String(sent!.init.body));
    expect(sent!.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(body).toMatchObject({ model: "gpt-4o-mini", max_completion_tokens: 50, response_format: { type: "json_schema", json_schema: { strict: true } } });
    expect(body.messages[0]).toEqual({ role: "system", content: "sys" });
  });
  it("puts a photo in the message as a data URL", async () => {
    let body: { messages: { content: unknown }[] } | null = null;
    const p = new OpenAIProvider("m", 5, "k", async (_u, init) => ((body = JSON.parse(String(init!.body))), ok('{"text":"x","n":1}')));
    await p.structured({ ...req, image: { mediaType: "image/png", base64: "QUJD" } });
    expect(JSON.stringify(body!.messages[1]!.content)).toContain("data:image/png;base64,QUJD");
  });
  it("fails safe: no key, cap reached, refusal, cut off, wrong shape, rejected key, rate limit, network", async () => {
    const f = (r: Response | Error) => async () => { if (r instanceof Error) throw r; return r; };
    expect(await new OpenAIProvider("m", 5, "", f(ok("{}"))).structured(req)).toMatchObject({ ok: false, reason: "not-configured" });
    expect(await new OpenAIProvider("m", 0, "k", f(ok("{}"))).structured(req)).toMatchObject({ ok: false, reason: "budget" });
    expect(await new OpenAIProvider("m", 5, "k", f(reply({ choices: [{ message: { content: null, refusal: "no" } }] }))).structured(req)).toMatchObject({ ok: false, reason: "refused" });
    expect(await new OpenAIProvider("m", 5, "k", f(ok('{"text":"x"', "length"))).structured(req)).toMatchObject({ ok: false, reason: "invalid" });
    expect(await new OpenAIProvider("m", 5, "k", f(ok('{"text":3,"n":null}'))).structured(req)).toMatchObject({ ok: false, reason: "invalid" });
    expect(await new OpenAIProvider("m", 5, "k", f(reply({}, 401))).structured(req)).toMatchObject({ ok: false, reason: "not-configured" });
    expect(await new OpenAIProvider("m", 5, "k", f(reply({}, 429))).structured(req)).toMatchObject({ ok: false, reason: "error" });
    expect(await new OpenAIProvider("m", 5, "k", f(new Error("down"))).structured(req)).toMatchObject({ ok: false, reason: "error" });
  });
  it("never puts the key in a message it returns", async () => {
    const r = await new OpenAIProvider("m", 5, "not-a-real-key-value", async () => reply({}, 500)).structured(req);
    expect(JSON.stringify(r)).not.toContain("not-a-real-key");
  });
});
