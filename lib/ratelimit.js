import { getCloudflareContext } from "@opennextjs/cloudflare";

export function clientIp(req) {
  return req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
}
// Cloudflare Rate Limiting binding (see wrangler.jsonc, binding name RATE_LIMITER). Keyed by scope + client IP.
// Returns true when the caller must be blocked. Without the binding (plain `next dev`) nothing is blocked.
export async function isRateLimited(req, scope) {
  try {
    const { env } = getCloudflareContext();
    if (!env || !env.RATE_LIMITER) return false;
    const { success } = await env.RATE_LIMITER.limit({ key: scope + ":" + clientIp(req) });
    return !success;
  } catch (e) { return false; }
}
