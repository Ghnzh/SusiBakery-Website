"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { recallOrderWa } from "@/components/cart";
import { ChatIcon, CheckIcon } from "@/components/icons";
import { dateLong, dateTimeWIB, hhmm, rupiah } from "@/lib/format";
import { STATUS_LABEL, progressSteps, type OrderStatus } from "@/lib/status";
import { orderMessage, orderQuestionMessage, waLink } from "@/lib/wa";

type Order = {
  code: string;
  status: OrderStatus;
  customer_name: string;
  whatsapp: string;
  fulfillment: "pickup" | "delivery";
  address: string;
  zone_name: string | null;
  out_of_zone: boolean;
  delivery_date: string;
  slot_label: string;
  slot_start: string;
  slot_end: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  note: string;
  card_message: string;
  created_at: string;
  paid_at: string | null;
  cancel_reason: string;
  items: { id: number; product_name: string; variant_label: string; unit_price: number; qty: number; line_total: number; photo_url: string }[];
};

function leadText(o: Order): string {
  switch (o.status) {
    case "dibatalkan":
      return o.cancel_reason || "Pesanan ini sudah dibatalkan.";
    case "menunggu_ongkir":
      return "Pesananmu sudah tercatat. Kirim pesanan ini ke WhatsApp Bu Susi, nanti ongkir ke alamatmu dan cara bayarnya dikabarkan di sana.";
    case "menunggu_konfirmasi":
      return "Pesananmu sudah tercatat. Kirim pesanan ini ke WhatsApp Bu Susi untuk konfirmasi dan pembayaran. Kue mulai dibuat setelah Bu Susi mengonfirmasinya.";
    case "siap":
      return o.fulfillment === "pickup" ? "Pesananmu sudah siap diambil." : "Pesananmu sedang diantar.";
    case "diproses":
      return "Kue pesananmu sedang dibuat Bu Susi.";
    case "selesai":
      return "Pesanan selesai. Terima kasih sudah memesan di Susi Bakery!";
    default:
      return "Pesananmu sudah dikonfirmasi Bu Susi dan akan dibuat sesuai jadwal.";
  }
}

