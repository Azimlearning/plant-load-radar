import { connection } from "next/server";
import { extractWithRules, partyNames } from "@/capture/rules";
import type { ExtractedLine, InboxMessage } from "@/capture/types";
import { loadCaptureInputs, loadMixedSamples } from "@/data/inbox";
import { loadTextDataset } from "@/data/loaders";
import { PHOTO_COOKIE, DO_IMAGE_IDS, doImageLabel, isDoImageId, loadDoImage } from "@/data/photos";
import { buildTry, demoReceivedAt, resolveMessages } from "@/data/try";
import { getProvider } from "@/llm";
import { describeConfig, llmConfig } from "@/llm/config";
import type { MessageKind } from "@/capture/kind";
import { IntakeOutputSchema, modelOrRules, photoLines, photoTranscript, readMessageWithModel, readPhotoWithModel, readVoiceWithModel } from "@/llm/intake";
import { transcribeAudio, transcribeAvailable } from "@/llm/transcribe";
import { loadVoiceClip, loadVoiceNotes, VOICE_COOKIE } from "@/data/voice";
import { cookies } from "next/headers";
import { loadNavCounts } from "@/ledger/nav-session";
import { loadScenario } from "@/ledger/scenario-session";
import { TryIt } from "./tryit";
import { readPhotoUpload, readVoiceUpload } from "./actions";

export const metadata = { title: "Try it" };

const PHOTO_ERRORS: Record<string, string> = {
  file: "That file is not a PNG, JPG or WebP picture of 3 MB or less. Nothing was read. (iPhone HEIC photos: share them as JPG.)",
  model: "Reading a photo needs the live model, which is not switched on here. Nothing was read.",
  read: "The photo could not be read by the model. Try a clearer picture.",
  big: "The photo holds more order lines than this demo keeps. Try a picture of one order.",
};

const CSV_FILE = "synthetic/kingdee-export.csv";
const CHAT_FILE = "synthetic/whatsapp-export-sample.txt";
/** How many messages one request may send to the model: a cost brake on top of the per-run call cap. */
const MAX_MODEL_MESSAGES = 10;
/** Typed or pasted text is anyone's, so it gets fewer model calls than the built-in samples. */
const MAX_TYPED_MODEL_MESSAGES = 3;

const transcribe = photoTranscript;

