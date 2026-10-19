import { RouteClient } from "@/components/routes/RouteClient";
import { buildMetadata } from "@/lib/seo";
import { getPublicData } from "@/lib/data";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { settings } = await getPublicData();
  return buildMetadata({ name: "success-stories", lang: locale, settings: settings || {} });
}
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return (
    <>
      <RouteClient name="success-stories" parts={["success-stories"]} params={Object.fromEntries(Object.entries(sp || {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]))} />
    </>
  );
}
