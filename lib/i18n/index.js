// Dictionaries live in en.json / hi.json / ur.json. They are merged here into the same shapes the UI has always used:
//   T[key] = [en, hi, ur]   H[id] = [[plain, highlight] x 3]   TR[english phrase] = [hi, ur]
import en from "./en.json";
import hi from "./hi.json";
import ur from "./ur.json";
import { BRAND, LANG_IDX, brandSwap } from "@/lib/app/constants";

export const LOCALES = ["en", "hi", "ur"];
export const T = {};
export const H = {};
export const TR = {};
const FILES = [en, hi, ur];
FILES.forEach((f, i) => {
  Object.keys(f.T || {}).forEach((k) => { (T[k] = T[k] || [])[i] = f.T[k]; });
  Object.keys(f.H || {}).forEach((k) => { (H[k] = H[k] || [])[i] = f.H[k]; });
});
Object.keys(hi.TR || {}).forEach((k) => { TR[k] = [hi.TR[k], (ur.TR || {})[k]]; });
T.navHome = BRAND; // live: follows the brand name saved in Admin > Brand
export const LANG_NOW = { v: "en" };

export const trEn = (str, lang) => {
  if (typeof str !== "string") return str;
  const li = LANG_IDX[lang] ?? 0;
  let x = TR[str], pre = "", post = "";
  if (!x) { const m = str.match(/^(\s*)([\s\S]*?)(\s*)$/); if (m && (m[1] || m[3])) { x = TR[m[2]]; pre = m[1]; post = m[3]; } }
  const r = x ? pre + (li === 1 ? x[0] : li === 2 ? x[1] : str.trim()) + post : str;
  return brandSwap(r, li);
};
export const tr = (str) => trEn(str, LANG_NOW.v);

// direction of the page being rendered (works on the server too, where there is no document)
export const isRtl = () => LANG_NOW.v === "ur";
