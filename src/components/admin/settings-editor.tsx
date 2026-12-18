"use client";

import { useState } from "react";
import { phoneDisplay } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import { api } from "./api";

export function SettingsEditor({ initial }: { initial: Settings }) {
  const [s, setS] = useState<Settings>({
    ...initial,
    shop: {
      ...initial.shop,
      order_whatsapp: phoneDisplay(initial.shop.order_whatsapp),
      whatsapp_numbers: initial.shop.whatsapp_numbers.map(phoneDisplay),
    },
  });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const shop = (patch: Partial<Settings["shop"]>) => setS((x) => ({ ...x, shop: { ...x.shop, ...patch } }));
  const ordering = (patch: Partial<Settings["ordering"]>) => setS((x) => ({ ...x, ordering: { ...x.ordering, ...patch } }));

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      await api("/api/admin/settings", "PUT", {
        ...s,
        shop: { ...s.shop, whatsapp_numbers: s.shop.whatsapp_numbers.filter((n) => n.trim()) },
      });
      setMsg("Tersimpan");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card grid gap-3 p-5">
        <h2 className="font-semibold">Toko</h2>
        <label><span className="label">Nama toko</span><input className="field" value={s.shop.name} onChange={(e) => shop({ name: e.target.value })} /></label>
        <label><span className="label">Nomor WhatsApp penerima pesanan &amp; pembayaran</span><input className="field" inputMode="tel" value={s.shop.order_whatsapp} onChange={(e) => shop({ order_whatsapp: e.target.value })} /></label>
        <label>
          <span className="label">Nomor WhatsApp lain (dipisah koma)</span>
          <input className="field" value={s.shop.whatsapp_numbers.join(", ")} onChange={(e) => shop({ whatsapp_numbers: e.target.value.split(",").map((x) => x.trim()) })} />
        </label>
        <label><span className="label">Instagram (tanpa @)</span><input className="field" value={s.shop.instagram} onChange={(e) => shop({ instagram: e.target.value })} /></label>
        <label><span className="label">Alamat ambil sendiri</span><textarea className="field" rows={2} value={s.shop.address} onChange={(e) => shop({ address: e.target.value })} placeholder="Belum diisi" /></label>
        <label><span className="label">Jam buka</span><input className="field" value={s.shop.hours} onChange={(e) => shop({ hours: e.target.value })} placeholder="Misalnya: setiap hari 07.00–17.00" /></label>
      </section>

      <section className="card grid content-start gap-3 p-5">
        <h2 className="font-semibold">Pemesanan</h2>
        <label><span className="label">Batas pesan harian (WIB)</span><input className="field" type="time" value={s.ordering.cutoff_time} onChange={(e) => ordering({ cutoff_time: e.target.value })} /></label>
        <label><span className="label">Bisa pesan untuk berapa hari ke depan</span><input className="field" type="number" min={1} max={60} value={s.ordering.booking_days} onChange={(e) => ordering({ booking_days: Number(e.target.value) || 14 })} /></label>
        <label className="mt-2 flex items-center gap-2 rounded-2xl bg-blush p-3 text-[15px] font-medium">
          <input type="checkbox" checked={s.season.hampers_open} onChange={(e) => setS((x) => ({ ...x, season: { hampers_open: e.target.checked } }))} /> Musim hampers dibuka (Paket A–D tampil di toko)
        </label>
      </section>

      <div className="flex items-center gap-3 lg:col-span-2">
        <button type="button" className="btn-primary" disabled={busy} onClick={save}>{busy ? "Menyimpan…" : "Simpan pengaturan"}</button>
        {msg && <span className="text-[14px] text-brand" role="status">{msg}</span>}
      </div>
    </div>
  );
}
