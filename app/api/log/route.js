import { NextResponse } from "next/server";
import { clientIp, isRateLimited } from "@/lib/ratelimit";
import { cleanReport } from "@/lib/validate";

// Browser error reports land here and are written to the Cloudflare log (Workers Logs / Observability), where an alert can watch for "[client-error]".
// Stored: message, page path (no query, no hash), short stack. Never: IP, form data, cookies.
export async function POST(req) {
  if (await isRateLimited(req, "client-error")) return new NextResponse(null, { status: 204 });
  let b; try { b = JSON.parse((await req.text()).slice(0, 4000)); } catch (e) { return new NextResponse(null, { status: 204 }); }
  const r = cleanReport(b);
  if (r) console.error("[client-error]", JSON.stringify(r));
  return new NextResponse(null, { status: 204 });
}
