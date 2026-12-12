/** @type {import('next').NextConfig} */
const supabaseHost = (() => { try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname; } catch (e) { return null; } })();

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
