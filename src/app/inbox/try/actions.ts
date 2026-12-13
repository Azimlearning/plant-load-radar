"use server";

// Add a read order line to the board (L14, ADR D-31). A server action is reachable by a direct POST, so it trusts nothing:
// it re-reads the message text with the rules reader and checks the line itself (`checkCaptured`). No volume, week or party
// is ever read from the form, only the text, which line, and the person's name.

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { loadCaptureInputs as loadKnown } from "@/data/inbox";
import { AUDIO_TYPES, MAX_AUDIO_BYTES, transcribeAudio } from "@/llm/transcribe";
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
  const out = checkCaptured(scenario, known, message, formData.get("line"), formData.get("name"), new Date().toISOString());
  const back = `/inbox/try?text=${encodeURIComponent(text)}&channel=${channel}`;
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
