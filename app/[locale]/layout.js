import "../globals.css";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import AppShell from "@/components/AppShell";
import { LOCALES } from "@/lib/i18n";
import { getPublicData } from "@/lib/data";
import { stripMedia } from "@/lib/mediaStrip";
import { fontHref, fontBootScript } from "@/lib/app/head";
import { localBusinessLd, websiteLd } from "@/lib/seo";
import { applyBrand } from "@/lib/app/constants";
import { themeColor, themeVars } from "@/lib/app/theme";

export const dynamic = "force-dynamic";
export function generateStaticParams() { return LOCALES.map((locale) => ({ locale })); }
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!LOCALES.includes(locale)) notFound();
  let initial = await getPublicData();
  // Admin pages fetch their own data in the browser: send only settings and locations so the server page stays small and fast.
  const hdrs = await headers();
  const isAdminRoute = hdrs.get("x-pm-admin") === "1";
  const nonce = hdrs.get("x-nonce") || undefined; // set by middleware.js for the Content-Security-Policy
  if (isAdminRoute) initial = { settings: initial.settings, locations: initial.locations };
  else initial = stripMedia(initial); // uploaded pictures leave the HTML and load as cached files (/api/media/...)
  if (initial.settings) applyBrand(initial.settings);
  return (
    <html lang={locale} dir="ltr" style={themeVars(initial.settings && initial.settings.theme)}>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Earthix Property" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content={"#ffffff"} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* fonts are added by this tiny script so they never block the first paint; the noscript link is the fallback */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: fontBootScript(locale) }} />
        <noscript><link rel="stylesheet" href={fontHref("en")} /></noscript>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessLd(initial.settings || {})) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd()) }} />
      </head>
      <body>
        <AppShell lang={locale} initial={initial}>{children}</AppShell>
      </body>
    </html>
  );
}
