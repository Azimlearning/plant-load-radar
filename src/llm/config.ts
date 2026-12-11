// Server-side only. How the model layer is configured, from environment variables (names are listed in
// refdocs/guides/env_setup.md). Nothing here is ever sent to the browser.
//
//   PLR_LLM_MODE      off (default) | live | record | replay
//   PLR_LLM_PROVIDER  openai (default, ADR D-42) | anthropic
//   OPENAI_API_KEY    the key, read only by the OpenAI provider
//   ANTHROPIC_API_KEY the key, read only by the Anthropic provider
//   PLR_LLM_MODEL     the model id (default: the cheapest workable one, CLAUDE.md rule 8)
//   PLR_LLM_MAX_CALLS a per-process cap on model calls: the cost brake (default below)
//   PLR_LLM_RECORDINGS path of the record/replay file (default .llm/recordings.json, gitignored)

export type LlmMode = "off" | "live" | "record" | "replay";
export type LlmProviderName = "openai" | "anthropic";

/** Cheap models that read short messages and photos with a JSON schema (CLAUDE.md rule 8; ADR D-42 for OpenAI). */
export const DEFAULT_MODELS: Record<LlmProviderName, string> = { openai: "gpt-4o-mini", anthropic: "claude-haiku-5-5" };
export const DEFAULT_PROVIDER: LlmProviderName = "openai";
export const DEFAULT_MODEL = DEFAULT_MODELS[DEFAULT_PROVIDER];
const KEY_VAR: Record<LlmProviderName, string> = { openai: "OPENAI_API_KEY", anthropic: "ANTHROPIC_API_KEY" };
export const DEFAULT_MAX_CALLS = 60;
export const DEFAULT_RECORDINGS = ".llm/recordings.json";

export interface LlmConfig {
  mode: LlmMode;
  provider: LlmProviderName;
  model: string;
  maxCalls: number;
  recordingsPath: string;
  /** True when a key is present. The key itself is never exposed from this module. */
  hasKey: boolean;
}

const MODES: readonly LlmMode[] = ["off", "live", "record", "replay"];

export function llmConfig(env: Record<string, string | undefined> = process.env): LlmConfig {
  const raw = (env.PLR_LLM_MODE ?? "off").trim().toLowerCase();
  const mode = (MODES as readonly string[]).includes(raw) ? (raw as LlmMode) : "off";
  // An empty line copied from .env.example means "not set", not a cap of 0.
  const capRaw = env.PLR_LLM_MAX_CALLS?.trim();
  const cap = capRaw ? Number(capRaw) : Number.NaN;
  const provider: LlmProviderName = env.PLR_LLM_PROVIDER?.trim().toLowerCase() === "anthropic" ? "anthropic" : DEFAULT_PROVIDER;
  return {
    mode,
    provider,
    model: env.PLR_LLM_MODEL?.trim() || DEFAULT_MODELS[provider],
    maxCalls: Number.isInteger(cap) && cap >= 0 ? cap : DEFAULT_MAX_CALLS,
    recordingsPath: env.PLR_LLM_RECORDINGS?.trim() || DEFAULT_RECORDINGS,
    hasKey: Boolean(env[KEY_VAR[provider]]?.trim()),
  };
}

/** A one-line account of the configuration for the screen, with no secret in it. */
export function describeConfig(c: LlmConfig): string {
  if (c.mode === "off") return "Model reader: off. The rules reader is used.";
  if (c.mode === "replay") return "Model reader: replaying recorded answers.";
  if (!c.hasKey) return "Model reader: not configured (no key on the server). The rules reader is used.";
  return `Model reader: ${c.mode === "record" ? "live, recording" : "live"} (${c.model}), at most ${c.maxCalls} calls per server run.`;
}
