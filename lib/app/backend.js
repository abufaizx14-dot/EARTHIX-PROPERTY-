


const QUEUED_MSG = "Saved. It will be sent when you are back online.";

// network trouble or server overload: worth retrying later. A 4xx answer (validation, rate limit) is final.
const isTransient = (e) => !e || !e.status || e.status >= 500 || e.status === 408 || e.name === "AbortError";

const ERR_TEXT = { captcha_failed: "Security check failed. Please try again.", login_required: "Please verify your email first.", rate_limit: "Too many attempts. Please wait a minute and try again.", slot_full: "This time slot is full. Please choose another.", sunday: "We are closed on Sunday. Please choose Monday to Saturday.", past_date: "Please choose today or a later date.", invalid_date: "Please choose a valid date.", invalid_mobile: "Enter a valid 10-digit mobile number.", invalid_name: "Enter your name.", invalid_email: "Enter a valid email.", invalid_message: "Write a short message.", consent_required: "Please tick the consent box to continue.", invalid_kind: "Please choose what you need.", invalid_slot: "Choose a valid time slot.", too_large: "That is too long. Please shorten it.", duplicate_id: "Please press Submit again.", server_config: "The website is not fully set up yet. Please contact us on WhatsApp." };

const friendly = (e) => ERR_TEXT[e && e.message] || (e && e.status === 401 ? "Please login again." : "Could not send. Please try again." + (e && (e.code || e.message) ? " (code " + String(e.code || e.message).replace(/[^\w .:-]/g, "").slice(0, 40) + (e.status ? " " + e.status : "") + ")" : ""));

function friendlyAuth(e) {
  const m = String((e && e.message) || "").toLowerCase(), st = e && e.status;
  if (st === 429) return "Too many requests. Please wait a minute and try again.";
  if (m.includes("smtp") || m.includes("provider") || (m.includes("email") && m.includes("config"))) return "Email login is not set up yet. Please contact us on WhatsApp.";
  if (m.includes("email address") || m.includes("unable to validate email")) return "Enter a valid email address.";
  if (m.includes("invalid") || m.includes("expired") || st === 400 || st === 401) return "Wrong or expired OTP. Please try again.";
  return "Could not complete login. Please try again.";
}

const reqPayload = (req) => { const { at, status, ...rest } = req; return { ...rest, consent: consentProof(LANG_NOW.v) }; }; // DPDP: every request carries proof of the consent the person ticked

const fromReq = (r) => Object.assign({}, r.data || {}, { id: r.id, type: r.type, mobile: r.mobile, name: r.name, status: r.status, commission: r.commission == null ? "" : r.commission, followUp: r.follow_up || "", adminNotes: r.admin_notes || "", at: Date.parse(r.created_at) });

const fromEnquiry = (r) => ({ id: r.id, propertyId: r.property_id || "", propertyTitle: r.property_title || "", name: r.name, mobile: r.mobile, email: r.email || "", message: r.message || "", status: r.status || 0, at: Date.parse(r.created_at) });

const fromMeeting = (r) => ({ id: r.id, purpose: r.purpose, name: r.name, mobile: r.mobile, email: r.email || "", date: r.meet_date, slot: r.slot, bringLater: !!r.bring_later, status: r.status, at: Date.parse(r.created_at) });

const hashOf = (v) => JSON.stringify(v == null ? null : v);

const PUBLIC_KEYS = ["properties", "reviews", "settings", "locations"];

const timers = {};

function debounced(key, fn, ms) { clearTimeout(timers[key]); timers[key] = setTimeout(fn, ms || 600); }

import { getSupabase } from "@/lib/supabase/client";
import { consentProof } from "@/lib/app/consent";
import { LANG_NOW } from "@/lib/i18n";
export const REMOTE = true;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const apiErr = (message, status) => { const er = new Error(message); er.status = status; return er; };

