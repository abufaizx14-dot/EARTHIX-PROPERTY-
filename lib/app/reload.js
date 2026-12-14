// After a new deploy an old open tab / installed app can still hold old script names. The browser then fails with
// "ChunkLoadError", "Loading chunk failed" or "client-side exception". One quiet reload fixes it, so people never see the error page.
const KEY = "earthix_reload_at";
export function looksStale(err) {
  const m = String((err && (err.message || err.name)) || err || "");
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Failed to fetch|Importing a module script failed|Minified React error|hydrat|Server Components render|Failed to find Server Action/i.test(m);
}
// Reloads at most once every 60 seconds, so a real bug can never loop.
export function reloadOnce() {
  try {
    const last = Number(window.sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60000) return false;
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch (e) { /* storage blocked: still try one reload below */ }
  try {
    if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistration().then((r) => { if (r) r.update(); }).catch(() => {});
    if (window.caches) window.caches.keys().then((ks) => ks.filter((k) => /^earthix-/.test(k)).forEach((k) => window.caches.delete(k))).catch(() => {});
  } catch (e) { /* ignore */ }
  window.setTimeout(() => window.location.reload(), 150);
  return true;
}
