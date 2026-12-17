// Client-only head helpers (fonts are also linked server-side in the locale layout).
function addHeadTag(tag, id, attrs) {
  if (typeof document === "undefined" || !document.head || document.getElementById(id)) return;
  try { const el = document.createElement(tag); el.id = id; Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k])); document.head.appendChild(el); } catch (e) { /* system fonts */ }
}
// Fonts are split in two so the first screen is never held back by decoration fonts.
//   CRITICAL = the text fonts of the page (Plus Jakarta Sans, Inter, and the one script of the chosen language)
//   DECO     = script / headline fonts used only for small accents (Great Vibes, Caveat Brush, Playfair Display, Hindi serif)
// One serif family was loaded but is not used anywhere in the CSS, so it is gone. Only weights that the CSS uses are requested.
export const FONT_CSS = {
  latin: "Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700",
  hi: "Noto+Sans+Devanagari:wght@400;600;700;800",
  ur: "Noto+Nastaliq+Urdu:wght@400;700",
};
export const FONT_DECO = {
  latin: "Caveat+Brush&family=Great+Vibes&family=Playfair+Display:ital,wght@0,500;0,700;0,800;1,500;1,700;1,800",
  hi: "Tiro+Devanagari+Hindi:ital@0;1&family=Noto+Serif+Devanagari:wght@500;700",
  ur: "",
};
const gf = (q) => "https://fonts.googleapis.com/css2?family=" + q + "&display=swap";
const scriptKey = (lang) => (lang === "hi" || lang === "ur" ? lang : "latin");
export const fontHref = (lang) => gf(FONT_CSS[scriptKey(lang)]);
export const fontDecoHref = (lang) => { const q = FONT_DECO[scriptKey(lang)]; return q ? gf(q) : ""; };
export function loadFonts(lang) {
  const k = scriptKey(lang);
  addHeadTag("link", "pm-fonts-" + k, { rel: "stylesheet", href: fontHref(lang) });
  const d = fontDecoHref(lang);
  if (d) addHeadTag("link", "pm-fonts-deco-" + k, { rel: "stylesheet", href: d });
}
// Tiny inline script for the server layout: adds the font stylesheets WITHOUT blocking the first paint
// (a normal <link rel=stylesheet> in <head> stops the page from showing anything until Google Fonts answers).
export function fontBootScript(lang) {
  const crit = [["pm-fonts-latin", fontHref("en")]];
  const deco = [["pm-fonts-deco-latin", fontDecoHref("en")]];
  if (scriptKey(lang) !== "latin") { crit.push(["pm-fonts-" + scriptKey(lang), fontHref(lang)]); const d = fontDecoHref(lang); if (d) deco.push(["pm-fonts-deco-" + scriptKey(lang), d]); }
  return "(function(){var d=document;function a(i,u){if(d.getElementById(i))return;var l=d.createElement('link');l.id=i;l.rel='stylesheet';l.href=u;d.head.appendChild(l)}"
    + "var c=" + JSON.stringify(crit) + ",x=" + JSON.stringify(deco) + ";c.forEach(function(e){a(e[0],e[1])});"
    + "function m(){x.forEach(function(e){a(e[0],e[1])})}"
    + "function w(){if('requestIdleCallback' in window)requestIdleCallback(m,{timeout:3000});else setTimeout(m,1500)}"
    + "if(d.readyState==='complete')w();else addEventListener('load',w)})();";
}
export function ensureTag(tag, id, attrs) {
  let el = document.getElementById(id);
  if (!el) { el = document.createElement(tag); el.id = id; document.head.appendChild(el); }
  Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
  return el;
}
