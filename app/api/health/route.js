import { NextResponse } from "next/server";

// Point an uptime monitor here (UptimeRobot, Better Stack, Cloudflare Health Check): GET /api/health -> 200 {"ok":true}
// "db" is the Supabase answer: 503 when the database cannot be reached, so the monitor can alert on it.
export const dynamic = "force-dynamic";
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let db = "not-configured";
  if (url && key) {
    try { const r = await fetch(url.replace(/\/$/, "") + "/rest/v1/", { headers: { apikey: key }, signal: AbortSignal.timeout(4000), cache: "no-store" }); db = r.status < 500 ? "ok" : "down"; }
    catch (e) { db = "down"; }
  }
  return NextResponse.json({ ok: db !== "down", db, time: new Date().toISOString() }, { status: db === "down" ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
