import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";
import { clientIp, isRateLimited } from "@/lib/ratelimit";

const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bad = (code, status = 400) => NextResponse.json({ error: code }, { status });
const str = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const MAX_JSON = 120000; // chars of form data per request (the form embeds up to 4 photos of 10 KB each as base64, about 55 KB)
const newId = (p) => p + "-" + crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();

// One endpoint for every public form. Enquiry and meeting forms need a valid Turnstile token.
export async function POST(req, { params }) {
  const { kind } = await params;
  if (!["enquiry", "meeting", "request", "subscribe", "message"].includes(kind)) return bad("unknown", 404);
  if (await isRateLimited(req, "submit-" + kind)) return bad("rate_limit", 429);
  let b;
  try { b = await req.json(); } catch (e) { return bad("invalid"); }
  if (kind === "enquiry" || kind === "meeting") {
    if (!(await verifyTurnstile(b.turnstileToken, clientIp(req)))) return bad("captcha_failed", 400);
  }
  const sessionSb = await getServerSupabase(); // anon key + cookies: only used to find out who is signed in
  const { data: auth } = await sessionSb.auth.getUser();
  let sb;
  try { sb = getAdminSupabase(); } catch (e) { console.error(e.message); return bad("failed", 500); } // writes: service role, RLS bypassed on purpose
  const user = auth && auth.user;
  const acct = user && user.email ? user.email : "";
  let error = null;

  if (kind === "enquiry") {
    const name = str(b.p_name, 80), mobile = str(b.p_mobile, 10), email = str(b.p_email, 120), message = str(b.p_message, 1000);
    if (name.length < 2) return bad("invalid_name");
    if (!MOBILE_RE.test(mobile)) return bad("invalid_mobile");
    if (email && !EMAIL_RE.test(email)) return bad("invalid_email");
    ({ error } = await sb.from("enquiries").insert({ id: str(b.p_id, 40) || newId("ENQ"), acct, property_id: str(b.p_property_id, 60) || null, property_title: str(b.p_property_title, 200) || null, name, mobile, email: email || null, message: message || null }));
  } else if (kind === "meeting") {
    const name = str(b.name, 80), mobile = str(b.mobile, 10), email = str(b.email, 120), date = str(b.date, 10), slot = str(b.slot, 24);
    if (name.length < 2) return bad("invalid_name");
    if (!MOBILE_RE.test(mobile)) return bad("invalid_mobile");
    if (email && !EMAIL_RE.test(email)) return bad("invalid_email");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return bad("invalid_date");
    if (new Date(date + "T00:00:00Z").getUTCDay() === 0) return bad("sunday");
    if (!slot) return bad("invalid_slot");
    ({ error } = await sb.from("meetings").insert({ id: str(b.id, 40) || newId("MTG"), acct, purpose: str(b.purpose, 20) || "buy", name, mobile, email: email || null, meet_date: date, slot, bring_later: !!b.bringLater }));
  } else if (kind === "request") {
    const name = str(b.name, 80), mobile = str(b.mobile, 10);
    if (name.length < 2) return bad("invalid_name");
    if (!MOBILE_RE.test(mobile)) return bad("invalid_mobile");
    const { id, type, acct: _a, ...rest } = b;
    if (JSON.stringify(rest).length > MAX_JSON) return bad("too_large", 413);
    const reqId = str(id, 40) || newId("REQ");
    let listingId = null;
    if (b.rentFlag === "out") {
      // Owner rent listings need an email-OTP verified account. They stay 'pending' until an admin approves them.
      if (!user) return bad("login_required", 401);
      const place = [str(b.locality, 80), str(b.village, 80), str(b.panchayat, 80)].find(Boolean) || "";
      const listing = await sb.from("rent_listings").insert({
        owner_id: user.id, owner_name: name, owner_mobile: mobile, owner_email: user.email || null, status: "pending",
        category: str(b.category, 40) || null, block: str(b.block, 80) || null, locality: place || null,
        rent: Number(b.rent) || null, area: Number(b.area) || null, unit: str(b.unit, 20) || null, data: { ...rest, id: undefined },
      }).select("id").single();
      if (listing.error) return bad("failed", 500);
      listingId = listing.data && listing.data.id;
    }
    ({ error } = await sb.from("requests").insert({ id: reqId, type: type === "buy" ? "buy" : "sell", mobile, name, data: { ...rest, acct } }));
    // keep the two writes all-or-nothing: if the request row failed, remove the listing so a retry cannot create a duplicate
    if (error && listingId) await sb.from("rent_listings").delete().eq("id", listingId);
  } else if (kind === "subscribe") {
    const email = str(b.p_email, 120);
    if (!EMAIL_RE.test(email)) return bad("invalid_email");
    ({ error } = await sb.from("subscribers").insert({ email }));
    if (error && error.code === "23505") error = null; // already subscribed
  } else if (kind === "message") {
    const name = str(b.name, 80), mobile = str(b.mobile, 10), message = str(b.message, 1000);
    if (name.length < 2) return bad("invalid_name");
    if (!MOBILE_RE.test(mobile)) return bad("invalid_mobile");
    if (message.length < 2) return bad("invalid_message");
    ({ error } = await sb.from("messages").insert({ name, mobile, message }));
  }
  if (error) {
    if (/slot_full/.test(error.message || "")) return bad("slot_full", 409);
    if (error.code === "23505") return bad("duplicate_id", 409);
    console.error("submit", kind, error.code, error.message);
    return bad("failed", 500);
  }
  return NextResponse.json({ ok: true });
}
