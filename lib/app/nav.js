// Navigation compatibility layer: the UI still speaks in "#/path" hrefs; they are mapped to real URLs  /{locale}/path.
import { LANGS } from "@/lib/app/constants";
import { getDb } from "@/lib/app/store";
import { openMeeting } from "@/components/core/Logo";

export const NAV = { stack: [], cur: "" };
let routerRef = null;
export const setRouter = (r) => { routerRef = r; };

const SEGMENT = { buy: "properties", "book-meeting": "contact" };

export function currentLocale() {
  try { const l = window.location.pathname.split("/")[1]; if (LANGS.includes(l)) return l; } catch (e) { /* ignore */ }
  return "en";
}
// "#/buy/farmland?x=1" -> "/en/properties/farmland?x=1"   ("#/property/p1" -> "/en/property/<slug>")
export function pathFor(href, lang) {
  const h = String(href || "").replace(/^#/, "");
  const [pathPart, query] = h.split("?");
  const parts = pathPart.split("/").filter(Boolean);
  if (parts.length) {
    if (SEGMENT[parts[0]]) parts[0] = SEGMENT[parts[0]];
    if (parts[0] === "property" && parts[1]) {
      const p = ((getDb().properties) || []).find((x) => String(x.id) === parts[1] || x.slug === parts[1]);
      if (p && p.slug) parts[1] = p.slug;
    }
  }
  return "/" + lang + (parts.length ? "/" + parts.join("/") : "") + (query ? "?" + query : "");
}
export function navigate(href, noPush) {
  const url = typeof href === "string" && (href.startsWith("#/") || href === "#") ? pathFor(href === "#" ? "#/" : href, currentLocale()) : href;
  if (href === "#/book-meeting") { try { openMeeting("consult"); } catch (e) { /* ignore */ } return; }
  if (!routerRef) { try { window.location.assign(url); } catch (e) { /* ignore */ } return; }
  if (noPush) routerRef.replace(url); else routerRef.push(url);
}
export function goBack() {
  try { if (window.history.length > 1) { routerRef ? routerRef.back() : window.history.back(); return; } } catch (e) { /* ignore */ }
  navigate("#/");
}
export function scrollTopNow() {
  try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
  const main = document.getElementById("main");
  [document.scrollingElement, document.documentElement, document.body, main].forEach((el) => { if (el) el.scrollTop = 0; });
}
// Filter state is mirrored into the address bar without adding history entries.
export function replaceQuery(path, params) {
  const q = new URLSearchParams();
  Object.keys(params).forEach((k) => { if (params[k] !== "" && params[k] != null) q.set(k, params[k]); });
  const s = q.toString();
  try { window.history.replaceState(window.history.state, "", pathFor("#" + path + (s ? "?" + s : ""), currentLocale())); } catch (e) { /* ignore */ }
}
