/* Earthix Property service worker. Keeps site FILES (icons, fonts, scripts, images) for speed and offline start.
   It never stores pages, forms, API answers, admin screens or anything a person typed, so no personal data is kept here. */
const VERSION = "earthix-v3";
const SHELL = ["/offline.html", "/icons/icon-192.png", "/logo.webp"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// A page request that gets a server error (for example Cloudflare 1102 / 5xx) or no answer is tried again up to 2 more times before the person sees anything.
async function openPage(r) {
  let last = null;
  for (let i = 0; i < 3; i++) {
    try { const res = await fetch(i ? new Request(r.url, { credentials: "same-origin", redirect: "follow" }) : r); if (res.status < 500) return res; last = res; }
    catch (err) { last = null; }
    await new Promise((ok) => setTimeout(ok, 350 * (i + 1)));
  }
  return last || (await caches.match("/offline.html")) || Response.error();
}
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;                         // Supabase, maps, fonts: always straight to the network
  if (u.pathname.startsWith("/api/") || u.pathname.includes("/admin")) return;
  if (r.mode === "navigate") {                                            // pages: network first, friendly offline page if there is no network
    e.respondWith(openPage(r));
    return;
  }
  if (/^\/(_next\/static|icons)\//.test(u.pathname) || /\.(?:png|webp|jpg|jpeg|svg|woff2?|ico)$/.test(u.pathname)) {   // files: cache first, refresh quietly
    e.respondWith(caches.open(VERSION).then((c) => c.match(r).then((hit) => {
      const net = fetch(r).then((res) => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
