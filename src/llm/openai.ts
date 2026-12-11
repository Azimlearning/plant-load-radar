// Server-side only. The OpenAI provider (ADR D-42): Chat Completions with a strict JSON schema built from the same zod
// schema the other provider uses, and the answer validated again with zod before anything uses it. Plain fetch, no SDK:
// one endpoint, so a dependency buys nothing (CLAUDE.md rule 8). It reads OPENAI_API_KEY from the server environment
// only. It has NOT been run against the live API in this environment; tests use a stubbed fetch.

import { z, type ZodType } from "zod";
import type { LlmProvider, LlmResult, StructuredRequest } from "./provider";

const URL = "https://api.openai.com/v1/chat/completions";

type Fetch = typeof fetch;
type Json = Record<string, unknown>;

/** OpenAI's strict mode wants every object closed and every property listed as required (nullable stays allowed). */
export function strictSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(strictSchema);
  if (!node || typeof node !== "object") return node;
  const out: Json = {};
  for (const [k, v] of Object.entries(node as Json)) if (k !== "$schema") out[k] = strictSchema(v);
  if (out.type === "object" && out.properties && typeof out.properties === "object") {
    out.additionalProperties = false;
    out.required = Object.keys(out.properties as Json);
  }
  return out;
}

export function jsonSchemaFor(schema: ZodType): unknown {
  return strictSchema(z.toJSONSchema(schema));
}

export class OpenAIProvider implements LlmProvider {
  readonly name: string;
  private calls = 0;

  constructor(
    private readonly model: string,
    private readonly maxCalls: number,
    private readonly key: string = process.env.OPENAI_API_KEY ?? "",
    private readonly fetchFn: Fetch = fetch,
  ) {
    this.name = `Model reader (${model})`;
  }

  async structured<T>(req: StructuredRequest<T>): Promise<LlmResult<T>> {
    if (this.calls >= this.maxCalls) return { ok: false, reason: "budget", message: `The cap of ${this.maxCalls} model calls for this server run has been reached.` };
    if (!this.key.trim()) return { ok: false, reason: "not-configured", message: "No model key on the server." };
    this.calls += 1;
    const content: Json[] = [{ type: "text", text: req.text }];
    if (req.image) content.unshift({ type: "image_url", image_url: { url: `data:${req.image.mediaType};base64,${req.image.base64}` } });
    let res: Response;
    try {
      res = await this.fetchFn(URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${this.key}` },
        body: JSON.stringify({
          model: this.model,
          max_completion_tokens: req.maxTokens,
          messages: [
            { role: "system", content: req.system },
            { role: "user", content },
          ],
          response_format: { type: "json_schema", json_schema: { name: req.purpose, strict: true, schema: jsonSchemaFor(req.schema) } },
        }),
      });
    } catch {
      return { ok: false, reason: "error", message: "The model service could not be reached." };
    }
    if (res.status === 401) return { ok: false, reason: "not-configured", message: "The server's model key was rejected." };
    if (res.status === 429) return { ok: false, reason: "error", message: "The model service is rate limiting; try again shortly." };
    if (!res.ok) return { ok: false, reason: "error", message: `The model service returned an error (${res.status}).` };
    try {
      const body = (await res.json()) as {
        choices?: { finish_reason?: string; message?: { content?: string | null; refusal?: string | null } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const choice = body.choices?.[0];
      if (choice?.message?.refusal) return { ok: false, reason: "refused", message: "The model declined to answer." };
      if (choice?.finish_reason === "length") return { ok: false, reason: "invalid", message: "The answer was cut off." };
      const parsed = req.schema.safeParse(JSON.parse(choice?.message?.content ?? ""));
      if (!parsed.success) return { ok: false, reason: "invalid", message: "The answer did not match the expected shape." };
      return { ok: true, value: parsed.data, usage: { inputTokens: body.usage?.prompt_tokens ?? 0, outputTokens: body.usage?.completion_tokens ?? 0 } };
    } catch {
      return { ok: false, reason: "invalid", message: "The answer did not match the expected shape." };
    }
  }
}
