// Client-only head helpers (fonts are also linked server-side in the locale layout).
function addHeadTag(tag, id, attrs) {
  if (typeof document === "undefined" || !document.head || document.getElementById(id)) return;
  try { const el = document.createElement(tag); el.id = id; Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k])); document.head.appendChild(el); } catch (e) { /* system fonts */ }
}
export const FONT_CSS = { latin: "Caveat+Brush&family=Great+Vibes&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Playfair+Display:ital,wght@0,500;0,700;0,800;1,500;1,700;1,800", hi: "Noto+Sans+Devanagari:wght@400;600;700;800&family=Tiro+Devanagari+Hindi:ital@0;1&family=Noto+Serif+Devanagari:wght@500;700", ur: "Noto+Nastaliq+Urdu:wght@400;700" };
export const fontHref = (lang) => "https://fonts.googleapis.com/css2?family=" + FONT_CSS[lang === "hi" || lang === "ur" ? lang : "latin"] + "&display=swap";
export function loadFonts(lang) {
  const k = lang === "hi" || lang === "ur" ? lang : "latin";
  addHeadTag("link", "pm-fonts-" + k, { rel: "stylesheet", href: fontHref(lang) });
}
export function ensureTag(tag, id, attrs) {
  let el = document.getElementById(id);
  if (!el) { el = document.createElement(tag); el.id = id; document.head.appendChild(el); }
  Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
  return el;
}