async function token() {
  const { data } = await getSupabase().auth.getSession();
  return (data && data.session && data.session.access_token) || ANON;
}
// PostgREST helper, used by the dashboard and the admin panel (always sends the signed-in user's token, so RLS applies)
export async function rest(table, q, o = {}) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/" + table + (q ? "?" + q : ""), {
    method: o.method || "GET",
    headers: Object.assign({ apikey: ANON, Authorization: "Bearer " + (await token()), "Content-Type": "application/json" }, o.headers || {}),
    body: o.body === undefined ? undefined : JSON.stringify(o.body),
  });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!res.ok) throw apiErr((data && (data.message || data.error_description)) || res.statusText || "request_failed", res.status);
  return data;
}
export async function rpc(fn, args) {
  const { data, error } = await getSupabase().rpc(fn, args || {});
  if (error) throw apiErr(error.message, error.status || 400);
  return data;
}
// Public submissions go through our own API routes (Turnstile check + rate limit), then into Supabase under RLS.
const KIND_OF = { send_enquiry: "enquiry", book_meeting: "meeting", submit_request: "request", subscribe: "subscribe", send_message: "message", send_rights: "rights" };
export async function submitRemote(fn, args) {
  const kind = KIND_OF[fn];
  if (!kind) return { ok: false, error: friendly(apiErr("unknown", 400)) };
  try {
    const res = await fetch("/api/submit/" + kind, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args) });
    const out = await res.json().catch(() => null);
    // no JSON back = the request never reached our code (firewall, crash page): show the HTTP status so the cause can be found
    if (!res.ok || !out || out.error) return { ok: false, error: friendly({ message: (out && out.error) || "failed", status: res.status, code: (out && out.code) || (out ? undefined : "http" + res.status) }) };
    return { ok: true, data: out.data };
  } catch (e) { return { ok: false, error: friendly(e) }; }
}
export async function sbSendOtp(email) { const r = await otp().send(email); if (r.error) throw r.error; return r; }
export async function sbVerifyOtp(email, code) { const r = await otp().verify(email, code); if (r.error) throw r.error; return r.user; }
export async function sbLogout() { try { await getSupabase().auth.signOut(); } catch (e) { /* signed out locally anyway */ } }
// Admin login goes through our server (/api/admin/login), which counts wrong tries and locks (see lib/adminGuard.js). The browser never talks to the password endpoint itself.
export async function sbAdminLogin(email, password) {
  let r, j = {};
  try { r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) }); j = await r.json().catch(() => ({})); }
  catch (e) { const er = new Error("network"); er.code = "network"; throw er; }
  if (!r.ok) { const er = new Error(j.error || "invalid"); er.code = j.error || "invalid"; er.retryAfter = Number(j.retry_after) || 0; er.triesLeft = Number(j.tries_left) || 0; throw er; }
  const sb = getSupabase();
  const { error } = await sb.auth.setSession({ access_token: j.access_token, refresh_token: j.refresh_token });
  if (error) throw error;
  const { data: ok } = await sb.rpc("is_admin");
  if (ok !== true) { await sb.auth.signOut(); const er = new Error("invalid"); er.code = "invalid"; throw er; }
  return { email: j.email };
}
import { emailOtp } from "@/lib/otp";
const otp = () => emailOtp(getSupabase());

