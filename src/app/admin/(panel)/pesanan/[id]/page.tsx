import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/order-actions";
import { dateLong, dateTimeWIB, hhmm, phoneDisplay, rupiah } from "@/lib/format";
import { getOrderById } from "@/lib/orders";
import { publicSiteUrl } from "@/lib/site";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/status";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const o = await getOrderById(id);
  if (!o) notFound();
  // Resolved on the server so the order link in WhatsApp messages is the same in server and browser renders
  const h = await headers();
  const siteUrl = publicSiteUrl() ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin" className="text-[14px] font-medium text-brand">← Semua pesanan</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-[38px] leading-tight">{o.customer_name}</h1>
        <span className={`rounded-full px-3 py-1 text-[13px] font-medium ${STATUS_TONE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
      </div>
      <p className="-mt-3 text-[14px] text-muted">{o.code} · dipesan {dateTimeWIB(o.created_at)}</p>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-5">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Isi pesanan</h2>
            <ul className="divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 py-2.5 text-[15px]">
                  <span><b>{i.qty}×</b> {i.product_name}{i.variant_label !== "Satuan" ? ` (${i.variant_label})` : ""}</span>
                  <span className="shrink-0">{rupiah(i.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 grid gap-1 border-t border-line pt-3 text-[14px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{rupiah(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Ongkir{o.zone_name ? ` · ${o.zone_name}` : o.out_of_zone ? " · di luar zona" : ""}</dt><dd>{o.fulfillment === "pickup" ? "—" : rupiah(o.delivery_fee)}</dd></div>
              <div className="flex justify-between text-[16px] font-semibold"><dt>Total</dt><dd>{rupiah(o.total)}</dd></div>
            </dl>
          </section>

          <section className="card grid gap-4 p-5 text-[15px] sm:grid-cols-2">
            <div><p className="text-[13px] text-muted">{o.fulfillment === "pickup" ? "Ambil sendiri" : "Diantar"}</p><p className="font-medium">{dateLong(o.delivery_date)}<br />{o.slot_label} {hhmm(o.slot_start)}–{hhmm(o.slot_end)}</p></div>
            <div><p className="text-[13px] text-muted">Pembayaran (lewat WhatsApp)</p><p className="font-medium">{o.paid_at ? `Lunas · ${dateTimeWIB(o.paid_at)}` : "Belum lunas"}</p></div>
            <div><p className="text-[13px] text-muted">WhatsApp</p><p className="font-medium">{phoneDisplay(o.whatsapp)}</p></div>
            {o.fulfillment === "delivery" && (
              <div>
                <p className="text-[13px] text-muted">Alamat</p>
                <p className="font-medium">{o.address}</p>
                <a className="text-[13px] font-medium text-brand" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`} target="_blank" rel="noopener">Buka di Google Maps</a>
              </div>
            )}
            {o.card_message && <div className="sm:col-span-2"><p className="text-[13px] text-muted">Kartu ucapan</p><p className="font-medium">“{o.card_message}”</p></div>}
            {o.note && <div className="sm:col-span-2"><p className="text-[13px] text-muted">Catatan</p><p className="font-medium">{o.note}</p></div>}
            {o.cancel_reason && <div className="sm:col-span-2"><p className="text-[13px] text-muted">Alasan batal</p><p className="font-medium">{o.cancel_reason}</p></div>}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Riwayat</h2>
            <ol className="grid gap-2 text-[14px]">
              {o.events.map((e, i) => (
                <li key={i} className="flex flex-wrap gap-x-2">
                  <span className="text-muted">{dateTimeWIB(e.created_at)}</span>
                  <span className="font-medium">{e.from_status === e.to_status && e.note ? e.note : STATUS_LABEL[e.to_status]}</span>
                  <span className="text-muted">· {e.actor.replace("admin:", "")}{e.note && e.from_status !== e.to_status ? ` · ${e.note}` : ""}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <OrderActions
          siteUrl={siteUrl}
          order={{
            id: o.id,
            code: o.code,
            status: o.status,
            customerName: o.customer_name,
            whatsapp: o.whatsapp,
            total: o.total,
            subtotal: o.subtotal,
            paid: o.paid_at != null,
            fulfillment: o.fulfillment,
          }}
        />
      </div>
    </div>
  );
}
