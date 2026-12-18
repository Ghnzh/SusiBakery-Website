import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicSiteUrl() ?? "http://localhost:3000";
  return ["", "/menu", "/menu?kategori=kue-kering", "/menu?kategori=kue-basah", "/menu?kategori=hampers", "/cara-pesan"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "weekly",
    priority: p === "" ? 1 : 0.7,
  }));
}
