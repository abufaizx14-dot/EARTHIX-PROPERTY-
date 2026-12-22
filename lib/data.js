import { publicProp } from "@/lib/app/sample";
import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getServerSupabase } from "@/lib/supabase/server";
import { catName, LANGS } from "@/lib/app/constants";

// Public data, read with the anon key under Row Level Security:
//   published properties, approved rent listings (through the contact-free view), reviews, site settings.
const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);
const titleEn = (t) => (Array.isArray(t) ? t[0] : t) || "";

export const mapProperty = (row) => ({ ...(row.data || {}), id: row.id, slug: row.slug || slugify(titleEn((row.data || {}).title)) + "-" + String(row.id).toLowerCase(), visible: true });

// Approved owner rent listings appear next to the other properties. Owner name and number are NOT part of the view.
export const mapRentListing = (r) => {
  const place = r.locality || r.block || "";
  const d = r.data || {};
  return {
    id: "rent-" + r.id, slug: "rent-" + slugify(catName(r.category, "en") + " " + place) + "-" + String(r.id).slice(0, 8),
    category: r.category, block: r.block || "", locality: place, area: r.area || null, unit: r.unit || "",
    price: Number(r.rent) || 0, verified: false, listingType: "rent", label: "Owner listing", visible: true,
    title: LANGS.map((l) => catName(r.category, l) + (place ? " · " + place : "")), details: d.details || undefined,
  };
};

async function fetchPublicData() {
  const out = { settings: null, locations: null, properties: [], reviews: [] };
  try {
    const sb = await getServerSupabase();
    const [site, props, revs, rent] = await Promise.all([
      sb.from("site_json").select("key,data"),
      sb.from("properties").select("id,slug,data").eq("visible", true).order("updated_at", { ascending: true }),
      sb.from("reviews").select("id,data").eq("visible", true).order("updated_at", { ascending: true }),
      sb.from("rent_listings_public").select("*"),
    ]);
    (site.data || []).forEach((r) => { if (r.key === "settings") out.settings = r.data; if (r.key === "locations") out.locations = r.data; });
    out.properties = (props.data || []).map(mapProperty).map(publicProp).concat((rent.data || []).map(mapRentListing));
    out.reviews = (revs.data || []).map((r) => r.data);
  } catch (e) { /* Supabase unreachable: render an empty catalogue instead of failing the page */ }
  return out;
}

// Only public rows are read (visible properties, approved rent listings, visible reviews, site settings), so one copy can be shared by every visitor.
// It is reused for 20 seconds: opening another page no longer waits for four database queries. Admin changes reach visitors within that time.
const TTL_MS = 20000;
const memo = { at: 0, data: null, pending: null };
export const getPublicData = cache(async () => {
  if (memo.data && Date.now() - memo.at < TTL_MS) return memo.data;
  // stale copy (up to 10 minutes old): answer at once and refresh in the background, so a visitor never waits for the database
  if (memo.data && Date.now() - memo.at < 600000) {
    if (!memo.pending) {
      memo.pending = fetchPublicData().then((d) => { if (d && (d.settings || d.properties.length)) { memo.data = d; memo.at = Date.now(); } memo.pending = null; return d; }, () => { memo.pending = null; return memo.data; });
      try { getCloudflareContext().ctx.waitUntil(memo.pending); } catch (e) { /* plain node: nothing to keep alive */ }
    }
    return memo.data;
  }
  if (!memo.pending) {
    memo.pending = fetchPublicData().then((d) => { if (d && (d.settings || d.properties.length)) { memo.data = d; memo.at = Date.now(); } memo.pending = null; return d; }, () => { memo.pending = null; return { settings: null, locations: null, properties: [], reviews: [] }; });
  }
  return memo.pending;
});

export async function getPropertyBySlug(slug) {
  const d = await getPublicData();
  return d.properties.find((p) => p.slug === slug || String(p.id) === slug) || null;
}
