// ---------- DPDP Act 2023 / DPDP Rules 2025: consent record kept on the device ----------
// Strictly necessary storage (this consent record, the login session, the security check) needs no consent.
// Everything else (language cookie, saved properties on this device, "helpful" votes) is written ONLY after the visitor says yes.
// Bump CONSENT_VERSION whenever the privacy notice changes in a way that needs a fresh yes: everybody is asked again.
export const CONSENT_VERSION = "2026-12-11";
export const RETENTION_MONTHS = 12; // how long request data is kept after the last activity (shown in the privacy notice; also used by the SQL purge function)
// Old storage names (from the previous brand name) are moved to the Earthix names once, then removed.
const OLD_STORAGE_NAMES = { pm_consent: "earthix_property_consent", pm_saved: "earthix_property_saved", pm_helpful: "earthix_property_helpful", pm_rv_last: "earthix_property_rv_last", pm_lang: "earthix_property_lang", pm_sb_session: "earthix_property_session", earthix_consent: "earthix_property_consent", earthix_saved: "earthix_property_saved", earthix_helpful: "earthix_property_helpful", earthix_rv_last: "earthix_property_rv_last", earthix_lang: "earthix_property_lang", earthix_session: "earthix_property_session", earthix_pwa_hide: "earthix_property_pwa_hide" };
(function moveOldStorage() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    Object.keys(OLD_STORAGE_NAMES).forEach((o) => { const v = window.localStorage.getItem(o); if (v === null) return; if (window.localStorage.getItem(OLD_STORAGE_NAMES[o]) === null) window.localStorage.setItem(OLD_STORAGE_NAMES[o], v); window.localStorage.removeItem(o); });
  } catch (e) { /* ignore */ }
})();
const KEY = "earthix_property_consent";
const OPTIONAL_KEYS = ["earthix_property_saved", "earthix_property_helpful", "earthix_property_rv_last"]; // device storage that needs the "preferences" consent
let mem = null;

function read() {
  try {
    window.localStorage.removeItem("pm_cookie"); // old banner closed itself after 6 seconds: that was never a valid yes
    const v = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (v && v.v === CONSENT_VERSION && typeof v.prefs === "boolean") return v;
  } catch (e) { /* storage blocked: treated as "not asked yet" for this page only */ }
  return null;
}
export function getConsent() {
  if (typeof window === "undefined") return null;
  if (!mem) mem = read();
  return mem;
}
export const hasPrefs = () => { const c = getConsent(); return !!(c && c.prefs); };

export function clearOptional() {
  try { OPTIONAL_KEYS.forEach((k) => window.localStorage.removeItem(k)); } catch (e) { /* ignore */ }
  try { document.cookie = "NEXT_LOCALE=;path=/;max-age=0;samesite=lax"; } catch (e) { /* ignore */ }
}
// choice: "all" | "necessary" | "custom"
export function setConsent(prefs, choice) {
  mem = { v: CONSENT_VERSION, at: new Date().toISOString(), prefs: !!prefs, choice: choice || (prefs ? "all" : "necessary") };
  try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* memory only */ }
  if (!prefs) clearOptional();
  try { window.dispatchEvent(new Event("pm-consent")); } catch (e) { /* ignore */ }
  return mem;
}
export function openConsent() { try { window.dispatchEvent(new Event("pm-consent-open")); } catch (e) { /* ignore */ } }

// optional device storage: silently skipped unless the visitor agreed
export function optGet(key) { if (!hasPrefs()) return null; try { return window.localStorage.getItem(key); } catch (e) { return null; } }
export function optSet(key, value) { if (!hasPrefs()) return false; try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; } }
export function setLocaleCookie(l) { if (!hasPrefs()) return; try { document.cookie = "NEXT_LOCALE=" + l + ";path=/;max-age=31536000;samesite=lax"; } catch (e) { /* ignore */ } }

// Proof of consent sent with every form (the server adds its own timestamp, so the client clock is never trusted)
export function consentProof(lang) { return { accepted: true, version: CONSENT_VERSION, lang: lang || "en" }; }
