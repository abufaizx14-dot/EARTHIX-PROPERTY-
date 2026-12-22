import { getPublicData } from "@/lib/data";
import { stripMedia, mediaFile } from "@/lib/mediaStrip";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// Serves the pictures / videos the admin uploaded (see lib/mediaStrip.js). The name is a hash of the content,
// so the answer never changes for a name and can be cached for a year.
function bytesOf(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export async function GET(req, { params }) {
  const { name } = await params;
  if (!/^[a-z0-9]+\.[a-z0-9]{2,4}$/.test(name)) return new Response("Not found", { status: 404 });
  let f = mediaFile(name);
  if (!f) { try { stripMedia(await getPublicData()); } catch (e) { /* fall through to 404 */ } f = mediaFile(name); }
  if (!f) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const all = bytesOf(f.b64);
  const base = { "Content-Type": f.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  // ?w=480 / 720 / 960: a smaller copy for phones (Cloudflare Images binding). Any problem -> the original file is sent.
  const w = Number(new URL(req.url).searchParams.get("w"));
  if ([360, 480, 720, 960].includes(w) && /^image\/(webp|jpeg|png)$/.test(f.type)) {
    try {
      const { env } = getCloudflareContext();
      if (env && env.IMAGES) {
        const out = await env.IMAGES.input(new Blob([all]).stream()).transform({ width: w }).output({ format: "image/webp", quality: 72 });
        const r = out.response();
        return new Response(r.body, { status: 200, headers: { ...base, "Content-Type": "image/webp", Vary: "Accept" } });
      }
    } catch (e) { /* use the original below */ }
  }
  const rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (rg && (rg[1] || rg[2])) {
    const start = rg[1] ? Number(rg[1]) : Math.max(0, all.length - Number(rg[2]));
    const end = rg[1] && rg[2] ? Math.min(Number(rg[2]), all.length - 1) : all.length - 1;
    if (start > end || start >= all.length) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + all.length } });
    return new Response(all.slice(start, end + 1), { status: 206, headers: { ...base, "Content-Range": "bytes " + start + "-" + end + "/" + all.length, "Content-Length": String(end - start + 1) } });
  }
  return new Response(all, { status: 200, headers: { ...base, "Content-Length": String(all.length) } });
}
