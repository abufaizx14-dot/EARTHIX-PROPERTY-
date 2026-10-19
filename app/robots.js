import { SITE_URL } from "@/lib/seo";
export default function robots() {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/en/admin", "/hi/admin", "/ur/admin", "/en/dashboard", "/hi/dashboard", "/ur/dashboard"] }], sitemap: SITE_URL + "/sitemap.xml", host: SITE_URL };
}
