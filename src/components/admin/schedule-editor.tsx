"use client";

import { useState } from "react";
import { api } from "./api";

type Zone = { id?: number; name: string; fee: number; is_active: boolean };
type Slot = { id?: number; label: string; start_time: string; end_time: string; cap: number | null; is_active: boolean };
type Closed = { date: string; reason: string };
type Cat = { id: number; name: string; lead_days: number };
type Data = { zones: Zone[]; slots: Slot[]; closed: Closed[]; categories: Cat[] };

export function ScheduleEditor({ initial }: { initial: Data }) {
  const [d, setD] = useState<Data>(initial);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const upd = <K extends keyof Data>(k: K, i: number, patch: Partial<Data[K][number]>) =>
    setD((s) => ({ ...s, [k]: (s[k] as Data[K][number][]).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      const res = await api<Data>("/api/admin/schedule", "PUT", {
        zones: d.zones.filter((z) => z.name.trim()),
        slots: d.slots.map((s) => ({ ...s, start_time: s.start_time.slice(0, 5), end_time: s.end_time.slice(0, 5) })),
        closed: d.closed.filter((c) => c.date),
        categories: d.categories.map((c) => ({ id: c.id, lead_days: c.lead_days })),
      });
      setD({
        ...res,
        slots: res.slots.map((s) => ({ ...s, start_time: s.start_time.slice(0, 5), end_time: s.end_time.slice(0, 5) })),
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
      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Zona pengiriman</h2>
        <p className="mb-3 text-[13px] text-muted">Contoh: nama kecamatan atau jarak, dengan ongkir tetap. Pembeli di luar zona menunggu ongkir dari admin.</p>
        <div className="grid gap-2">
          {d.zones.map((z, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input className="field !w-auto flex-1 !py-2" value={z.name} onChange={(e) => upd("zones", i, { name: e.target.value })} placeholder="Nama zona" aria-label="Nama zona" />
              <input className="field !w-28 !py-2" inputMode="numeric" value={z.fee} onChange={(e) => upd("zones", i, { fee: Number(e.target.value.replace(/\D/g, "")) || 0 })} aria-label="Ongkir" />
              <label className="inline-flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={z.is_active} onChange={(e) => upd("zones", i, { is_active: e.target.checked })} /> Aktif</label>
            </div>
          ))}
        </div>
        <button type="button" className="mt-3 text-[14px] font-medium text-brand" onClick={() => setD((s) => ({ ...s, zones: [...s.zones, { name: "", fee: 0, is_active: true }] }))}>+ Tambah zona</button>
      </section>

      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Jam ambil / antar</h2>
        <p className="mb-3 text-[13px] text-muted">Kuota = jumlah pesanan maksimal per jam per hari (kosong = tanpa batas).</p>
        <div className="grid gap-2">
          {d.slots.map((s, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input className="field !w-24 !py-2" value={s.label} onChange={(e) => upd("slots", i, { label: e.target.value })} aria-label="Nama jam" />
              <input className="field !w-auto !py-2" type="time" value={s.start_time.slice(0, 5)} onChange={(e) => upd("slots", i, { start_time: e.target.value })} aria-label="Mulai" />
              <input className="field !w-auto !py-2" type="time" value={s.end_time.slice(0, 5)} onChange={(e) => upd("slots", i, { end_time: e.target.value })} aria-label="Selesai" />
              <input className="field !w-20 !py-2" inputMode="numeric" value={s.cap ?? ""} placeholder="Kuota" onChange={(e) => upd("slots", i, { cap: e.target.value ? Number(e.target.value.replace(/\D/g, "")) || null : null })} aria-label="Kuota" />
              <label className="inline-flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={s.is_active} onChange={(e) => upd("slots", i, { is_active: e.target.checked })} /> Aktif</label>
            </div>
          ))}
        </div>
        <button type="button" className="mt-3 text-[14px] font-medium text-brand" onClick={() => setD((s) => ({ ...s, slots: [...s.slots, { label: "", start_time: "08:00", end_time: "10:00", cap: null, is_active: true }] }))}>+ Tambah jam</button>
      </section>

      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Batas waktu pesan</h2>
        <p className="mb-3 text-[13px] text-muted">H-berapa pesanan paling lambat masuk. Keranjang campuran memakai yang paling lama.</p>
        <div className="grid gap-2">
          {d.categories.map((c, i) => (
            <label key={c.id} className="flex items-center justify-between gap-3 text-[15px]">
              {c.name}
              <span className="flex items-center gap-2">H- <input className="field !w-20 !py-2" type="number" min={0} max={30} value={c.lead_days} onChange={(e) => upd("categories", i, { lead_days: Number(e.target.value) || 0 })} /></span>
            </label>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-1 font-semibold">Hari libur</h2>
        <p className="mb-3 text-[13px] text-muted">Tanggal ini tidak bisa dipilih pembeli (misalnya Idul Fitri).</p>
        <div className="grid gap-2">
          {d.closed.map((c, i) => (
            <div key={i} className="flex gap-2">
              <input className="field !w-auto !py-2" type="date" value={c.date} onChange={(e) => upd("closed", i, { date: e.target.value })} aria-label="Tanggal libur" />
              <input className="field flex-1 !py-2" value={c.reason} onChange={(e) => upd("closed", i, { reason: e.target.value })} placeholder="Alasan" aria-label="Alasan" />
              <button type="button" className="px-2 text-[13px] text-red-700" onClick={() => setD((s) => ({ ...s, closed: s.closed.filter((_, j) => j !== i) }))}>Hapus</button>
            </div>
          ))}
        </div>
        <button type="button" className="mt-3 text-[14px] font-medium text-brand" onClick={() => setD((s) => ({ ...s, closed: [...s.closed, { date: "", reason: "" }] }))}>+ Tambah hari libur</button>
      </section>

      <div className="flex items-center gap-3 lg:col-span-2">
        <button type="button" className="btn-primary" disabled={busy} onClick={save}>{busy ? "Menyimpan…" : "Simpan semua"}</button>
        {msg && <span className="text-[14px] text-brand" role="status">{msg}</span>}
      </div>
    </div>
  );
}
