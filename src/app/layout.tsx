import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/anton/400.css";
import "@fontsource/pinyon-script/400.css";
import "./globals.css";
import { publicSiteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = publicSiteUrl() ?? "http://localhost:3000";
  return {
  metadataBase: new URL(siteUrl),
  title: { default: "Susi Bakery · Kue rumahan Bu Susi", template: "%s · Susi Bakery" },
  description:
    "Kue rumahan Bu Susi: kue kering toples, kue basah dan gorengan untuk arisan atau acara kantor, serta hampers Lebaran. Pesan di web, lalu ambil sendiri atau minta diantar.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Susi Bakery",
    images: ["/images/products/nastar.webp"],
  },
  };
}

export const viewport: Viewport = { themeColor: "#F6F1E8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
