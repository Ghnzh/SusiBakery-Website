import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { SwashTitle } from "@/components/accent-title";
import { ArrowIcon, ChatIcon, GiftIcon, JarIcon, TruckIcon } from "@/components/icons";
import { CountUp, ScrollReveal } from "@/components/motion";
import { ProductCard } from "@/components/product-card";
import { getCatalog } from "@/lib/catalog";
import { phoneDisplay, rupiah } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { waLink } from "@/lib/wa";

function DoodleArrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 90" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path pathLength={1} d="M8 20c10-12 34-14 40 0 5 12-10 22-18 14-8-9 8-24 28-20 22 4 34 24 38 50" />
      <path pathLength={1} d="M86 52l10 14 12-12" />
    </svg>
  );
}

const stagger = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

export default async function HomePage() {
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
  const wa = settings.shop.order_whatsapp;
  const all = catalog.flatMap((c) => c.products);
  const find = (slug: string) => all.find((p) => p.slug === slug);
  const kering = catalog.find((c) => c.slug === "kue-kering")?.products.filter((p) => p.featured) ?? [];
  const basah = (catalog.find((c) => c.slug === "kue-basah")?.products ?? []).filter((p) => p.featured && !p.priceOnRequest).slice(0, 5);
  const hampers = catalog.find((c) => c.slug === "hampers");
  const photo = (slug: string, fallback: string) => find(slug)?.photoUrl || `/images/products/${fallback}.webp`;

  const categories = [
    { slug: "kue-kering", name: "Kue Kering", note: "5 varian toples", img: photo("nastar", "nastar") },
    { slug: "kue-basah", name: "Kue Basah", note: "Arisan & acara", img: photo("putu-ayu", "putu-ayu") },
    { slug: "kue-basah", name: "Kue Karakter", note: "Boneka, kelinci, semangka", img: photo("kue-boneka", "kue-boneka") },
    { slug: "gorengan", name: "Gorengan & Donat", note: "Risol, donat, tahu fantasi", img: photo("risol-mayo", "risoles-piring") },
    ...(hampers ? [{ slug: "hampers", name: "Hampers", note: "Paket A–D", img: photo("paket-b", "hampers-box") }] : []),
  ];

  return (
    <>
      <section className="paper-texture overflow-hidden">
        <div className="container-x relative pt-10 pb-12 sm:pt-14 lg:pb-16">
          <SwashTitle
            as="h1"
            text="{K}ue rumahan|bikin {K}angen"
            className="hero-title relative z-0 text-center text-[64px] text-ink sm:text-[110px] lg:text-[150px] xl:text-[168px]"
          />

          <div className="relative z-10 mt-6 grid items-end gap-8 lg:-mt-5 lg:grid-cols-[1fr_auto_1fr]">
            <div className="hero-in order-2 flex flex-col items-center gap-5 text-center lg:order-1 lg:items-start lg:pb-6 lg:text-left" style={stagger(0.35)}>
              <p className="max-w-[300px] text-[14px] leading-relaxed text-ink/75">
                Kue kering toples, kue basah untuk arisan dan acara kantor, serta hampers Lebaran. Semuanya dibuat sendiri oleh Bu Susi di dapurnya.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link href="/menu" className="btn-primary">
                  Lihat menu <ArrowIcon className="nudge size-4" />
                </Link>
                <Link href="/cara-pesan" className="btn-secondary">Cara pesan</Link>
              </div>
            </div>

            <div className="hero-photo relative order-1 mx-auto h-[360px] w-[280px] sm:h-[460px] sm:w-[360px] lg:order-2">
              <div className="absolute inset-0 overflow-hidden rounded-t-full rounded-b-[14px] shadow-float">
                <Image src={photo("nastar", "nastar")} alt="Nastar dalam toples Susi Bakery" fill priority sizes="360px" className="hero-settle object-cover" />
              </div>
              <div className="hero-drop absolute -bottom-5 -left-10 hidden h-[150px] w-[130px] rotate-[-7deg] overflow-hidden rounded-[10px] border-4 border-paper shadow-float sm:block">
                <Image src={photo("rainbow-kukus", "rainbow-kukus")} alt="" fill sizes="130px" className="object-cover" />
              </div>
            </div>

            <div className="order-3 hidden flex-col items-end gap-1 pb-6 text-brand lg:flex">
              <DoodleArrow className="hero-doodle mr-24 h-[76px] w-[100px] -scale-x-100 text-ink" />
              <p className="font-script text-[44px] leading-[0.9]"><span className="hero-write ink-pad inline-block" style={stagger(1.5)}>Resep</span></p>
              <p className="mr-[-8px] font-script text-[44px] leading-[0.9]"><span className="hero-write ink-pad inline-block" style={stagger(1.8)}>Bu Susi</span></p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-paper">
        <div className="container-x py-16 sm:py-24">
          <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr] lg:items-end">
            <div data-reveal><SwashTitle text="Disiapkan {S}etelah|kamu pesan." className="text-[44px] sm:text-[68px] lg:text-[76px]" /></div>
            <div data-reveal className="flex flex-col items-start gap-5 lg:pb-3" style={stagger(0.15)}>
              <p className="max-w-[420px] text-[15px] leading-relaxed text-muted">
                Bu Susi mengerjakan setiap toples dan kotak kue sesuai pesanan, baik nastar selai nanas maupun kue karakter untuk ulang tahun si kecil.
              </p>
              <Link href="/cara-pesan" className="btn-dark">
                Cara pesan <ArrowIcon className="nudge size-4" />
              </Link>
            </div>
          </div>

          <div className="mt-14 grid gap-8 border-t border-ink/10 pt-10 sm:grid-cols-3 sm:items-center">
            <div data-reveal className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-full border border-ink/15 text-brand"><JarIcon /></span>
              <p className="text-[14px] leading-snug text-ink/75">Nastar, kastengel, lidah kucing, semprit keju, dan kue mawar dalam toples 250 g atau 500 g.</p>
            </div>
            <p className="text-center font-script text-[46px] leading-none text-brand">
              <span data-reveal="write" className="ink-pad inline-block" style={stagger(0.2)}>Dibuat tiap hari</span>
            </p>
            <div data-reveal className="sm:text-right" style={stagger(0.3)}>
              <p className="font-serif text-[88px] leading-[0.85] text-brand"><CountUp value={all.length} /></p>
              <p className="mt-1 font-serif text-[18px] tracking-[0.06em] uppercase">Menu kue & hampers</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-bg">
        <ul className="container-x grid grid-cols-2 gap-x-3 gap-y-6 py-10 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c, i) => (
            <li key={c.name} data-reveal style={stagger(i * 0.07)}>
              <Link href={`/menu?kategori=${c.slug}`} className="group flex items-center gap-3">
                <span className="relative block size-16 shrink-0 overflow-hidden rounded-full sm:size-[72px]">
                  <Image src={c.img} alt="" fill sizes="72px" className="object-cover transition-transform duration-500 ease-out group-hover:scale-110" />
                </span>
                <span>
                  <span className="block font-serif text-[19px] leading-tight uppercase transition-colors group-hover:text-brand">{c.name}</span>
                  <span className="text-[12px] text-muted">{c.note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {kering.length > 0 && (
        <section className="bg-night text-white">
          <div className="container-x py-16 sm:py-24">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <div data-reveal><SwashTitle text="Kue kering|{F}avorit tamu" className="text-[48px] sm:text-[72px]" /></div>
              <div data-reveal className="flex max-w-[320px] flex-col items-start gap-4" style={stagger(0.12)}>
                <p className="text-[13px] leading-relaxed text-white/60">
                  Andalan untuk suguhan tamu dan Lebaran. Tersedia toples 250 g dan 500 g.
                </p>
                <Link href="/menu?kategori=kue-kering" className="btn border border-white/30 text-white hover:bg-white hover:text-ink">
                  Lihat semua <ArrowIcon className="nudge size-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-5">
              {kering.map((p, i) => (
                <div key={p.id} data-reveal style={stagger(i * 0.08)}>
                  <ProductCard product={p} waNumber={wa} tone="dark" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {hampers && hampers.products.length > 0 && (
        <section className="grid bg-brand text-white lg:grid-cols-2">
          <div className="flex flex-col gap-6 px-4 py-14 sm:px-10 sm:py-20 lg:pl-[max(2rem,calc((100vw-1328px)/2+2rem))] xl:pr-16">
            <div data-reveal><SwashTitle text="Hampers|{L}ebaran" className="text-[56px] sm:text-[84px] [--swash-color:var(--color-butter)]" /></div>
            <p data-reveal className="max-w-md text-[15px] leading-relaxed text-white/80" style={stagger(0.1)}>
              Paket kue kering toples favorit, sudah termasuk kotak hampers dan kartu ucapan gratis.
            </p>
            <ul className="divide-y divide-white/20 border-y border-white/20">
              {hampers.products.map((p, i) => (
                <li key={p.id} data-reveal style={stagger(0.15 + i * 0.08)}>
                  <Link href="/menu?kategori=hampers" className="group flex items-center gap-4 py-3.5 transition-colors hover:bg-white/5">
                    <span className="flex-1 transition-[translate] duration-300 ease-out group-hover:translate-x-1.5">
                      <span className="block font-serif text-[22px] leading-tight uppercase">{p.name}</span>
                      <span className="text-[13px] text-white/70">{p.unitNote}</span>
                    </span>
                    <span className="font-serif text-[22px]">{rupiah(p.fromPrice)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div data-reveal className="self-start" style={stagger(0.5)}>
              <Link href="/menu?kategori=hampers" className="btn bg-white text-brand hover:bg-ink hover:text-white">
                Pesan hampers <GiftIcon className="size-4" />
              </Link>
            </div>
          </div>
          <div data-reveal="wipe" className="relative min-h-[360px] overflow-hidden lg:min-h-full">
            <Image src={photo("paket-a", "hampers-lebaran")} alt="Isi hampers Lebaran Susi Bakery" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            <div data-reveal style={stagger(0.7)} className="absolute bottom-6 left-6 hidden h-[190px] w-[160px] overflow-hidden rounded-[10px] border-4 border-white shadow-float sm:block">
              <Image src={photo("paket-b", "hampers-box")} alt="" fill sizes="160px" className="object-cover" />
            </div>
          </div>
        </section>
      )}

      {basah.length > 0 && (
        <section className="bg-bg">
          <div className="container-x py-16 sm:py-24">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <div data-reveal><SwashTitle text="Untuk {A}risan,|rapat & syukuran" className="text-[48px] sm:text-[72px]" /></div>
              <div data-reveal style={stagger(0.12)}>
                <Link href="/menu?kategori=kue-basah" className="btn-secondary">
                  Semua kue basah <ArrowIcon className="nudge size-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-5">
              {basah.map((p, i) => (
                <div key={p.id} data-reveal style={stagger(i * 0.08)}>
                  <ProductCard product={p} waNumber={wa} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-y border-ink/10 bg-paper">
        <div className="container-x grid grid-cols-2 gap-6 py-10 lg:grid-cols-4">
          {[
            [ChatIcon, "Pesan di web atau WhatsApp", "Konfirmasi langsung dari Bu Susi"],
            [TruckIcon, "Ambil atau diantar", "Pilih tanggal & jam"],
            [JarIcon, "Kemasan toples rapi", "Siap untuk tamu & hadiah"],
            [GiftIcon, "Kartu ucapan gratis", "Untuk semua hampers"],
          ].map(([Icon, a, b], i) => {
            const I = Icon as typeof ChatIcon;
            return (
              <div key={a as string} data-reveal className="flex items-start gap-3" style={stagger(i * 0.08)}>
                <span className="text-brand"><I /></span>
                <span>
                  <b className="block font-serif text-[17px] font-normal tracking-[0.03em] uppercase">{a as string}</b>
                  <span className="text-[13px] text-muted">{b as string}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="container-x py-16 sm:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div data-reveal><SwashTitle text="Dari {D}apur|Bu Susi" className="text-[48px] sm:text-[72px]" /></div>
          {settings.shop.instagram && (
            <div data-reveal style={stagger(0.12)}>
              <a href={`https://instagram.com/${settings.shop.instagram}`} target="_blank" rel="noopener" className="btn-secondary">
                Instagram @{settings.shop.instagram}
              </a>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 items-end gap-3 sm:gap-5 lg:grid-cols-4">
          {[["toples-stok", "h-[300px] sm:h-[420px]"], ["risol-box", "h-[240px] sm:h-[340px]"], ["tahu-fantasi", "h-[270px] sm:h-[380px]"], ["toples-nastar", "h-[240px] sm:h-[340px]"]].map(([k, h], i) => (
            <div key={k} data-reveal="wipe" style={stagger(i * 0.12)} className={`relative overflow-hidden rounded-[10px] bg-tile ${h}`}>
              <Image src={`/images/products/${k}.webp`} alt="" fill sizes="(min-width:1024px) 300px, 50vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      <section className="bg-night text-white">
        <div className="container-x flex flex-col items-center gap-6 py-16 text-center sm:py-20">
          <div data-reveal><SwashTitle text="Pesan untuk {A}cara?" className="text-[48px] sm:text-[80px]" /></div>
          <p data-reveal className="max-w-[600px] text-[15px] text-white/65" style={stagger(0.1)}>
            Untuk arisan, pengajian, rapat kantor, atau syukuran, ceritakan saja kebutuhanmu. Nanti Bu Susi bantu hitung paketnya.
          </p>
          <div data-reveal style={stagger(0.2)}>
            <a href={waLink(wa, "Halo Bu Susi, saya mau pesan kue untuk acara.")} target="_blank" rel="noopener" className="btn-primary">
              <ChatIcon className="size-[18px]" /> Chat WhatsApp {phoneDisplay(wa)}
            </a>
          </div>
        </div>
      </section>

      <ScrollReveal />
    </>
  );
}
