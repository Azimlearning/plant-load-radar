// Serves one of the invented voice-note clips (ADR D-43), only known ids, only through the manifest-enforcing loader.

import { loadVoiceClip } from "@/data/voice";

const NOT_FOUND = 404;
const CACHE_SECONDS = 3600;

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const clip = /^vn-\d{2}$/.test(id) ? loadVoiceClip(id) : null;
  if (!clip) return new Response("Not found", { status: NOT_FOUND });
  return new Response(new Uint8Array(clip.bytes), { headers: { "content-type": clip.mediaType, "cache-control": `public, max-age=${CACHE_SECONDS}` } });
}
