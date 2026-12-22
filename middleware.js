import { NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { buildCsp, makeNonce } from "@/lib/csp";

const LOCALES = ["en", "hi", "ur"];
const DEFAULT_LOCALE = "en";

function pickLocale(request) {
  const c = request.cookies.get("NEXT_LOCALE");
  if (c && LOCALES.includes(c.value)) return c.value;
  const accept = (request.headers.get("accept-language") || "").toLowerCase();
  for (const part of accept.split(",")) { const l = part.trim().slice(0, 2); if (LOCALES.includes(l)) return l; }
  return DEFAULT_LOCALE;
}

export async function middleware(request) {
  // one new nonce per page request; Next.js reads it from the request header and stamps it on its own scripts
  const relaxed = process.env.CSP_RELAXED === "1";
  const nonce = relaxed ? "" : makeNonce();
  const csp = buildCsp(nonce, relaxed);
  request.headers.set("content-security-policy", csp);
  if (nonce) request.headers.set("x-nonce", nonce);
  const res = await handle(request);
  if (res && !(res.status >= 300 && res.status < 400)) res.headers.set("Content-Security-Policy", csp);
  return res;
}

async function handle(request) {
  const { pathname } = request.nextUrl;
  // http:// -> https:// (the scheme comes from Cloudflare headers; localhost is skipped)
  const host = request.headers.get("host") || "";
  let scheme = request.headers.get("x-forwarded-proto") || "";
  try { scheme = scheme || JSON.parse(request.headers.get("cf-visitor") || "{}").scheme || ""; } catch (e) {}
  if (scheme === "http" && !/^(localhost|127\.|\[::1\])/.test(host)) {
    const u = request.nextUrl.clone(); u.protocol = "https:"; u.port = "";
    return NextResponse.redirect(u, 308);
  }
  const seg = pathname.split("/")[1];
  // 1) every public URL carries a locale: /  ->  /en , /properties -> /en/properties
  if (!LOCALES.includes(seg)) {
    const url = request.nextUrl.clone();
    url.pathname = "/" + pickLocale(request) + (pathname === "/" ? "" : pathname);
    return NextResponse.redirect(url, 308);
  }
  // 2) /{locale}/admin is only for signed-in admins (everything under it except /admin/login)
  const rest = pathname.split("/").slice(2);
  const isAdmin = rest[0] === "admin" && rest[1] !== "login";
  // Admin pages load their own data in the browser, so the server skips the public property list for them (keeps the Worker under its CPU limit).
  if (rest[0] === "admin") request.headers.set("x-pm-admin", "1");
  // Visitors without a Supabase auth cookie (almost everyone) skip the Supabase round trip entirely.
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  const toLogin = () => { const url = request.nextUrl.clone(); url.pathname = "/" + seg + "/admin/login"; url.search = ""; return NextResponse.redirect(url); };
  if (!hasAuthCookie) return isAdmin ? toLogin() : NextResponse.next({ request });
  let supabase, res, user;
  try { ({ supabase, res, user } = await updateSession(request)); }
  catch (e) { return isAdmin ? toLogin() : NextResponse.next({ request }); } // Supabase unreachable: public pages still open
  if (isAdmin) {
    let ok = false;
    if (user) { const { data } = await supabase.rpc("is_admin"); ok = data === true; }
    if (!ok) return toLogin();
  }
  return res;
}

export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico|logo.webp|robots.txt|sitemap.xml|sw.js|llms.txt|og.jpg|manifest.webmanifest|offline.html|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"] };
