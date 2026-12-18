"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { rupiah } from "@/lib/format";
import { ACTION_LABEL, ADMIN_TRANSITIONS, type OrderStatus } from "@/lib/status";
import { waLink } from "@/lib/wa";
import { api } from "./api";

type O = {
  id: number;
  code: string;
  status: OrderStatus;
  customerName: string;
  whatsapp: string;
  total: number;
  subtotal: number;
  paid: boolean;
  fulfillment: "pickup" | "delivery";
};

function customerMessage(o: O, siteUrl: string): string {
  const first = o.customerName.split(" ")[0];
  const link = `${siteUrl}/pesanan/${o.code}`;
  switch (o.status) {
    case "menunggu_konfirmasi":
      return `Halo ${first}, pesanan ${o.code} sudah kami terima 🙏 Totalnya ${rupiah(o.total)}${o.fulfillment === "delivery" ? " (sudah termasuk ongkir)" : ""}. Detail: ${link}`;
    case "dikonfirmasi":
    case "diproses":
      return `Halo ${first}, pesanan ${o.code} sudah kami konfirmasi${o.paid ? " dan pembayarannya sudah kami terima" : ""}. Terima kasih! Detail: ${link}`;
    case "siap":
      return o.fulfillment === "pickup"
        ? `Halo ${first}, pesanan ${o.code} sudah siap diambil. Ditunggu ya 🙏`
        : `Halo ${first}, pesanan ${o.code} sedang dalam perjalanan.`;
    default:
      return `Halo ${first}, terkait pesanan ${o.code}: ${link}`;
  }
}

export function OrderActions({ order, siteUrl }: { order: O; siteUrl: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fee, setFee] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const next = ADMIN_TRANSITIONS[order.status].filter((s) => s !== "dibatalkan");
  const canCancel = ADMIN_TRANSITIONS[order.status].includes("dibatalkan");

  async function run(body: unknown) {
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/orders/${order.id}`, "PATCH", body);
      setCancelling(false);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="card flex flex-col gap-4 p-5 lg:sticky lg:top-36">
      <h2 className="font-semibold">Tindakan</h2>

      {order.status === "menunggu_ongkir" && (
        <form
          className="flex flex-col gap-2 rounded-2xl bg-butter/60 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            run({ action: "fee", fee: Number(fee.replace(/\D/g, "")) });
          }}
        >
          <label className="text-[14px] font-medium" htmlFor="fee">Ongkir ke alamat ini (Rp)</label>
          <input id="fee" className="field" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="15000" required />
          <p className="text-[12px] text-muted">Total baru: {rupiah(order.subtotal + (Number(fee.replace(/\D/g, "")) || 0))}</p>
          <button className="btn-primary" disabled={busy}>Simpan ongkir</button>
        </form>
      )}

      {next.map((s) => (
        <button key={s} type="button" className="btn-primary" disabled={busy} onClick={() => run({ action: "status", to: s })}>
          {ACTION_LABEL[s] ?? s}
        </button>
      ))}

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-cream p-4">
        <div>
          <p className="text-[13px] text-muted">Pembayaran</p>
          <p className={`font-semibold ${order.paid ? "text-emerald-700" : ""}`}>{order.paid ? "Lunas" : "Belum lunas"}</p>
        </div>
        {order.status !== "dibatalkan" &&
          (order.paid ? (
            <button type="button" className="min-h-11 shrink-0 px-1 text-[13px] font-medium whitespace-nowrap text-muted underline" disabled={busy} onClick={() => run({ action: "paid", paid: false })}>
              Batalkan tanda lunas
            </button>
          ) : (
            <button type="button" className="btn-secondary shrink-0 !min-h-11 !px-4 !py-2" disabled={busy} onClick={() => run({ action: "paid", paid: true })}>
              Tandai lunas
            </button>
          ))}
      </div>

      <a href={waLink(order.whatsapp, customerMessage(order, siteUrl))} target="_blank" rel="noopener" className="btn-soft">
        Chat pembeli di WhatsApp
      </a>

      {canCancel && !cancelling && (
        <button type="button" className="text-[14px] font-medium text-red-700" onClick={() => setCancelling(true)}>
          Batalkan pesanan…
        </button>
      )}
      {cancelling && (
        <form
          className="flex flex-col gap-2 rounded-2xl bg-red-50 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            run({ action: "status", to: "dibatalkan", note: reason });
          }}
        >
          <label className="text-[14px] font-medium" htmlFor="reason">Alasan pembatalan</label>
          <input id="reason" className="field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Misalnya: pembeli membatalkan" required />
          <div className="flex gap-2">
            <button className="btn flex-1 bg-red-700 text-white" disabled={busy}>Ya, batalkan</button>
            <button type="button" className="btn-secondary flex-1" onClick={() => setCancelling(false)}>Tidak</button>
          </div>
        </form>
      )}
      {next.length === 0 && order.status !== "menunggu_ongkir" && !canCancel && <p className="text-[14px] text-muted">Tidak ada tindakan lagi untuk pesanan ini.</p>}
      {error && <p className="text-[13px] text-red-700" role="alert">{error}</p>}
    </aside>
  );
}
