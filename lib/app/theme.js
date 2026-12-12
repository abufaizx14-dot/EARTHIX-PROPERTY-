// ---------- WEBSITE COLOUR THEMES: hue, strength and depth drive every colour on the site (set in Admin > Settings) ----------
const DEFAULT_THEME = { id: "saffron", hue: 25, sat: 1, lum: 1 };

const THEMES = [
  { id: "saffron", name: "Saffron (default)", hue: 25, sat: 1, lum: 1 },
  { id: "green", name: "Dark Green", hue: 150, sat: 0.78, lum: 0.74 },
  { id: "blue", name: "Dark Blue", hue: 214, sat: 0.85, lum: 0.82 },
  { id: "purple", name: "Dark Purple", hue: 272, sat: 0.62, lum: 0.84 },
  { id: "teal", name: "Teal", hue: 180, sat: 0.82, lum: 0.72 },
  { id: "maroon", name: "Maroon", hue: 348, sat: 0.78, lum: 0.8 },
  { id: "rose", name: "Rose", hue: 328, sat: 0.72, lum: 0.92 },
  { id: "charcoal", name: "Charcoal", hue: 215, sat: 0.1, lum: 0.78 },
];

const clampN = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function themeClean(t) {
  const x = t && typeof t === "object" ? t : DEFAULT_THEME;
  const hue = ((Math.round(clampN(x.hue, -3600, 3600, 25)) % 360) + 360) % 360;
  return { id: typeof x.id === "string" ? x.id.replace(/[^\w-]/g, "").slice(0, 20) || "custom" : "custom", hue, sat: Math.round(clampN(x.sat, 0.05, 1, 1) * 100) / 100, lum: Math.round(clampN(x.lum, 0.5, 1.05, 1) * 100) / 100 };
}

const themeVars = (t) => { const c = themeClean(t); return { "--hue": String(c.hue), "--sat": String(c.sat), "--lum": String(c.lum) }; };

const themeColor = (t) => { const c = themeClean(t); return "hsl(" + c.hue + " " + Math.round(89 * c.sat) + "% " + Math.round(43 * c.lum) + "%)"; };

const themeSwatch = (t) => { const c = themeClean(t); return "linear-gradient(135deg,hsl(" + (c.hue - 4) + " " + Math.round(90 * c.sat) + "% " + Math.round(40 * c.lum) + "%),hsl(" + (c.hue + 6) + " " + Math.round(89 * c.sat) + "% " + Math.round(53 * c.lum) + "%))"; };

function applyTheme(t) {
  if (typeof document === "undefined") return;
  const root = document.documentElement, v = themeVars(t);
  Object.keys(v).forEach((k) => root.style.setProperty(k, v[k]));
  let m = document.querySelector('meta[name="theme-color"]');
  if (!m) { m = document.createElement("meta"); m.setAttribute("name", "theme-color"); document.head.appendChild(m); }
  m.setAttribute("content", themeColor(t));
}

export { DEFAULT_THEME, THEMES, applyTheme, themeClean, themeColor, themeSwatch, themeVars };