export function OrderView({
  code,
  shopWa,
  pickupAddress,
  siteUrl,
}: {
  code: string;
  shopWa: string;
  pickupAddress: string;
  siteUrl: string;
}) {
  const isNew = useSearchParams().get("baru") === "1";
  const [waInput, setWaInput] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (number: string) => {
      setLoading(true);
      setError("");
      const r = await fetch(`/api/orders/${encodeURIComponent(code)}?wa=${encodeURIComponent(number)}`, { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (r.ok) setOrder(d.order);
      else {
        setOrder(null);
        setError(d.error ?? "Pesanan tidak ditemukan.");
      }
      setLoading(false);
    },
    [code]
  );

  useEffect(() => {
    const known = recallOrderWa(code) ?? sessionStorage.getItem(`sb_wa_${code}`);
    if (known) load(known);
    else setLoading(false);
  }, [code, load]);

  if (loading) return <div className="container-x py-24 text-center text-muted">Memuat pesanan…</div>;

  if (!order)
    return (
      <div className="container-x max-w-[520px] py-16">
        <h1 className="font-serif text-[44px] leading-tight">Pesanan {code}</h1>
        <p className="mt-2 text-[15px] text-muted">Masukkan nomor WhatsApp yang dipakai saat memesan untuk melihat detail pesanan.</p>
        <form
          className="card mt-6 grid gap-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            load(waInput.trim());
          }}
        >
          <label>
            <span className="label">Nomor WhatsApp</span>
            <input className="field" value={waInput} onChange={(e) => setWaInput(e.target.value)} inputMode="tel" placeholder="0812-3456-7890" required />
          </label>
          {error && <p className="text-[13px] text-red-700" role="alert">{error}</p>}
          <button className="btn-primary" type="submit">Lihat pesanan</button>
        </form>
      </div>
    );

  const cancelled = order.status === "dibatalkan";
  const waiting = order.status === "menunggu_ongkir" || order.status === "menunggu_konfirmasi";
  const steps = progressSteps(order.status);
  const origin = siteUrl || (typeof window !== "undefined" ? window.location.origin : "");
  const msg = waiting ? orderMessage(order, origin) : orderQuestionMessage(order, origin);
  const firstName = order.customer_name.split(" ")[0];
  const payNext = [
    "Kirim pesanan ke WhatsApp Bu Susi lewat tombol di atas.",
    `Bu Susi membalas dengan ${order.status === "menunggu_ongkir" ? "ongkir dan " : ""}cara pembayarannya.`,
    "Kue mulai dibuat setelah pesanan dikonfirmasi.",
  ];

  return (
    <div className="container-x flex max-w-[1040px] flex-col items-center gap-7 py-12 text-center sm:py-16">
      <span className={`grid size-28 place-items-center rounded-full ${cancelled ? "bg-red-50" : "bg-blush"}`}>
        <span className={`grid size-[70px] place-items-center rounded-full text-white shadow-float ${cancelled ? "bg-red-600" : "bg-brand"}`}>
          {cancelled ? <span className="text-3xl">×</span> : <CheckIcon className="size-9" />}
        </span>
      </span>
      <span className="eyebrow">Pesanan #{order.code} · {STATUS_LABEL[order.status]}</span>
      <h1 className="font-serif text-[44px] leading-tight sm:text-[72px]">
        {cancelled ? "Pesanan dibatalkan" : isNew ? <>Terima kasih, <em className="text-brand">{firstName}!</em></> : <>Halo, <em className="text-brand">{firstName}</em></>}
      </h1>
      <p className="max-w-[680px] text-[16px] leading-relaxed text-muted sm:text-[17px]">{leadText(order)}</p>

      {!cancelled && (
        <a href={waLink(shopWa, msg)} target="_blank" rel="noopener" className={waiting ? "btn-primary" : "btn-secondary"}>
          <ChatIcon className="size-[18px]" /> {waiting ? "Kirim pesanan ke WhatsApp Bu Susi" : "Chat Bu Susi di WhatsApp"}
        </a>
      )}

      <div className="grid w-full gap-5 text-left md:grid-cols-[1fr_360px]">
        {waiting && (
          <section className="card flex flex-col gap-4 p-6 sm:p-8" aria-labelledby="bayar">
            <h2 id="bayar" className="text-[14px] font-medium text-muted">Pembayaran lewat WhatsApp</h2>
            <p className="font-serif text-[48px] leading-none">{rupiah(order.total)}</p>
            {order.status === "menunggu_ongkir" && <p className="-mt-2 text-[13px] text-muted">Belum termasuk ongkir.</p>}
            <ol className="grid gap-3 text-[15px]">
              {payNext.map((t, i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blush text-[13px] font-semibold text-brand" aria-hidden>{i + 1}</span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
            <p className="rounded-[10px] bg-cream px-4 py-3 text-[13px] text-muted">Pembayaran hanya diatur di chat WhatsApp dengan Bu Susi. Situs ini tidak menerima pembayaran.</p>
          </section>
        )}

        <section className={`card flex flex-col p-6 sm:p-8 ${waiting ? "" : "md:col-span-2"}`} aria-labelledby="status">
          <h2 id="status" className="font-serif text-[28px]">Status pesanan</h2>
          {cancelled ? (
            <p className="mt-3 text-[15px] text-muted">Dibatalkan. Hubungi Bu Susi jika ini keliru.</p>
          ) : (
            <ol className="mt-2">
              {steps.map((s) => (
                <li key={s.label} className="flex items-center gap-3.5 pt-4">
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full ${s.state === "done" ? "bg-brand text-white" : s.state === "now" ? "border-2 border-brand bg-blush" : "border border-line bg-white"}`}
                    aria-hidden
                  >
                    {s.state === "done" && <CheckIcon className="size-3.5" />}
                  </span>
                  <span className={`text-[15px] ${s.state === "todo" ? "text-muted" : "font-semibold"}`}>
                    {s.label}
                    <span className="sr-only"> — {s.state === "done" ? "selesai" : s.state === "now" ? "sedang berjalan" : "belum"}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="w-full rounded-[14px] bg-cream p-6 text-left sm:p-8" aria-labelledby="detail">
        <h2 id="detail" className="sr-only">Detail pesanan</h2>
        <div className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
          <ul className="flex flex-col gap-3">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-full border-[3px] border-white bg-tile">
                  {i.photo_url && <Image src={i.photo_url} alt="" fill sizes="56px" className="object-cover" />}
                </div>
                <span className="flex-1 text-[15px]">
                  {i.qty}× {i.product_name}
                  {i.variant_label !== "Satuan" ? ` (${i.variant_label})` : ""}
                </span>
                <span className="text-[14px] font-medium">{rupiah(i.line_total)}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-line pt-3 text-[14px] text-muted"><span>Subtotal</span><span>{rupiah(order.subtotal)}</span></li>
            <li className="flex justify-between text-[14px] text-muted">
              <span>Ongkir</span>
              <span>{order.fulfillment === "pickup" ? "Gratis" : order.status === "menunggu_ongkir" ? "Menunggu konfirmasi" : rupiah(order.delivery_fee)}</span>
            </li>
            <li className="flex justify-between font-semibold"><span>Total</span><span>{rupiah(order.total)}</span></li>
          </ul>
          <dl className="grid content-start gap-4 text-[14px]">
            <div><dt className="text-muted">{order.fulfillment === "pickup" ? "Ambil sendiri" : "Diantar"}</dt><dd className="font-medium">{dateLong(order.delivery_date)} · {order.slot_label} {hhmm(order.slot_start)}–{hhmm(order.slot_end)}</dd></div>
            {order.fulfillment === "pickup" && <div><dt className="text-muted">Alamat ambil</dt><dd className="font-medium">{pickupAddress || "Dikabarkan Bu Susi lewat WhatsApp"}</dd></div>}
            {order.fulfillment === "delivery" && <div><dt className="text-muted">Alamat</dt><dd className="font-medium">{order.address}{order.zone_name ? ` · ${order.zone_name}` : ""}</dd></div>}
            {(!cancelled || order.paid_at) && (
              <div><dt className="text-muted">Pembayaran</dt><dd className="font-medium">{order.paid_at ? `Lunas · ${dateTimeWIB(order.paid_at)}` : "Belum lunas · diatur lewat WhatsApp"}</dd></div>
            )}
            {order.card_message && <div><dt className="text-muted">Kartu ucapan</dt><dd className="font-medium">“{order.card_message}”</dd></div>}
            {order.note && <div><dt className="text-muted">Catatan</dt><dd className="font-medium">{order.note}</dd></div>}
            <div><dt className="text-muted">Dipesan</dt><dd className="font-medium">{dateTimeWIB(order.created_at)}</dd></div>
          </dl>
        </div>
      </section>

      <Link href="/menu" className="btn-secondary">Kembali ke menu</Link>
    </div>
  );
}
