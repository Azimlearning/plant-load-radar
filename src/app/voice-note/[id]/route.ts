// Serves one of the invented voice-note clips (ADR D-43), only known ids, only through the manifest-enforcing loader.
// Answers byte ranges (206): Safari will not play audio from a server that does not (L28).

import { loadVoiceClip } from "@/data/voice";

const OK = 200;
const PARTIAL = 206;
const NOT_FOUND = 404;
const RANGE_NOT_SATISFIABLE = 416;
const CACHE_SECONDS = 3600;

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const clip = /^vn-\d{2}$/.test(id) ? loadVoiceClip(id) : null;
  if (!clip) return new Response("Not found", { status: NOT_FOUND });
  const bytes = new Uint8Array(clip.bytes);
  const size = bytes.length;
  const headers = { "content-type": clip.mediaType, "accept-ranges": "bytes", "cache-control": `public, max-age=${CACHE_SECONDS}` };
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!m || (m[1] === "" && m[2] === "")) return new Response(bytes, { status: OK, headers: { ...headers, "content-length": String(size) } });
  // "bytes=a-b", "bytes=a-" or the suffix form "bytes=-n" (last n bytes)
  const start = m[1] === "" ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const end = m[1] === "" || m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start > end || start >= size) return new Response(null, { status: RANGE_NOT_SATISFIABLE, headers: { ...headers, "content-range": `bytes */${size}` } });
  return new Response(bytes.slice(start, end + 1), {
    status: PARTIAL,
    headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) },
  });
}
