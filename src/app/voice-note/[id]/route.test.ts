import { describe, expect, it } from "vitest";
import { GET } from "./route";

const call = (id: string, range?: string) =>
  GET(new Request(`http://x/voice-note/${id}`, range ? { headers: { range } } : {}), { params: Promise.resolve({ id }) });

describe("voice-note route", () => {
  it("serves the whole clip and says it accepts ranges", async () => {
    const r = await call("vn-01");
    expect(r.status).toBe(200);
    expect(r.headers.get("accept-ranges")).toBe("bytes");
    expect(Number(r.headers.get("content-length"))).toBe((await r.arrayBuffer()).byteLength);
  });

  it("answers a byte range with 206, as Safari needs to play audio", async () => {
    const size = Number((await call("vn-01")).headers.get("content-length"));
    const r = await call("vn-01", "bytes=0-1");
    expect(r.status).toBe(206);
    expect(r.headers.get("content-range")).toBe(`bytes 0-1/${size}`);
    expect((await r.arrayBuffer()).byteLength).toBe(2);
    const open = await call("vn-01", "bytes=10-");
    expect(open.headers.get("content-range")).toBe(`bytes 10-${size - 1}/${size}`);
    const suffix = await call("vn-01", "bytes=-5");
    expect((await suffix.arrayBuffer()).byteLength).toBe(5);
  });

  it("refuses a range past the end and unknown ids", async () => {
    expect((await call("vn-01", "bytes=999999999-")).status).toBe(416);
    expect((await call("vn-99")).status).toBe(404);
    expect((await call("../x")).status).toBe(404);
  });
});
