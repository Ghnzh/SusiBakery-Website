import type { Metadata } from "next";
import Link from "next/link";
import { AccentTitle } from "@/components/accent-title";
import { ChatIcon, TruckIcon } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { getCatalog } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { waLink } from "@/lib/wa";

export const metadata: Metadata = {
  title: "Menu",
  description: "Daftar harga kue kering toples, kue basah, gorengan, dan hampers Lebaran Susi Bakery.",
};

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ kategori?: string }> }) {
  const { kategori } = await searchParams;
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  const wa = settings.shop.order_whatsapp;
  const shown = kategori ? catalog.filter((c) => c.slug === kategori) : catalog;
  const groups = shown.length ? shown : catalog;
  const total = catalog.reduce((a, c) => a + c.products.length, 0);

  return (
    <>
      <section className="container-x flex flex-col items-center pt-10 pb-6 text-center sm:pt-12">
        <nav aria-label="Jejak halaman" className="text-[14px] text-muted">
          <Link href="/" className="hover:text-ink">Beranda</Link> <span aria-hidden>/</span> Menu
        </nav>
        <AccentTitle as="h1" text="Menu Susi Bakery" accent="Susi Bakery" className="mt-3 text-[48px] leading-tight sm:text-[72px]" />
        <p className="mt-3 max-w-xl text-[16px] text-muted sm:text-[17px]">
          Pilih kategori di bawah, lalu tekan + untuk memasukkan kue ke keranjang.
        </p>
        <nav aria-label="Kategori" className="mt-7 flex max-w-full gap-2 overflow-x-auto pb-1">
          <Link href="/menu" className={`shrink-0 rounded-full px-5 py-3 text-[14px] ${!kategori ? "bg-brand font-semibold text-white" : "border border-line bg-white font-medium"}`} aria-current={!kategori ? "page" : undefined}>
            Semua · {total}
          </Link>
          {catalog.map((c) => (
            <Link
              key={c.slug}
              href={`/menu?kategori=${c.slug}`}
              className={`shrink-0 rounded-full px-5 py-3 text-[14px] ${kategori === c.slug ? "bg-brand font-semibold text-white" : "border border-line bg-white font-medium"}`}
              aria-current={kategori === c.slug ? "page" : undefined}
            >
              {c.name} · {c.products.length}
            </Link>
          ))}
        </nav>
      </section>

      <div className="container-x flex flex-col gap-14 pb-20 sm:pb-24">
        {groups.map((cat, gi) => (
          <section key={cat.slug} aria-labelledby={`kat-${cat.slug}`}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
              <h2 id={`kat-${cat.slug}`} className="font-serif text-[34px] sm:text-[40px]">{cat.name}</h2>
              <p className="text-[14px] text-muted">
                {cat.description}
                {cat.leadDays > 0 && ` · pesan paling lambat H-${cat.leadDays}`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
              {cat.products.map((p, i) => (
                <ProductCard key={p.id} product={p} waNumber={wa} priority={gi === 0 && i < 5} />
              ))}
              {cat.slug === "hampers" && (
                <div className="flex flex-col justify-between gap-4 rounded-[14px] bg-brand p-6 text-white">
                  <p className="font-serif text-[28px] leading-tight">Butuh paket khusus?</p>
                  <p className="text-[14px] text-white/85">Bu Susi bisa meracik isi hampers sesuai anggaranmu, untuk kantor maupun keluarga.</p>
                  <a href={waLink(wa, "Halo Bu Susi, saya mau pesan hampers dengan isi khusus.")} target="_blank" rel="noopener" className="btn self-start bg-white !px-4 text-[14px] text-brand">
                    <ChatIcon className="size-4" /> Chat WhatsApp
                  </a>
                </div>
              )}
            </div>
            {gi === 0 && !kategori && (
              <div className="mt-10 flex flex-col items-start gap-4 rounded-[14px] bg-blush p-6 sm:flex-row sm:items-center sm:p-8">
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white text-brand"><TruckIcon className="size-6" /></span>
                <div className="flex-1">
                  <p className="font-serif text-[28px] leading-tight">Ambil sendiri atau <em className="text-brand">kami antar</em></p>
                  <p className="text-[14px] text-muted">Pilih tanggal, jam, dan zona pengiriman saat checkout. Ongkir tampil sebelum kamu memesan.</p>
                </div>
                <Link href="/cara-pesan#pengiriman" className="btn-primary">Lihat cara pesan</Link>
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
