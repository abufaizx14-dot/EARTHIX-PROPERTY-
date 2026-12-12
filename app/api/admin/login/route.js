import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { isRateLimited } from "@/lib/ratelimit";
import { EMAIL_RE, str } from "@/lib/validate";

// Admin login = e-mail + password, checked HERE on the server so the wrong-try lock cannot be skipped.
// Rule (counted per admin e-mail in the database): 3 wrong tries -> 30 min lock -> 1 try -> 1 hour -> 1 try -> 24 hours -> 1 try -> 24 hours ...
// Unknown e-mails are counted the same way, so the answer never tells whether an e-mail is an admin.
export const dynamic = "force-dynamic";
const out = (status, body) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function sha256(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join(""); }
const shape = (st) => ({ retry_after: Number(st.locked_for) || 0, tries_left: Number(st.tries_left) || 0 });

export async function POST(req) {
  if (await isRateLimited(req, "admin-login")) return out(429, { error: "rate_limit", retry_after: 60, tries_left: 0 });
  let b; try { b = await req.json(); } catch (e) { return out(400, { error: "invalid" }); }
  const email = str(b && b.email, 200).toLowerCase(), password = String((b && b.password) || "").slice(0, 200);
  if (!EMAIL_RE.test(email) || !password) return out(400, { error: "invalid" });
  const key = "e:" + (await sha256(email));
  const guard = getAdminSupabase();

  const before = (await guard.rpc("admin_guard_status", { p_key: key })).data;
  if (before && Number(before.locked_for) > 0) return out(429, { error: "locked", ...shape(before) });

  const fail = async () => { const r = await guard.rpc("admin_guard_attempt", { p_key: key, p_ok: false }); const st = r.data || {}; const locked = Number(st.locked_for) > 0; return out(locked ? 429 : 401, { error: locked ? "locked" : "invalid", ...shape(st) }); };

  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error || !data || !data.session) return fail();
  const isAdmin = await anon.rpc("is_admin");                                  // runs as the signed-in user
  if (isAdmin.data !== true) return fail();                                     // a normal account is treated like a wrong password

  await guard.rpc("admin_guard_attempt", { p_key: key, p_ok: true });
  return out(200, { access_token: data.session.access_token, refresh_token: data.session.refresh_token, email: data.user.email });
}