// ---- admin: load everything, push changes ----
const pushed = {};
export async function loadAdminData() {
  const [rq, mt, ms, sb, pr, rv, en, rl, dr, site] = await Promise.all([
    rest("requests", "select=*&order=created_at.desc&limit=1000").catch(() => []), rest("meetings", "select=*&order=created_at.desc&limit=1000").catch(() => []),
    rest("messages", "select=*&order=created_at.desc&limit=500").catch(() => []), rest("subscribers", "select=*&order=created_at.desc&limit=1000").catch(() => []),
    rest("properties", "select=data&order=updated_at"), rest("reviews", "select=data&order=updated_at").catch(() => null),
    rest("enquiries", "select=*&order=created_at.desc&limit=1000").catch(() => null),
    rest("rent_listings", "select=*&order=created_at.desc&limit=1000").catch(() => []),
    rest("data_requests", "select=*&order=created_at.desc&limit=500").catch(() => []), // DPDP rights requests (empty until the DPDP SQL patch is run)
    rest("site_json", "select=key,data").catch(() => []), // full settings + locations: the public page only receives short /api/media/ addresses for uploaded pictures
  ]);
  const d = getDb();
  (site || []).forEach((r) => { if (r.key === "settings" && r.data) d.settings = Object.assign(defaultSettings(), r.data); if (r.key === "locations" && r.data) d.locations = r.data; });
  upgradeSettings(d);
  d.requests = rq.map(fromReq); d.meetings = mt.map(fromMeeting);
  if (en) d.enquiries = en.map(fromEnquiry);
  d.rentListings = (rl || []).map(fromRentListing);
  d.privacyRequests = (dr || []).map((x) => ({ id: x.id, kind: x.kind, name: x.name, mobile: x.mobile, email: x.email || "", details: x.details || "", status: x.status || 0, notes: x.admin_notes || "", at: Date.parse(x.created_at) }));
  d.messages = ms.map((x) => ({ name: x.name, mobile: x.mobile, message: x.message, at: Date.parse(x.created_at) }));
  d.subscribers = sb.map((x) => ({ email: x.email, at: Date.parse(x.created_at) }));
  known.properties = new Map(pr.map((r) => [String(r.data.id), hashOf(r.data)]));
  known.reviews = new Map((rv || []).map((r) => [String(r.data.id), hashOf(r.data)]));
  if (pr.length) d.properties = pr.map((r) => r.data);
  if (rv && rv.length) d.reviews = rv.map((r) => r.data);
  saveDb(d); PUBLIC_KEYS.forEach((k) => { pushed[k] = hashOf(d[k]); });
  return d;
}
export const fromRentListing = (r) => Object.assign({}, r.data || {}, { id: r.id, status: r.status, ownerName: r.owner_name, ownerMobile: r.owner_mobile, ownerEmail: r.owner_email, at: Date.parse(r.created_at) });
export const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);
const propRow = (x) => ({
  id: String(x.id), slug: x.slug || (slugify(Array.isArray(x.title) ? x.title[0] : x.title) + "-" + String(x.id).toLowerCase()),
  visible: x.visible !== false, category: x.category || null, block: x.block || null, locality: x.locality || null,
  price: Number(x.price) || null, listing_type: x.listingType || "sale", data: x,
});
// rows the admin panel has seen on the server: id -> hash. Only rows that changed are written, and only rows this panel
// knew about are ever deleted, so a stale tab or a partly loaded list can no longer wipe listings added elsewhere.
const known = { properties: new Map(), reviews: new Map() };
async function pushPublic(k, d) {
  const hdr = { Prefer: "resolution=merge-duplicates,return=minimal" };
  if (k === "properties" || k === "reviews") {
    const list = d[k] || [], seen = known[k];
    const changed = list.filter((x) => seen.get(String(x.id)) !== hashOf(x));
    const keep = new Set(list.map((x) => String(x.id)));
    const removed = Array.from(seen.keys()).filter((id) => !keep.has(id));
    if (changed.length) await rest(k, "on_conflict=id", { method: "POST", body: changed.map((x) => k === "properties" ? propRow(x) : { id: String(x.id), visible: x.visible !== false, data: x }), headers: hdr });
    changed.forEach((x) => seen.set(String(x.id), hashOf(x)));
    for (const id of removed) { await rest(k, "id=eq." + encodeURIComponent(id), { method: "DELETE", headers: { Prefer: "return=minimal" } }); seen.delete(id); }
  } else if (d[k]) await rest("site_json", "on_conflict=key", { method: "POST", body: [{ key: k, data: d[k] }], headers: hdr });
}
export async function pushPublicChanges() {
  const d = getDb();
  for (const k of PUBLIC_KEYS) {
    if (hashOf(d[k]) === pushed[k]) continue;
    try { await pushPublic(k, d); pushed[k] = hashOf(d[k]); } catch (e) { try { console.error("[admin save]", k, e && e.status, e && e.message); } catch (x) { /* ignore */ } return e; }
  }
  return null;
}
export const adminPatch = (table, id, patch) => rest(table, "id=eq." + encodeURIComponent(id), { method: "PATCH", body: patch, headers: { Prefer: "return=minimal" } });
import { defaultSettings, getDb, saveDb, upgradeSettings } from "@/lib/app/store";


export { ERR_TEXT, PUBLIC_KEYS, QUEUED_MSG, debounced, friendly, friendlyAuth, fromEnquiry, fromMeeting, fromReq, hashOf, isTransient, reqPayload, timers };
