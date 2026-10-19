import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { isRateLimited } from "@/lib/ratelimit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function POST(req) {
  if (await isRateLimited(req, "otp-send")) return NextResponse.json({ error: "rate_limit" }, { status: 429 });
  let b; try { b = await req.json(); } catch (e) { return NextResponse.json({ error: "invalid" }, { status: 400 }); }
  const email = String(b.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  const sb = await getServerSupabase();
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) return NextResponse.json({ error: error.message }, { status: error.status || 400 });
  return NextResponse.json({ ok: true });
}
