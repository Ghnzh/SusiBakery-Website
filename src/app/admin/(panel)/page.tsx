import Link from "next/link";
import { dateParts, rupiah } from "@/lib/format";
import { listOrders, statusCounts } from "@/lib/orders";
import { STATUS_LABEL, STATUS_TONE, WAITING_STATUSES, type OrderStatus } from "@/lib/status";
import { addDays, nowWIB } from "@/lib/time";

const FILTERS = [
  { key: "perlu_tindakan", label: "Perlu tindakan" },
  { key: "aktif", label: "Aktif" },
  { key: "belum_lunas", label: "Belum lunas" },
  { key: "diproses", label: "Sedang dibuat" },
  { key: "selesai", label: "Selesai" },
  { key: "dibatalkan", label: "Dibatalkan" },
  { key: "semua", label: "Semua" },
];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; date?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = sp.status ?? "aktif";
  const [orders, { byStatus: counts, unpaid }] = await Promise.all([listOrders({ status, date: sp.date, q: sp.q }), statusCounts()]);
  const action = WAITING_STATUSES.reduce((a, s) => a + (counts[s] ?? 0), 0);
  const active = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const today = nowWIB().date;
  const qs = (o: Record<string, string | undefined>) =>
    "?" + new URLSearchParams(Object.entries({ status, date: sp.date, q: sp.q, ...o }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[40px] leading-tight">Pesanan</h1>
          <p className="text-[14px] text-muted">{action > 0 ? `${action} pesanan perlu tindakan` : "Tidak ada yang perlu tindakan"} · {active} aktif</p>
        </div>
        <form className="flex flex-wrap gap-2" action="/admin">
          <input type="hidden" name="status" value={status} />
          <input className="field !w-auto !py-2.5" type="date" name="date" defaultValue={sp.date ?? ""} aria-label="Tanggal ambil/antar" />
          <input className="field !w-48 !py-2.5" name="q" defaultValue={sp.q ?? ""} placeholder="Cari kode / nama / WA" aria-label="Cari" />
          <button className="btn-primary !min-h-0 !py-2.5">Cari</button>
        </form>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const n = f.key === "perlu_tindakan" ? action : f.key === "aktif" ? active : f.key === "belum_lunas" ? unpaid : counts[f.key as OrderStatus];
          return (
            <Link key={f.key} href={`/admin${qs({ status: f.key })}`} className={`shrink-0 rounded-full px-4 py-2 text-[14px] ${status === f.key ? "bg-ink font-semibold text-white" : "border border-line bg-white"}`}>
              {f.label}
              {n ? <span className={`ml-1.5 rounded-full px-1.5 text-[12px] ${status === f.key ? "bg-white/20" : "bg-cream"}`}>{n}</span> : null}
            </Link>
          );
        })}
      </div>
      <div className="flex gap-2 text-[13px]">
        <Link href={`/admin${qs({ date: today })}`} className="rounded-full border border-line bg-white px-3 py-1.5">Hari ini</Link>
        <Link href={`/admin${qs({ date: addDays(today, 1) })}`} className="rounded-full border border-line bg-white px-3 py-1.5">Besok</Link>
        {sp.date && <Link href={`/admin${qs({ date: undefined })}`} className="rounded-full px-3 py-1.5 text-brand">Semua tanggal ×</Link>}
      </div>

      {orders.length === 0 ? (
        <p className="card p-8 text-center text-muted">Belum ada pesanan di sini.</p>
      ) : (
        <ul className="grid gap-3">
          {orders.map((o) => {
            const d = dateParts(o.delivery_date);
            return (
              <li key={o.id}>
                <Link href={`/admin/pesanan/${o.id}`} className="card flex flex-col gap-3 p-4 hover:border-brand sm:flex-row sm:items-center sm:gap-5">
                  <div className="flex shrink-0 items-center gap-3 sm:w-[120px] sm:flex-col sm:items-start sm:gap-0">
                    <span className="text-[12px] text-muted">{d.day}</span>
                    <span className="font-serif text-[24px] leading-tight">{d.date}</span>
                    <span className="text-[12px] text-muted">{o.slot_label} · {o.fulfillment === "pickup" ? "Ambil" : "Antar"}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="text-[15px]">{o.customer_name}</b>
                      <span className="text-[12px] text-muted">{o.code}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${STATUS_TONE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                    </div>
                    <p className="mt-1 truncate text-[14px] text-muted">{o.item_summary}</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-0">
                    <span className="font-semibold">{rupiah(o.total)}</span>
                    {o.is_paid ? (
                      <span className="text-[12px] font-medium text-emerald-700">Lunas</span>
                    ) : (
                      o.status !== "selesai" && o.status !== "dibatalkan" && <span className="text-[12px] text-muted">Belum lunas</span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
