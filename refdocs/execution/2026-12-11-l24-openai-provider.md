# L24 execution

| Step | Files |
|---|---|
| Provider | `src/llm/openai.ts` (fetch, strict JSON schema from zod, zod re-validation, failure mapping) |
| Choice | `src/llm/config.ts` (`provider`, per-provider default model and key), `src/llm/index.ts` |
| Tests | `src/llm/openai.test.ts`; config cases in `src/llm/llm.test.ts` |
| Cost and safety | `gpt-4o-mini` price in `src/llm/eval.ts`; `OPENAI_API_KEY` and `sk-proj-` in the smoke secret scan; eval script messages |
| Docs | `.env.example`, `refdocs/guides/env_setup.md`, CLAUDE.md stack row, ADR D-42 |

## Deviations
- None. The live run waits for the user's key.
