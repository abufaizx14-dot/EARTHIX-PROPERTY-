import { RouteClient } from "@/components/routes/RouteClient";
import { buildMetadata } from "@/lib/seo";
import { getPublicData } from "@/lib/data";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { settings } = await getPublicData();
  return buildMetadata({ name: "properties", lang: locale, settings: settings || {} });
}
// /properties and /properties/<category>; the old /buy URLs redirect here (see next.config.js)
export default async function Page({ params, searchParams }) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  return <RouteClient name="buy" parts={["buy", ...(slug || [])]} params={Object.fromEntries(Object.entries(sp || {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]))} />;
}
