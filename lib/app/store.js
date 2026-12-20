import { hasPrefs } from "@/lib/app/consent";
import { BLOCKS, COMMISSION_DEFAULT, EMAIL, HOURS, IMG, MAP_URL, OFFICE, OLD_EMAIL, OLD_MAP_URL, OLD_OFFICE_EN, PHONES, WHATSAPP_NUMBER, waLink, MAP_PIN, PREV_OFFICE_EN, PREV_MAP_URL } from "@/lib/app/constants";


const SESSION_KEY = "session";

function defaultSettings() {
  return {
    whatsapp: WHATSAPP_NUMBER, address: OFFICE, phones: PHONES, hours: HOURS, email: EMAIL, map: MAP_URL, mapPin: MAP_PIN,
    socials: { whatsapp: waLink(WHATSAPP_NUMBER), youtube: "", facebook: "", instagram: "", x: "", linkedin: "", telegram: "" },
    blocks: BLOCKS, sqftPerKatha: 720, commission: COMMISSION_DEFAULT, demoYoutubeUrl: "",
    placements: [], autoSpots: { topPicks: true, showcase: true }, heroSlides: IMG.hero, theme: { id: "saffron", hue: 25, sat: 1, lum: 1 }, shayari: null, docLists: null, brand: null, founder: null,
  };
}

function emptyDb() {
  return { version: 3, settings: defaultSettings(), properties: null, reviews: null, categories: null, requests: [], meetings: [], enquiries: [], users: [], subscribers: [], messages: [], activity: [], saved: [], session: null };
}

function upgradeSettings(db) {
  const def = defaultSettings();
  const st = Object.assign(defaultSettings(), db.settings || {});
  ["phones", "address", "hours", "heroSlides", "blocks"].forEach((k) => { if (!Array.isArray(st[k]) || !st[k].length) st[k] = def[k]; });
  st.socials = Object.assign({}, def.socials, st.socials || {});
  if (st.map === OLD_MAP_URL) st.map = MAP_URL;
  if (!st.email || st.email === OLD_EMAIL) st.email = EMAIL;
  if (Array.isArray(st.address) && (st.address[0] === OLD_OFFICE_EN || st.address[0] === PREV_OFFICE_EN)) st.address = OFFICE;
  if (st.map === PREV_MAP_URL) st.map = MAP_URL;
  if (typeof st.mapPin !== "string") st.mapPin = st.address && st.address[0] === OFFICE[0] ? MAP_PIN : "";
  db.settings = st;
  return db;
}


// Backup import: always drops the session key so an import can never grant admin.
function importBackup(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid backup");
  delete parsed[SESSION_KEY];
  const db = Object.assign(emptyDb(), parsed, { version: 3, session: null });
  db.settings = Object.assign(defaultSettings(), parsed.settings || {});
  return db;
}

// ---- in-memory store (hydrated from Supabase by the server layout; only `saved` is kept on the device) ----
let memoryDb = null;
const SAVED_KEY = "earthix_property_saved";
export function getDb() {
  if (!memoryDb) memoryDb = emptyDb();
  return memoryDb;
}
export function saveDb(db) {
  memoryDb = db;
  // DPDP: saved properties go to the device only after the visitor agreed to "preferences"; otherwise they live in memory for this visit.
  try { if (typeof window !== "undefined" && hasPrefs()) window.localStorage.setItem(SAVED_KEY, JSON.stringify(db.saved || [])); return { ok: true }; }
  catch (e) { return { ok: typeof window === "undefined", error: e }; }
}
export const storage = { getDb, saveDb };
// Called during render by the app shell with the public data the server read from Supabase.
export function hydrateStore(initial) {
  const db = getDb();
  if (initial) {
    if (initial.settings) db.settings = Object.assign(defaultSettings(), initial.settings);
    upgradeSettings(db);
    if (Array.isArray(initial.properties)) db.properties = initial.properties;
    if (Array.isArray(initial.reviews)) db.reviews = initial.reviews;
    if (initial.locations) db.locations = initial.locations;
  }
  return db;
}
export function loadSavedFromDevice() {
  try { if (!hasPrefs()) return; const v = JSON.parse(window.localStorage.getItem(SAVED_KEY) || "[]"); if (Array.isArray(v)) getDb().saved = v; } catch (e) { /* ignore */ }
}


export { SESSION_KEY, defaultSettings, emptyDb, importBackup, upgradeSettings };
