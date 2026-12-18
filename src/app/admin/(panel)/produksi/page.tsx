import Link from "next/link";
import { PrintButton } from "@/components/admin/print-button";
import { dateLong } from "@/lib/format";
import { productionList } from "@/lib/orders";
import { addDays, nowWIB } from "@/lib/time";

export default async function ProductionPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const sp = await searchParams;
  const today = nowWIB().date;
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : addDays(today, 1);
  const { rows, hampers, orderCount } = await productionList(date);
  const byCat = rows.reduce<Record<string, typeof rows>>((acc, r) => {
    (acc[r.category] ||= []).push(r);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-5">
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[40px] leading-tight">Daftar produksi</h1>
          <p className="text-[14px] text-muted">Hanya pesanan yang sudah dikonfirmasi.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[["Hari ini", today], ["Besok", addDays(today, 1)], ["Lusa", addDays(today, 2)]].map(([l, d]) => (
            <Link key={d} href={`/admin/produksi?date=${d}`} className={`rounded-full px-4 py-2 text-[14px] ${d === date ? "bg-ink font-semibold text-white" : "border border-line bg-white"}`}>{l}</Link>
          ))}
          <form action="/admin/produksi">
            <input type="date" name="date" defaultValue={date} className="field !w-auto !py-2" aria-label="Tanggal" />
          </form>
          <PrintButton />
        </div>
      </div>

      <section className="card p-5 sm:p-7">
        <h2 className="font-serif text-[30px]">{dateLong(date)}</h2>
        <p className="text-[14px] text-muted">{orderCount} pesanan</p>
        {rows.length === 0 ? (
          <p className="mt-6 text-muted">Belum ada yang perlu dibuat untuk tanggal ini.</p>
        ) : (
          <div className="mt-5 grid gap-6">
            {Object.entries(byCat).map(([cat, list]) => (
              <div key={cat}>
                <h3 className="mb-2 text-[13px] font-semibold tracking-wide text-brand uppercase">{cat}</h3>
                <table className="w-full text-[15px]">
                  <thead>
                    <tr className="border-b border-line text-left text-[12px] text-muted">
                      <th className="py-2 font-medium">Produk</th>
                      <th className="py-2 text-right font-medium">Total</th>
                      <th className="py-2 text-right font-medium">Ambil</th>
                      <th className="py-2 text-right font-medium">Antar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={`${r.product}-${r.variant}`} className="border-b border-line/60">
                        <td className="py-2.5">{r.product}{r.variant !== "Satuan" ? ` · ${r.variant}` : ""}</td>
                        <td className="py-2.5 text-right text-[17px] font-semibold tabular-nums">{r.qty}</td>
                        <td className="py-2.5 text-right tabular-nums text-muted">{r.pickup || "–"}</td>
                        <td className="py-2.5 text-right tabular-nums text-muted">{r.delivery || "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            {hampers.length > 0 && (
              <div className="rounded-2xl bg-blush p-4 text-[14px]">
                <b>Kotak hampers:</b> {hampers.map((h) => `${h.qty}× ${h.product}`).join(", ")}. Isi toplesnya sudah termasuk dalam daftar di atas.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
