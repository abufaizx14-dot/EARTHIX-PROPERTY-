// Pure checks shared by the API routes and the tests (no framework imports, so `node --test` can load it).
export const MOBILE_RE = /^[6-9]\d{9}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const str = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
export const LANG_OK = ["en", "hi", "ur"];
// DPDP: every form must carry the consent the person ticked. We keep the version of the notice and OUR clock (never the browser's).
export function consentOf(b, now = () => new Date()) {
  const c = b && b.consent;
  if (!c || c.accepted !== true) return null;
  return { accepted: true, version: str(c.version, 20).replace(/[^0-9A-Za-z._-]/g, "") || "unknown", lang: LANG_OK.includes(c.lang) ? c.lang : "en", at: now().toISOString() };
}
// Client error reports: only the message, where it happened (path, no query/hash) and a short stack. Nothing the person typed.
export function cleanReport(b) {
  if (!b || typeof b !== "object") return null;
  const msg = str(b.m, 300);
  if (!msg) return null;
  let path = str(b.u, 200).split("?")[0].split("#")[0];
  if (!/^\/[A-Za-z0-9\-_./]*$/.test(path)) path = "/";
  return { m: msg, u: path, s: str(b.s, 900), w: str(b.w, 40).replace(/[^A-Za-z0-9_.-]/g, "") };
}
