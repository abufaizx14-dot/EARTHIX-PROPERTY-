/** @type {import('next').NextConfig} */
const supabaseHost = (() => { try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname; } catch (e) { return null; } })();

// Report-Only policy. 'unsafe-inline' stays for now because Next.js writes small inline scripts; a nonce based policy is the next step.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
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
].join("; ");

const nextConfig = {
  reactStrictMode: true,
  images: {
    // Supabase Storage bucket "property-images" (public read)
    remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }] : [],
  },
  async headers() {
    // safe security headers for every page. (A strict Content-Security-Policy needs testing with Turnstile, fonts and Supabase first: see README.)
    return [
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
        // HSTS without "preload" and without includeSubDomains first (safe start). Raise later once every subdomain is https.
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        // allow-popups keeps Google sign-in style pop-ups and the map links working
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        // Report-Only: nothing is blocked, the browser console only lists what a strict policy WOULD block. Fix the list, then switch the key to Content-Security-Policy.
        { key: "Content-Security-Policy-Report-Only", value: CSP },
      ] },
    ];
  },
  async redirects() {
    return [
      // the old single-page app used /buy for the listing page; it now lives at /properties
      { source: "/:locale(en|hi|ur)/buy", destination: "/:locale/properties", permanent: true },
      { source: "/:locale(en|hi|ur)/buy/:path*", destination: "/:locale/properties/:path*", permanent: true },
      { source: "/:locale(en|hi|ur)/book-meeting", destination: "/:locale/contact", permanent: true },
    ];
  },
};
module.exports = nextConfig;

// lets `next dev` use Cloudflare bindings (rate limiting, images) locally
import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev()).catch(() => {});
