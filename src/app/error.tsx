"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AccentTitle } from "@/components/accent-title";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="paper-texture grid min-h-dvh place-items-center px-6 py-16 text-center">
      <div className="flex max-w-[520px] flex-col items-center gap-5">
        <AccentTitle as="h1" text="Maaf, ada yang tidak beres" accent="tidak beres" className="text-[40px] sm:text-[48px]" />
        <p className="text-[15px] text-muted">
          Halaman ini gagal dimuat. Tunggu sebentar, lalu coba lagi. Kalau masih gagal, hubungi Bu Susi lewat WhatsApp.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary" onClick={() => retry()}>Coba lagi</button>
          <Link href="/" className="btn-secondary">Ke beranda</Link>
        </div>
      </div>
    </main>
  );
}
