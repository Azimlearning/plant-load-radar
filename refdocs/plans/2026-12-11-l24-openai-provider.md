# L24 — OpenAI as the model provider

**Why:** user, 2026-12-11: "can we use openai instead of claude. i only have api for openai" (ADR D-42).

**Scope:** an `OpenAIProvider` behind the existing `LlmProvider` interface; `PLR_LLM_PROVIDER` (default `openai`);
the key read is the chosen provider's; price table, eval script, smoke secret scan, `.env.example`, env guide.

**Out of scope:** running the live evaluation (needs the user's key in `.env`); changing prompts.

**Exit criteria:** unit tests cover request shape, photo input, strict schema and every failure path; all checks pass;
`npm run eval:model` runs with only `OPENAI_API_KEY` and `PLR_LLM_MODE=live` set.
