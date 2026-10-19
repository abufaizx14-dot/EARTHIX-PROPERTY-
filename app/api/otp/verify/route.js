import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { isRateLimited } from "@/lib/ratelimit";

export async function POST(req) {
  if (await isRateLimited(req, "otp-verify")) return NextResponse.json({ error: "rate_limit" }, { status: 429 });
  let b; try { b = await req.json(); } catch (e) { return NextResponse.json({ error: "invalid" }, { status: 400 }); }
  const email = String(b.email || "").trim().toLowerCase(), token = String(b.code || "").trim();
  if (!/^\d{6}$/.test(token)) return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  const sb = await getServerSupabase();
  const { data, error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (error || !data.session) return NextResponse.json({ error: (error && error.message) || "invalid_code" }, { status: (error && error.status) || 400 });
  return NextResponse.json({ ok: true, user: { id: data.user.id, email: data.user.email }, access_token: data.session.access_token, refresh_token: data.session.refresh_token });
}
