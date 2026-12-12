import "../globals.css";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import { LOCALES } from "@/lib/i18n";
import { getPublicData } from "@/lib/data";
import { fontHref } from "@/lib/app/head";
import { localBusinessLd, websiteLd } from "@/lib/seo";
import { applyBrand } from "@/lib/app/constants";
import { themeColor, themeVars } from "@/lib/app/theme";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return LOCALES.map((locale) => ({ locale })); }
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!LOCALES.includes(locale)) notFound();
  const initial = await getPublicData();
  if (initial.settings) applyBrand(initial.settings);
  return (
    <html lang={locale} dir={locale === "ur" ? "rtl" : "ltr"} style={themeVars(initial.settings && initial.settings.theme)}>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Earthix" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content={themeColor(initial.settings && initial.settings.theme)} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={fontHref("en")} />
        {locale !== "en" && <link rel="stylesheet" href={fontHref(locale)} />}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessLd(initial.settings || {})) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd()) }} />
      </head>
      <body>
        <AppShell lang={locale} initial={initial}>{children}</AppShell>
      </body>
    </html>
  );
}
