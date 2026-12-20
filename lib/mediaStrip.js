// Pictures and videos that the admin uploaded are stored inside the settings / property JSON as long "data:" strings.
// Sending them inside the page HTML made /en about 2 MB. Here every such string is replaced by a short address
// (/api/media/<hash>.<ext>); the file itself is served by app/api/media/[name]/route.js with a one year cache.
// Admin pages are NOT stripped (they must save the original data back).
const DATA_RE = /^data:((?:image|video)\/[a-z0-9.+-]+);base64,/i;
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/gif": "gif", "image/svg+xml": "svg", "image/avif": "avif", "video/mp4": "mp4", "video/webm": "webm" };
const MIN_LEN = 1500;
const MAX_FILES = 160;
const files = new Map();          // name -> { type, b64 }
const done = new WeakMap();       // source object -> stripped copy (one pass per cached copy of the data)

function hashOf(s) {
  let a = 0x811c9dc5, b = 0x9747b28c;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b + c, 2246822519) ^ (b >>> 13); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36);
}
function register(str) {
  const m = DATA_RE.exec(str);
  if (!m) return str;
  const type = m[1].toLowerCase();
  const name = hashOf(str) + "." + (EXT[type] || "bin");
  if (!files.has(name)) {
    files.set(name, { type, b64: str.slice(m[0].length) });
    if (files.size > MAX_FILES) files.delete(files.keys().next().value);
  }
  return "/api/media/" + name;
}
function walk(v) {
  if (typeof v === "string") return v.length >= MIN_LEN && v.charCodeAt(0) === 100 ? register(v) : v;
  if (Array.isArray(v)) return v.map(walk);
  if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) o[k] = walk(v[k]); return o; }
  return v;
}
export function stripMedia(data) {
  if (!data || typeof data !== "object") return data;
  let r = done.get(data);
  if (!r) { r = walk(data); done.set(data, r); }
  return r;
}
export function mediaFile(name) { return files.get(name) || null; }
