import { notFound } from "next/navigation";
import { RouteClient } from "@/components/routes/RouteClient";
import { buildMetadata, propertyLd, breadcrumbLd } from "@/lib/seo";

// only a real https address can be used as a share / search image (an uploaded "data:" picture cannot)
const okImg = (u) => (typeof u === "string" && /^https:\/\//i.test(u) ? u : undefined);
import { getPropertyBySlug, getPublicData } from "@/lib/data";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const property = await getPropertyBySlug(slug);
  const { settings } = await getPublicData();
  if (!property) return { title: "Not found", robots: { index: false } };
  return buildMetadata({ name: "property", lang: locale, settings: settings || {}, property, slug, imageUrl: okImg(property.image_url) || okImg(property.image) });
}
export default async function Page({ params }) {
  const { locale, slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(propertyLd({ property, lang: locale, imageUrl: okImg(property.image_url) || okImg(property.image) })) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd({ property, lang: locale })) }} />
      <RouteClient name="property" parts={["property", slug]} slug={slug} />
    </>
  );
}
