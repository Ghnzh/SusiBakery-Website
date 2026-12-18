import type { Metadata } from "next";
import { Suspense } from "react";
import { getSettings } from "@/lib/settings";
import { publicSiteUrl } from "@/lib/site";
import { OrderView } from "./order-view";

export const metadata: Metadata = { title: "Status pesanan", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const settings = await getSettings();
  const siteUrl = publicSiteUrl() ?? "";
  return (
    <Suspense>
    <OrderView
      code={decodeURIComponent(code).toUpperCase()}
      shopWa={settings.shop.order_whatsapp}
      pickupAddress={settings.shop.address}
      siteUrl={siteUrl}
    />
    </Suspense>
  );
}
