// Server-side only. The invented WhatsApp voice notes for the voice-intake demo (ADR D-43), read through the
// manifest-enforcing loader. The clips are synthetic speech of authored scripts; every party is fictional.

import { z } from "zod";
import { loadBinaryDataset, loadJsonDataset } from "./loaders";

export const VOICE_FILE = "synthetic/voice-notes.json";
/** The last uploaded voice note's transcript, kept in this browser only, for the page to read (ADR D-43). */
export const VOICE_COOKIE = "plr.voice";

const Field = <T extends z.ZodType>(v: T) => z.tuple([v.nullable(), z.enum(["confirmed", "inferred", "missing", "conflicting"])]);
export const VoiceNotesFileSchema = z.object({
  meta: z.object({ kind: z.literal("synthetic"), voice: z.string(), note: z.string() }),
  notes: z.array(
    z.object({
      id: z.string().regex(/^vn-\d{2}$/),
      file: z.string().min(1),
      receivedAt: z.iso.datetime(),
      sender: z.string().min(1),
      script: z.string().min(1),
      gold: z.object({ customer: Field(z.string()), product: Field(z.string()), volumeM3: Field(z.number()), neededBy: Field(z.string()), reference: Field(z.string()) }),
    }),
  ),
});
export type VoiceNote = z.output<typeof VoiceNotesFileSchema>["notes"][number];

export function loadVoiceNotes(): VoiceNote[] {
  return loadJsonDataset(VOICE_FILE, VoiceNotesFileSchema).data.notes;
}

export function loadVoiceClip(id: string): { bytes: Buffer; mediaType: "audio/mp4"; filename: string } | null {
  const note = loadVoiceNotes().find((n) => n.id === id);
  if (!note) return null;
  return { bytes: loadBinaryDataset(note.file).bytes, mediaType: "audio/mp4", filename: `${note.id}.m4a` };
}
