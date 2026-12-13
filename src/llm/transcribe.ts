// Server-side only. Voice-note transcription (ADR D-43): OpenAI's audio transcription endpoint by plain fetch, same key
// and the same per-run call cap as the reader. The transcript is words only; the reader then reads it with every field
// capped at Inferred. A vocabulary hint (the plant's known party names and units) helps the spelling; it carries no figure.

import { llmConfig, type LlmConfig } from "./config";
import type { LlmResult } from "./provider";

const URL = "https://api.openai.com/v1/audio/transcriptions";
export const TRANSCRIBE_MODEL = "gpt-4o-mini-transcribe";
/** A WhatsApp voice note of a minute or two is well under this. */
export const MAX_AUDIO_BYTES = 3 * 1024 * 1024;
export const AUDIO_TYPES = ["audio/mp4", "audio/m4a", "audio/x-m4a", "audio/mpeg", "audio/ogg", "audio/webm", "audio/wav", "audio/x-wav", "audio/aac"] as const;

export interface AudioInput {
  bytes: Uint8Array;
  mediaType: string;
  filename: string;
}

type Fetch = typeof fetch;
let calls = 0;

/** For tests: forget the calls this process has made. */
export function resetTranscribeCalls(): void {
  calls = 0;
}

export function transcribeAvailable(c: LlmConfig = llmConfig()): boolean {
  return c.mode === "live" || c.mode === "record" ? c.provider === "openai" && c.hasKey : false;
}

export async function transcribeAudio(
  audio: AudioInput,
  vocabulary: readonly string[],
  opts: { config?: LlmConfig; key?: string; fetchFn?: Fetch } = {},
): Promise<LlmResult<string>> {
  const config = opts.config ?? llmConfig();
  const key = opts.key ?? process.env.OPENAI_API_KEY ?? "";
  if (!transcribeAvailable(config) || !key.trim()) return { ok: false, reason: "not-configured", message: "Voice notes need the live OpenAI model, which is not switched on here." };
  if (audio.bytes.byteLength === 0 || audio.bytes.byteLength > MAX_AUDIO_BYTES) return { ok: false, reason: "invalid", message: "The recording is empty or larger than 3 MB." };
  if (calls >= config.maxCalls) return { ok: false, reason: "budget", message: `The cap of ${config.maxCalls} model calls for this server run has been reached.` };
  calls += 1;
  const form = new FormData();
  form.append("file", new Blob([audio.bytes as BlobPart], { type: audio.mediaType }), audio.filename);
  form.append("model", TRANSCRIBE_MODEL);
  form.append("response_format", "json");
  form.append("prompt", `A voice note ordering AAC blocks or panels from a plant in Malaysia, in Malay and English. Names that may come up: ${vocabulary.join(", ")}. Units: kubik, meter padu, m3, mm. Write numbers as digits.`);
  let res: Response;
  try {
    res = await (opts.fetchFn ?? fetch)(URL, { method: "POST", headers: { authorization: `Bearer ${key}` }, body: form });
  } catch {
    return { ok: false, reason: "error", message: "The transcription service could not be reached." };
  }
  if (res.status === 401) return { ok: false, reason: "not-configured", message: "The server's model key was rejected." };
  if (!res.ok) return { ok: false, reason: "error", message: `The transcription service returned an error (${res.status}).` };
  try {
    const body = (await res.json()) as { text?: unknown; usage?: { input_tokens?: number; output_tokens?: number } };
    if (typeof body.text !== "string" || body.text.trim() === "") return { ok: false, reason: "invalid", message: "No words were heard in the recording." };
    return { ok: true, value: body.text.trim(), usage: { inputTokens: body.usage?.input_tokens ?? 0, outputTokens: body.usage?.output_tokens ?? 0 } };
  } catch {
    return { ok: false, reason: "invalid", message: "The transcription answer could not be read." };
  }
}
