// Sends a small error report to /api/log (see app/api/log/route.js). Max 5 per visit, same error only once, no personal data.
const seen = new Set();
export function reportError(err, where) {
  try {
    if (typeof window === "undefined" || seen.size >= 5) return;
    const m = String((err && err.message) || err || "error").slice(0, 300);
    if (/ResizeObserver loop|Script error|ChunkLoadError|Load failed|NetworkError|Failed to fetch/i.test(m)) return; // noise: browser quirks and flaky networks
    if (seen.has(m)) return; seen.add(m);
    const body = JSON.stringify({ m, s: String((err && err.stack) || "").slice(0, 900), u: location.pathname, w: where || "window" });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/log", new Blob([body], { type: "application/json" }));
    else fetch("/api/log", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  } catch (e) { /* never let reporting break the page */ }
}
