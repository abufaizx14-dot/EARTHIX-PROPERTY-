// Shrinks photos picked on the phone (kept apart from the admin so public pages do not load the admin).
// Rule: input max 2 MB; the saved picture is squeezed as small as it can be while still looking good.
export const IMG_MAX_INPUT = 2 * 1024 * 1024;

function decode(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); res(im); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("unreadable")); };
    im.src = url;
  });
}
const bytesOf = (dataUrl) => Math.round((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75);

// opts: maxSide (start size), target (bytes we are happy with), mime ("auto" = WebP when the browser can, else JPEG)
export async function smartImage(file, opts) {
  const o = opts || {};
  if (!file || !/^image\//.test(file.type || "image/")) throw new Error("notimage");
  if (file.size > IMG_MAX_INPUT) { const e = new Error("toobig"); e.code = "toobig"; throw e; }
  const im = await decode(file);
  const start = o.maxSide || 1280, target = o.target || 60 * 1024;
  const wantPng = o.mime === "image/png";
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  let best = null;
  let side = Math.min(start, Math.max(im.width, im.height));
  const probe = c.toDataURL("image/webp", 0.5);
  const mime = wantPng ? "image/png" : (probe.indexOf("data:image/webp") === 0 ? "image/webp" : "image/jpeg");
  for (let step = 0; step < 9; step++) {
    const k = side / Math.max(im.width, im.height);
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    if (mime !== "image/png") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); } else ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(im, 0, 0, c.width, c.height);
    for (const q of mime === "image/png" ? [1] : [0.78, 0.68, 0.58, 0.5]) {
      const u = c.toDataURL(mime, q);
      const b = bytesOf(u);
      if (!best || b < best.bytes) best = { url: u, bytes: b };
      if (b <= target) return { url: u, bytes: b };
    }
    if (side <= 420) break;
    side = Math.round(side * 0.85);
  }
  return best;
}
export const kbText = (b) => (b < 1024 ? b + " B" : Math.round(b / 1024) + " KB");

// Old name kept so other pages keep working: returns just the data URL.
export async function compressImage(file) { return (await smartImage(file, { maxSide: 1280, target: 60 * 1024 })).url; }
