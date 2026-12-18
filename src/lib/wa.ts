import { dateLong, hhmm, rupiah } from "./format";

export function waLink(number: string, text?: string): string {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

type OrderForMessage = {
  code: string;
  customer_name: string;
  fulfillment: "pickup" | "delivery";
  address: string;
  delivery_date: string;
  slot_label: string;
  slot_start: string;
  slot_end: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  out_of_zone: boolean;
  items: { product_name: string; variant_label: string; qty: number; line_total: number }[];
};

/** Message the customer sends to Bu Susi after ordering; it ends by asking how to pay. At most 2,000 characters. */
export function orderMessage(o: OrderForMessage, siteUrl: string): string {
  const lines = o.items.map(
    (i) => `• ${i.qty}× ${i.product_name}${i.variant_label !== "Satuan" ? ` (${i.variant_label})` : ""}: ${rupiah(i.line_total)}`
  );
  const shown = lines.slice(0, 25);
  if (lines.length > 25) shown.push(`• …dan ${lines.length - 25} item lain`);
  const parts = [
    `Halo Bu Susi, saya ${o.customer_name} mau konfirmasi pesanan *${o.code}*:`,
    "",
    ...shown,
    "",
    `Subtotal: ${rupiah(o.subtotal)}`,
    o.out_of_zone ? "Ongkir: menunggu konfirmasi" : `Ongkir: ${rupiah(o.delivery_fee)}`,
    `*Total: ${rupiah(o.total)}*`,
    "",
    `${o.fulfillment === "pickup" ? "Ambil sendiri" : "Diantar"}: ${dateLong(o.delivery_date)}, ${o.slot_label} ${hhmm(o.slot_start)}–${hhmm(o.slot_end)}`,
    o.fulfillment === "delivery" ? `Alamat: ${o.address}` : "",
    "",
    "Mohon info cara pembayarannya ya, terima kasih.",
    `Detail: ${siteUrl}/pesanan/${o.code}`,
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === ""));
  return parts.join("\n").slice(0, 2000);
}

/** Message about an order Bu Susi has already confirmed. */
export function orderQuestionMessage(o: Pick<OrderForMessage, "code" | "customer_name">, siteUrl: string): string {
  return `Halo Bu Susi, saya ${o.customer_name}, mau tanya soal pesanan *${o.code}*.\nDetail: ${siteUrl}/pesanan/${o.code}`;
}
