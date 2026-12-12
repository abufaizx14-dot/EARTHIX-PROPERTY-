import { getServerSupabase } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/seo";
import { LOCALES } from "@/lib/i18n";

export const dynamic = "force-dynamic";
const STATIC = ["", "/properties", "/rent", "/contact", "/sell", "/buy-request", "/tools", "/faq", "/about", "/how-it-works", "/safety", "/categories", "/success-stories", "/legal"];

export default async function sitemap() {
  const alt = (path) => ({ languages: Object.fromEntries(LOCALES.map((l) => [l, SITE_URL + "/" + l + path])) });
  const entries = [];
  STATIC.forEach((p) => LOCALES.forEach((l) => entries.push({ url: SITE_URL + "/" + l + p, changeFrequency: p === "" || p === "/properties" ? "daily" : "monthly", priority: p === "" ? 1 : p === "/properties" ? 0.9 : 0.6, alternates: alt(p) })));
  try {
    const sb = await getServerSupabase();
    const { data } = await sb.from("properties").select("slug,updated_at").eq("visible", true);
    (data || []).forEach((r) => { if (!r.slug) return; LOCALES.forEach((l) => entries.push({ url: SITE_URL + "/" + l + "/property/" + r.slug, lastModified: r.updated_at ? new Date(r.updated_at) : undefined, changeFrequency: "weekly", priority: 0.8, alternates: alt("/property/" + r.slug) })); });
  } catch (e) { /* static pages are still listed */ }
  return entries;
}
