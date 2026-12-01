// Server-side only. Remembers good model answers for the life of this server process, so reloading /decisions or
// /inbox/try does not pay for the same text twice (CLAUDE.md rule 8). Keyed exactly like recordings (same request, same
// answer). A remembered answer is re-checked against the request's schema, reports zero tokens (nothing was spent), and
// does not count against the call cap. Failures are never remembered. Two identical requests in flight share one call.

import type { LlmProvider, LlmResult, StructuredRequest, Usage } from "./provider";
import { requestKey } from "./recording";

export const DEFAULT_CACHE_ENTRIES = 200;
const NOTHING_SPENT: Usage = { inputTokens: 0, outputTokens: 0 };

export class CachingProvider implements LlmProvider {
  readonly name: string;
  private readonly answers = new Map<string, Promise<LlmResult<unknown>>>();

  constructor(
    private readonly inner: LlmProvider,
    private readonly maxEntries: number = DEFAULT_CACHE_ENTRIES,
  ) {
    this.name = inner.name;
  }

  /** How many answers are remembered (for tests and the screen). */
  get size(): number {
    return this.answers.size;
  }

  async structured<T>(req: StructuredRequest<T>): Promise<LlmResult<T>> {
    const key = requestKey(req);
    const remembered = this.answers.get(key);
    if (remembered) {
      const out = await remembered;
      if (out.ok) {
        const parsed = req.schema.safeParse(out.value);
        if (parsed.success) return { ok: true, value: parsed.data, usage: NOTHING_SPENT };
      }
      // A failed or no-longer-valid answer falls through to a fresh call below.
    }
    const call = this.inner.structured(req) as Promise<LlmResult<unknown>>;
    if (this.answers.size >= this.maxEntries && !this.answers.has(key)) {
      const oldest = this.answers.keys().next();
      if (!oldest.done) this.answers.delete(oldest.value);
    }
    this.answers.set(key, call);
    const out = await call;
    if (!out.ok && this.answers.get(key) === call) this.answers.delete(key);
    return out as LlmResult<T>;
  }
}
