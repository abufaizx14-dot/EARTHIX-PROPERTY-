// Content-Security-Policy, built for every page request with a fresh random nonce (see middleware.js).
// Scripts may run only if they come from this site, from the two Cloudflare hosts below, or carry the nonce of THIS response,
// so a script injected into a page (XSS) is refused. 'unsafe-inline' is gone from script-src.
// Emergency switch: set the Cloudflare variable CSP_RELAXED=1 (no nonce, 'unsafe-inline' again) if a page ever stays blank.
export function buildCsp(nonce, relaxed) {
  const script = relaxed || !nonce
    ? "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com"
    : "script-src 'self' 'nonce-" + nonce + "' https://challenges.cloudflare.com https://static.cloudflareinsights.com";
  return [
    "default-src 'self'",
    script,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com https://cloudflareinsights.com",
    "frame-src https://challenges.cloudflare.com https://www.google.com https://maps.google.com",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}
export function makeNonce() {
  const b = new Uint8Array(16); crypto.getRandomValues(b);
  let s = ""; b.forEach((x) => { s += String.fromCharCode(x); });
  return btoa(s);
}
