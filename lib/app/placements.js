// Placements: the admin decides which properties appear where on the website, as a grid or a slider, in one of three sizes.
// Stored inside settings.placements (the existing "settings" JSON), so no database change is needed.

export const PL_PAGES = [
  ["home", "Home"], ["buy", "Buy / Browse"], ["property", "Property detail"], ["rent", "Rent"], ["sell", "Sell"], ["buy-request", "Buy request"],
  ["categories", "Categories"], ["about", "About"], ["how-it-works", "How it works"], ["contact", "Contact"], ["faq", "FAQ"], ["tools", "Tools"],
  ["safety", "Safety"], ["success-stories", "Success stories"], ["saved", "Saved"],
];
export const PL_SLOTS = [
  ["top", "Top of the page"], ["bottom", "Bottom of the page"],
  ["home:after-categories", "Home: after Categories"], ["home:after-showcase", "Home: after Showcase"], ["home:after-reviews", "Home: after Reviews"],
];
export const PL_LAYOUTS = [["grid", "Grid"], ["slider", "Slider"]];
export const PL_SIZES = [["s", "Small"], ["m", "Medium"], ["l", "Large"]];
export const PL_SOURCES = [["pick", "I choose"], ["latest", "Latest added"], ["featured", "Featured ones"]];

export function blankPlacement() {
  return { id: "pl" + Date.now().toString(36), on: true, title: "", pages: ["home"], slot: "top", layout: "slider", size: "m", source: "pick", ids: [], count: 6 };
}

export function cleanPlacement(x) {
  const pages = (Array.isArray(x.pages) ? x.pages : []).filter((p) => PL_PAGES.some((q) => q[0] === p));
  const slot = PL_SLOTS.some((q) => q[0] === x.slot) ? x.slot : "top";
  return {
    id: String(x.id || "pl" + Date.now().toString(36)), on: x.on !== false, title: String(x.title || "").slice(0, 80),
    pages: slot.indexOf("home:") === 0 ? ["home"] : pages,
    slot, layout: x.layout === "grid" ? "grid" : "slider", size: ["s", "m", "l"].includes(x.size) ? x.size : "m",
    source: ["pick", "latest", "featured"].includes(x.source) ? x.source : "pick",
    ids: (Array.isArray(x.ids) ? x.ids : []).map(String).slice(0, 40), count: Math.min(12, Math.max(2, Number(x.count) || 6)),
  };
}

export function placementsOf(settings) { return (Array.isArray(settings && settings.placements) ? settings.placements : []).map(cleanPlacement); }

// The properties a placement shows, in order. Hidden or deleted ones are skipped, so a removed property never leaves a hole.
export function placementItems(pl, all) {
  const list = all.filter((p) => p.visible !== false);
  if (pl.source === "latest") return list.slice().reverse().slice(0, pl.count); // new properties are added at the end
  if (pl.source === "featured") return list.filter((p) => p.featured).slice(0, pl.count);
  return pl.ids.map((id) => list.find((p) => String(p.id) === id)).filter(Boolean);
}

export function placementsFor(settings, page, slot) {
  return placementsOf(settings).filter((p) => p.on && p.slot === slot && p.pages.includes(page));
}

export function describePlacement(pl) {
  const pg = pl.slot.indexOf("home:") === 0 ? "Home" : pl.pages.map((k) => (PL_PAGES.find((q) => q[0] === k) || [k, k])[1]).join(", ") || "No page chosen";
  const sl = (PL_SLOTS.find((q) => q[0] === pl.slot) || ["", ""])[1].replace("Home: ", "");
  return pg + " · " + sl + " · " + (pl.layout === "grid" ? "Grid" : "Slider") + " · " + (PL_SIZES.find((q) => q[0] === pl.size) || ["", "Medium"])[1];
}
