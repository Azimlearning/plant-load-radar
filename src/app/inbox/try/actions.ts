"use server";

// Add a read order line to the board (L14, ADR D-31). A server action is reachable by a direct POST, so it trusts nothing:
// it re-reads the message text (with the model reader when the page used it, else the rules reader) and checks the line itself (`checkCaptured`). No volume, week or party
// is ever read from the form, only the text, which line, and the person's name.

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { loadCaptureInputs as loadKnown } from "@/data/inbox";
import { AUDIO_TYPES, MAX_AUDIO_BYTES, transcribeAudio } from "@/llm/transcribe";
import { getProvider } from "@/llm";
import { llmConfig } from "@/llm/config";
import { modelOrRules, photoTranscript, readMessageWithModel, readPhotoWithModel } from "@/llm/intake";
import { extractWithRules, partyNames } from "@/capture/rules";
import type { Extractor } from "@/capture/pipeline";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, PHOTO_COOKIE } from "@/data/photos";
import { VOICE_COOKIE } from "@/data/voice";
import { redirect } from "next/navigation";
import { checkCaptured } from "@/data/captured";
import { loadCaptureInputs } from "@/data/inbox";
import { demoReceivedAt, TRY_MAX_CHARS } from "@/data/try";
import { loadScenario } from "@/ledger/scenario-session";
import { capturedStore } from "@/ledger/visitor";

const PAGES = ["/", "/requests", "/board", "/decisions", "/huddle", "/inbox/try"] as const;

export async function addToBoard(formData: FormData): Promise<void> {
  const raw = formData.get("text");
  const text = typeof raw === "string" ? raw.slice(0, TRY_MAX_CHARS) : "";
  const channel = formData.get("channel") === "excel" ? "excel" : "whatsapp";
  const scenario = await loadScenario();
  const { known } = loadCaptureInputs();
  const message = { id: "captured", channel, receivedAt: demoReceivedAt(scenario), sender: "Added from Read a new message", text } as const;
  // Read it the way the page did: the model reader when it is on (the page used it for typed text), else the rules reader.
  // Still nothing is taken from the form but the text, the line, the names: every figure is read again here.
  const provider = formData.get("reader") === "model" ? getProvider(llmConfig()) : null;
  let extract: Extractor | undefined;
  if (provider) {
    const r = await readMessageWithModel(provider, message, partyNames(known));
    if (r.ok) {
      const lines = modelOrRules(r.lines, extractWithRules(message, known)).lines;
      extract = () => lines;
    }
  }
  const out = checkCaptured(scenario, known, message, formData.get("line"), formData.get("name"), new Date().toISOString(), extract, formData.get("newCustomer"));
  const back = `/inbox/try?text=${encodeURIComponent(text)}&channel=${channel}${provider ? "&reader=model" : ""}`;
  if (!out.ok) redirect(`${back}&addError=${out.error}`);
  const stored = await capturedStore.append(out.request);
  if (!stored) redirect(`${back}&addError=full`);
  for (const p of PAGES) revalidatePath(p);
  redirect(`/requests?added=${encodeURIComponent(out.request.id)}`);
}

const VOICE_COOKIE_MAX = 1800;
const VOICE_COOKIE_SECONDS = 600;

/**
 * Transcribe a visitor's own voice note (ADR D-43). The recording is sent to the transcription service and then dropped:
 * it is never written to disk. Only the transcript is kept, in a short-lived cookie in this browser, so the page can read it.
 */
export async function readVoiceUpload(formData: FormData): Promise<void> {
  const file = formData.get("audio");
  const okType = file instanceof File && ((AUDIO_TYPES as readonly string[]).includes(file.type) || /\.(m4a|mp3|ogg|opus|wav|aac|webm)$/i.test(file.name));
  if (!(file instanceof File) || !okType || file.size === 0 || file.size > MAX_AUDIO_BYTES) redirect("/inbox/try?voice=upload&voiceError=file");
  const { known } = loadKnown();
  const t = await transcribeAudio({ bytes: new Uint8Array(await file.arrayBuffer()), mediaType: file.type || "audio/mp4", filename: file.name || "voice.m4a" }, known.map((k) => k.name));
  const jar = await cookies();
  if (!t.ok) {
    jar.delete(VOICE_COOKIE);
    redirect("/inbox/try?voice=upload");
  }
  jar.set(VOICE_COOKIE, t.value.slice(0, VOICE_COOKIE_MAX), { httpOnly: true, sameSite: "lax", maxAge: VOICE_COOKIE_SECONDS, path: "/inbox/try" });
  redirect("/inbox/try?voice=upload");
}

const PHOTO_COOKIE_MAX = 3500;

/**
 * Read a visitor's own photo of a paper order (ADR D-48). The picture goes to the model once and is dropped: it is never
 * written to disk. Only the model's structured reading is kept, briefly, in this browser, so the page can show it.
 */
export async function readPhotoUpload(formData: FormData): Promise<void> {
  const file = formData.get("photo");
  const okType = file instanceof File && ((IMAGE_TYPES as readonly string[]).includes(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name));
  if (!(file instanceof File) || !okType || file.size === 0 || file.size > MAX_IMAGE_BYTES) redirect("/inbox/try?photo=upload&photoError=file");
  const provider = getProvider(llmConfig());
  if (!provider) redirect("/inbox/try?photo=upload&photoError=model");
  const scenario = await loadScenario();
  const { known } = loadKnown();
  const mediaType = (IMAGE_TYPES as readonly string[]).includes(file.type) ? (file.type as (typeof IMAGE_TYPES)[number]) : /\.png$/i.test(file.name) ? "image/png" : /\.webp$/i.test(file.name) ? "image/webp" : "image/jpeg";
  const r = await readPhotoWithModel(provider, { mediaType, base64: Buffer.from(await file.arrayBuffer()).toString("base64") }, demoReceivedAt(scenario), photoTranscript, partyNames(known));
  const jar = await cookies();
  if (!r.ok) {
    jar.delete(PHOTO_COOKIE);
    redirect("/inbox/try?photo=upload&photoError=read");
  }
  const kept = JSON.stringify(r.out);
  if (kept.length > PHOTO_COOKIE_MAX) redirect("/inbox/try?photo=upload&photoError=big");
  jar.set(PHOTO_COOKIE, kept, { httpOnly: true, sameSite: "lax", maxAge: VOICE_COOKIE_SECONDS, path: "/inbox/try" });
  redirect("/inbox/try?photo=upload");
}
