import type { Metadata } from "next";
import Link from "next/link";
import { AccentTitle } from "@/components/accent-title";

export const metadata: Metadata = { title: "Halaman tidak ditemukan", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="paper-texture grid min-h-dvh place-items-center px-6 py-16 text-center">
      <div className="flex max-w-[520px] flex-col items-center gap-5">
        <p className="font-serif text-[clamp(96px,22vw,160px)] leading-none text-brand">404</p>
        <AccentTitle as="h1" text="Halaman ini tidak ada" accent="tidak ada" className="text-[40px] sm:text-[48px]" />
        <p className="text-[15px] text-muted">Mungkin tautannya salah atau halamannya sudah dipindahkan. Kue-kue Bu Susi masih ada di menu.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/menu" className="btn-primary">Lihat menu</Link>
          <Link href="/" className="btn-secondary">Ke beranda</Link>
        </div>
      </div>
    </main>
  );
}
