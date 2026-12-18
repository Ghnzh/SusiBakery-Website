import type { Metadata } from "next";
import { getZones } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [zones, settings] = await Promise.all([getZones(), getSettings()]);
  return (
    <CheckoutForm zones={zones} cutoff={settings.ordering.cutoff_time} pickupAddress={settings.shop.address} />
  );
}
