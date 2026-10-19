import { RouteClient } from "@/components/routes/RouteClient";
import { buildMetadata } from "@/lib/seo";
import { getPublicData } from "@/lib/data";
import { faqLd } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { settings } = await getPublicData();
  return buildMetadata({ name: "faq", lang: locale, settings: settings || {} });
}
export default async function Page({ searchParams }) {
  const sp = await searchParams;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd()) }} />
      <RouteClient name="faq" parts={["faq"]} params={Object.fromEntries(Object.entries(sp || {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]))} />
    </>
  );
}
