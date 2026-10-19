import { notFound } from "next/navigation";
import { RouteClient } from "@/components/routes/RouteClient";
import { buildMetadata, propertyLd } from "@/lib/seo";
import { getPropertyBySlug, getPublicData } from "@/lib/data";

export async function generateMetadata({ params }) {
  const { locale, slug } = await params;
  const property = await getPropertyBySlug(slug);
  const { settings } = await getPublicData();
  if (!property) return { title: "Not found", robots: { index: false } };
  return buildMetadata({ name: "property", lang: locale, settings: settings || {}, property, slug, imageUrl: (property.image_url || property.image || "") || undefined });
}
export default async function Page({ params }) {
  const { locale, slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(propertyLd({ property, lang: locale, imageUrl: property.image_url || undefined })) }} />
      <RouteClient name="property" parts={["property", slug]} slug={slug} />
    </>
  );
}
