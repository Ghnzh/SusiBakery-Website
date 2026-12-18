import Link from "next/link";
import { phoneDisplay } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import { waLink } from "@/lib/wa";
import { CartButton } from "./cart-drawer";
import { ChatIcon, InstagramIcon } from "./icons";
import { MobileNav } from "./mobile-nav";

export const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/menu?kategori=kue-kering", label: "Kue Kering" },
  { href: "/menu?kategori=kue-basah", label: "Kue Basah" },
  { href: "/menu?kategori=hampers", label: "Hampers" },
  { href: "/cara-pesan", label: "Cara Pesan" },
];

export function Logo({ small = false, light = false }: { small?: boolean; light?: boolean }) {
  return (
    <Link href="/" className="flex flex-col items-start leading-none" aria-label="Beranda Susi Bakery">
      <span className={`flex items-baseline gap-1.5 ${small ? "text-[22px]" : "text-[26px]"}`}>
        <span className={`font-script text-[1.35em] leading-none ${light ? "text-white" : "text-brand"}`}>Susi</span>
        <span className={`font-serif uppercase tracking-[0.04em] ${light ? "text-white" : "text-ink"}`}>Bakery</span>
      </span>
      <span className={`mt-1 hidden text-[9px] font-semibold sm:block tracking-[0.22em] ${light ? "text-white/60" : "text-muted"}`}>KUE BU SUSI · SNACK · CAKE · COOKIES</span>
    </Link>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-bg/90 backdrop-blur">
      <div className="container-x flex h-[76px] items-center gap-6">
        <Logo />
        <nav className="hidden flex-1 justify-center gap-8 lg:flex" aria-label="Utama">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-[13px] font-semibold tracking-[0.12em] text-ink uppercase hover:text-brand">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <CartButton />
          <MobileNav items={NAV} />
        </div>
      </div>
    </header>
  );
}

export function Footer({ settings }: { settings: Settings }) {
  const { shop } = settings;
  return (
    <footer className="bg-night text-white">
      <div className="container-x grid gap-10 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Logo light />
          <p className="max-w-sm text-[15px] leading-relaxed text-white/60">
            Kue rumahan Bu Susi untuk camilan keluarga, arisan, acara kantor, dan hampers Lebaran.
          </p>
          <div className="flex gap-2.5">
            {shop.instagram && (
              <a href={`https://instagram.com/${shop.instagram}`} target="_blank" rel="noopener" className="grid size-11 place-items-center rounded-md border border-white/15 text-white hover:bg-brand" aria-label="Instagram Susi Bakery">
                <InstagramIcon />
              </a>
            )}
            <a href={waLink(shop.order_whatsapp)} target="_blank" rel="noopener" className="grid size-11 place-items-center rounded-md border border-white/15 text-white hover:bg-brand" aria-label="WhatsApp Susi Bakery">
              <ChatIcon />
            </a>
          </div>
        </div>
        <div>
          <h2 className="mb-4 font-serif text-[18px] tracking-[0.04em] uppercase">Menu</h2>
          <ul className="space-y-3 text-[15px] text-white/60">
            <li><Link href="/menu?kategori=kue-kering" className="hover:text-white">Kue kering toples</Link></li>
            <li><Link href="/menu?kategori=kue-basah" className="hover:text-white">Kue basah</Link></li>
            <li><Link href="/menu?kategori=gorengan" className="hover:text-white">Gorengan & donat</Link></li>
            <li><Link href="/menu?kategori=hampers" className="hover:text-white">Hampers Lebaran</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-serif text-[18px] tracking-[0.04em] uppercase">Bantuan</h2>
          <ul className="space-y-3 text-[15px] text-white/60">
            <li><Link href="/cara-pesan" className="hover:text-white">Cara pesan</Link></li>
            <li><Link href="/cara-pesan#pengiriman" className="hover:text-white">Ambil & antar</Link></li>
            <li><Link href="/pesanan" className="hover:text-white">Cek status pesanan</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 font-serif text-[18px] tracking-[0.04em] uppercase">Hubungi kami</h2>
          <ul className="space-y-3 text-[15px] text-white/60">
            {shop.whatsapp_numbers.map((n) => (
              <li key={n}>
                <a href={waLink(n)} target="_blank" rel="noopener" className="hover:text-white">WA {phoneDisplay(n)}</a>
              </li>
            ))}
            {shop.instagram && <li>Instagram @{shop.instagram}</li>}
            {shop.address && <li>{shop.address}</li>}
            {shop.hours && <li>{shop.hours}</li>}
          </ul>
        </div>
      </div>
      <div className="container-x flex flex-col justify-between gap-2 border-t border-white/10 py-6 text-[13px] text-white/50 sm:flex-row">
        <span>© {new Date().getFullYear()} Susi Bakery · Kue Bu Susi</span>
        <span>{shop.tagline}</span>
      </div>
    </footer>
  );
}
