import type { Metadata } from "next";
import Link from "next/link";
import { AccentTitle } from "@/components/accent-title";
import { getZones } from "@/lib/catalog";
import { query } from "@/lib/db";
import { hhmm, phoneDisplay, rupiah } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { waLink } from "@/lib/wa";

export const metadata: Metadata = { title: "Cara Pesan", description: "Cara memesan kue di Susi Bakery: pilih kue dan jadwal di website, lalu konfirmasi dan bayar lewat WhatsApp." };

export default async function HowToOrderPage() {
  const [settings, zones, slots, cats] = await Promise.all([
    getSettings(),
    getZones(),
    query<{ label: string; start_time: string; end_time: string }>("SELECT label, start_time::text, end_time::text FROM time_slots WHERE is_active ORDER BY sort"),
    query<{ name: string; lead_days: number }>("SELECT name, lead_days FROM categories ORDER BY sort"),
  ]);
  const steps = [
    ["Pilih kue", "Buka menu, lalu tekan + pada kue yang kamu mau. Untuk kue kering, kamu bisa memilih toples 250 g atau 500 g."],
    ["Pilih jadwal", "Di halaman checkout, pilih ambil sendiri atau diantar beserta tanggal dan jamnya, lalu buat pesanan."],
    ["Kirim ke WhatsApp", "Tekan tombol WhatsApp di halaman pesanan untuk mengirim ringkasannya ke Bu Susi."],
    ["Bayar lewat WhatsApp", "Bu Susi membalas dengan cara pembayarannya. Kue mulai dibuat setelah pesanan dikonfirmasi."],
  ];
  return (
    <div className="container-x max-w-[960px] py-12 sm:py-16">
      <AccentTitle as="h1" text="Cara pesan di Susi Bakery" accent="Susi Bakery" className="text-[44px] leading-tight sm:text-[64px]" />
      <ol className="mt-10 grid gap-4 sm:grid-cols-2">
        {steps.map(([t, d], i) => (
          <li key={t} className="card flex gap-4 p-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand font-semibold text-white">{i + 1}</span>
            <span>
              <b className="block font-serif text-[24px] font-semibold">{t}</b>
              <span className="text-[15px] leading-relaxed text-muted">{d}</span>
            </span>
          </li>
        ))}
      </ol>

      <section id="pengiriman" className="mt-14 scroll-mt-24">
        <h2 className="font-serif text-[36px]">Jadwal & pengiriman</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="card p-6">
            <h3 className="mb-3 font-semibold">Waktu pesan</h3>
            <ul className="space-y-2 text-[15px] text-muted">
              {cats.map((c) => (
                <li key={c.name}>{c.name}: paling lambat H-{c.lead_days}</li>
              ))}
              <li>Pesanan setelah pukul {settings.ordering.cutoff_time.replace(":", ".")} WIB dihitung masuk besok.</li>
            </ul>
          </div>
          <div className="card p-6">
            <h3 className="mb-3 font-semibold">Jam ambil / antar</h3>
            <ul className="space-y-2 text-[15px] text-muted">
              {slots.map((s) => (
                <li key={s.label}>{s.label}: {hhmm(s.start_time)}–{hhmm(s.end_time)} WIB</li>
              ))}
            </ul>
          </div>
          <div className="card p-6 sm:col-span-2">
            <h3 className="mb-3 font-semibold">Ongkir per zona</h3>
            <ul className="space-y-2 text-[15px] text-muted">
              {zones.map((z) => (
                <li key={z.id} className="flex justify-between gap-4"><span>{z.name}</span><span className="font-medium text-ink">{rupiah(z.fee)}</span></li>
              ))}
              <li>Di luar zona: ongkir dikonfirmasi Bu Susi lewat WhatsApp sebelum kamu membayar.</li>
            </ul>
          </div>
        </div>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/menu" className="btn-primary">Mulai pesan</Link>
        <a href={waLink(settings.shop.order_whatsapp)} target="_blank" rel="noopener" className="btn-secondary">
          Tanya lewat WhatsApp {phoneDisplay(settings.shop.order_whatsapp)}
        </a>
      </div>
    </div>
  );
}