// Rendered per request: the answer depends on the text in the address. Nothing is stored.
export default async function TryPage({ searchParams }: PageProps<"/inbox/try">) {
  await connection();
  const q = await searchParams;
  const one = (v: string | string[] | undefined): string | undefined => (typeof v === "string" ? v : undefined);
  const params = { text: one(q.text), channel: one(q.channel), sample: one(q.sample), csv: one(q.csv), chat: one(q.chat), reader: one(q.reader), photo: one(q.photo), voice: one(q.voice), addError: one(q.addError) ?? one(q.bookError) };
  const scenario = await loadScenario();
  const { known, samples: base } = loadCaptureInputs();
  const samples = [...base, ...loadMixedSamples()];
  const csv = params.csv === "sample" ? loadTextDataset(CSV_FILE).text : "";
  const chat = params.chat === "sample" ? loadTextDataset(CHAT_FILE).text : "";

  const config = llmConfig();
  const provider = getProvider(config);
  const photos = DO_IMAGE_IDS.map((id) => ({ id, label: doImageLabel(id), src: `/do-image/${id}` }));
  const voiceReady = Boolean(provider) && transcribeAvailable(config);
  const voices = loadVoiceNotes().map((n) => ({ id: n.id, label: `${n.sender.replace(" (voice note)", "")} (invented)`, src: `/voice-note/${n.id}` }));
  const ctx: Parameters<typeof buildTry>[5] = { photos, voices, voiceReady, modelNote: describeConfig(config) };
  // Typed text goes to the model reader when there is one: judges type their own cases, and a rules reader only knows the patterns it was written for.
  if (!params.reader && provider && params.text) params.reader = "model";
  const read = new Map<string, ExtractedLine[]>();
  const kinds = new Map<string, MessageKind>();
  const failures: string[] = [];

  if (params.reader === "model" && provider) {
    const { messages } = resolveMessages(scenario, samples, params, csv, chat);
    const cap = params.chat === "sample" || params.csv === "sample" || params.sample ? MAX_MODEL_MESSAGES : MAX_TYPED_MODEL_MESSAGES;
    let overridden = 0;
    for (const m of messages.slice(0, cap)) {
      const r = await readMessageWithModel(provider, m, partyNames(known));
      if (!r.ok) {
        failures.push(r.reason);
        continue;
      }
      const chosen = modelOrRules(r.lines, extractWithRules(m, known));
      if (chosen.overridden) overridden += 1;
      read.set(m.id, chosen.lines);
      kinds.set(m.id, r.kind);
    }
    if (overridden > 0) ctx.modelNote = `${ctx.modelNote} For ${overridden} message(s) the model found no order where the rules reader found one, so the rules reader's reading is shown.`;
    ctx.readerName = provider.name;
    if (messages.length > cap) ctx.modelNote = `${ctx.modelNote} Only the first ${cap} messages were sent to the model; the rest were read by the rules reader.`;
    if (failures.length > 0) ctx.modelNote = `${ctx.modelNote} ${failures.length} message(s) could not be read by the model (${[...new Set(failures)].join("; ")}), so the rules reader read them instead.`;
  } else if (params.reader === "model") {
    ctx.modelNote = `${ctx.modelNote} The rules reader was used.`;
  }

  if (params.photo === "upload") {
    // A visitor's own photo, read by the upload action; only the model's reading was kept (ADR D-48).
    const err = one(q.photoError);
    const kept = (await cookies()).get(PHOTO_COOKIE)?.value;
    let parsed: unknown = null;
    try {
      parsed = kept ? JSON.parse(kept) : null;
    } catch {
      parsed = null;
    }
    const out = IntakeOutputSchema.safeParse(parsed);
    if (err) ctx.photoNote = PHOTO_ERRORS[err] ?? PHOTO_ERRORS.read!;
    else if (!out.success) ctx.photoNote = "No photo was received. Choose a picture and try again.";
    else {
      const receivedAt = demoReceivedAt(scenario);
      const { text, lines } = photoLines(out.data, receivedAt, partyNames(known));
      const message: InboxMessage = { id: "photo-upload", channel: "photo", receivedAt, sender: "Your photo", text };
      read.set(message.id, lines);
      kinds.set(message.id, out.data.kind);
      ctx.extraMessages = [message];
      ctx.readerName = provider?.name ?? "Model reader";
      ctx.photoNote = "Read by the model from your picture, then the picture was dropped. Every field is at most Inferred: a person checks it against the paper.";
    }
  } else if (params.photo && isDoImageId(params.photo)) {
    if (!provider) {
      ctx.photoNote = "Reading a photo needs the model reader, which is not switched on here. Nothing was read. (A rules reader cannot read pictures.)";
    } else {
      const img = loadDoImage(params.photo);
      const receivedAt = demoReceivedAt(scenario);
      const r = await readPhotoWithModel(provider, { mediaType: img.mediaType, base64: img.bytes.toString("base64") }, receivedAt, transcribe, partyNames(known));
      if (r.ok) {
        const message: InboxMessage = { id: `photo-${params.photo}`, channel: "photo", receivedAt, sender: `${doImageLabel(params.photo)} (invented)`, text: r.text };
        read.set(message.id, r.lines);
        ctx.extraMessages = [message];
        ctx.readerName = provider.name;
        ctx.photoNote = "Read by the model from the picture. Every field is at most Inferred: a person checks it against the paper.";
      } else {
        ctx.photoNote = `The photo could not be read: ${r.reason}`;
      }
    }
  }

  if (params.voice) {
    const receivedAt = demoReceivedAt(scenario);
    let heard: { text: string; sender: string } | { error: string } | null = null;
    if (!voiceReady || !provider) heard = { error: "Voice notes need the live OpenAI model, which is not switched on here. Nothing was read." };
    else if (params.voice === "upload" && q.voiceError === "file") heard = { error: "That file is not a voice recording of 3 MB or less. Nothing was read." };
    else if (params.voice === "upload") {
      const text = (await cookies()).get(VOICE_COOKIE)?.value;
      heard = text ? { text, sender: "Your voice note" } : { error: "No recording was received. Choose a file and try again." };
    } else {
      const clip = loadVoiceClip(params.voice);
      const note = loadVoiceNotes().find((n) => n.id === params.voice);
      if (clip && note) {
        const t = await transcribeAudio(clip, known.map((k) => k.name), { config });
        heard = t.ok ? { text: t.value, sender: `${note.sender.replace(" (voice note)", "")}, voice note (invented)` } : { error: `The voice note could not be transcribed: ${t.message}` };
      }
    }
    if (heard && "text" in heard && provider) {
      const message: InboxMessage = { id: `voice-${params.voice}`, channel: "voice", receivedAt, sender: heard.sender, text: heard.text };
      const r = await readVoiceWithModel(provider, message, partyNames(known));
      if (r.ok) {
        read.set(message.id, r.lines);
        kinds.set(message.id, r.kind);
        ctx.extraMessages = [...(ctx.extraMessages ?? []), message];
        ctx.readerName = provider.name;
        ctx.voiceNote = "Transcribed, then read by the model. The message below is the transcript, not the sender's own words, so every field is at most Inferred: a person listens and checks.";
      } else ctx.voiceNote = `The transcript could not be read: ${r.reason}`;
    } else if (heard && "error" in heard) ctx.voiceNote = heard.error;
  }

  ctx.kinds = kinds;
  if (read.size > 0) ctx.extract = (m: InboxMessage) => read.get(m.id) ?? extractWithRules(m, known);
  return <TryIt counts={await loadNavCounts()} uploadAction={readVoiceUpload} photoUploadAction={provider ? readPhotoUpload : undefined} model={buildTry(scenario, known, samples, params, csv, ctx, chat)} />;
}
