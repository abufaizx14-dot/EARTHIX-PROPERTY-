// Website text the admin can change: the labels (T) and two-part headings (H) of the i18n files.
// Changes are stored in settings.textT / settings.textH and laid over the built-in text at render time. No database change needed.
import { H, T } from "@/lib/i18n";

export const TEXT_GROUPS = [
  ["Home hero", ["heroPill", "heroSub", "heroLine", "tagline", "chipPrivate", "chipCommission", "chipVerified"]],
  ["Header and menu", ["navBuy", "navSell", "navRent", "navCategories", "navHow", "navContact", "login", "dashboard", "menu", "buyProperty", "sellProperty", "rentProperty", "bookMeeting"]],
  ["Section labels and subtitles", ["pillCats", "pillEco", "subEco", "pillWhy", "subWhy", "pillShow", "subShow", "pillHow", "subHow", "pillSafe", "subSafe", "pillAreas", "subAreas", "pillTools", "subTools", "pillRev", "subRev"]],
  ["Call to action and newsletter", ["ctaSub", "askWa", "wantSell", "wantRent", "enquire", "privateNote", "newsLine", "noSpam", "emailPh", "subscribe"]],
  ["Footer", ["footTag", "office", "signature"]],
  ["Property cards and messages", ["showcaseTag", "illustrative", "verified", "saved", "savedOk", "noResults", "perMonth", "perKatha", "viewAllCats", "browse", "open", "explore", "allBlocks", "allCats"]],
];
export const HEAD_LABEL = { hero: "Home: main heading", cats: "Categories heading", eco: "Ecosystem heading", why: "Why us heading", showcase: "Showcase heading", how: "How it works heading", safety: "Safety heading", areas: "Areas heading", tools: "Tools heading", reviews: "Reviews heading", news: "Newsletter heading", cta: "Call to action heading", req: "Request heading" };
// Human names for the keys that are not obvious.
export const KEY_LABEL = { heroPill: "Badge above the main heading", heroSub: "Paragraph under the main heading", heroLine: "Three-point line", tagline: "Short tagline", chipPrivate: "Trust box 1", chipCommission: "Trust box 2", chipVerified: "Trust box 3", footTag: "Footer sentence", ctaSub: "Call to action sentence", newsLine: "Newsletter sentence", noSpam: "Newsletter small print", askWa: "WhatsApp button", wantSell: "I want to sell", wantRent: "I want to rent", privateNote: "Privacy note", showcaseTag: "Tag on sample listings", illustrative: "Tag on illustrated images" };
export const keyLabel = (k) => KEY_LABEL[k] || k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

let baseT = null, baseH = null, sig = "";
const clone = (o) => JSON.parse(JSON.stringify(o));
const OFF = ["brand", "navHome"];   // follow the name saved in Admin > Brand, never overridden here

// Safe to call on every render: it only does work when the saved text changed. Returns a signature that changes with the text.
export function applyTexts(settings) {
  const tt = (settings && settings.textT) || null, hh = (settings && settings.textH) || null;
  const next = tt || hh ? JSON.stringify([tt, hh]) : "";
  if (next === sig) return sig;
  if (!baseT) { baseT = clone(T); baseH = clone(H); }
  Object.keys(baseT).forEach((k) => { T[k] = baseT[k].slice(); });
  Object.keys(baseH).forEach((k) => { H[k] = clone(baseH[k]); });
  if (tt) Object.keys(tt).forEach((k) => { if (T[k] && !OFF.includes(k) && Array.isArray(tt[k])) T[k] = tt[k].map((v, i) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 400) : baseT[k][i])); });
  if (hh) Object.keys(hh).forEach((k) => { if (H[k] && Array.isArray(hh[k])) H[k] = hh[k].map((pair, i) => (Array.isArray(pair) ? pair.map((v, j) => (typeof v === "string" && v.trim() ? v.slice(0, 200) : baseH[k][i][j])) : baseH[k][i])); });
  sig = next;
  return sig;
}
export const baseText = () => { if (!baseT) { baseT = clone(T); baseH = clone(H); } return { T: baseT, H: baseH }; };
