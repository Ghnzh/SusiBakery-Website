import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = publicSiteUrl() ?? "http://localhost:3000";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/checkout", "/pesanan"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
