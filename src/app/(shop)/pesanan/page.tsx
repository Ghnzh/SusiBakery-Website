"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function OrderLookupPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [wa, setWa] = useState("");
  return (
    <div className="container-x max-w-[560px] py-16">
      <h1 className="font-serif text-[48px] leading-tight">Cek status pesanan</h1>
      <p className="mt-2 text-[15px] text-muted">Masukkan kode pesanan (contoh SB-261214-AB2C) dan nomor WhatsApp yang dipakai saat memesan.</p>
      <form
        className="card mt-8 grid gap-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (!c) return;
          sessionStorage.setItem(`sb_wa_${c}`, wa.trim());
          router.push(`/pesanan/${encodeURIComponent(c)}`);
        }}
      >
        <label>
          <span className="label">Kode pesanan</span>
          <input className="field uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SB-261214-AB2C" required autoComplete="off" />
        </label>
        <label>
          <span className="label">Nomor WhatsApp</span>
          <input className="field" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="0812-3456-7890" inputMode="tel" required autoComplete="tel" />
        </label>
        <button className="btn-primary" type="submit">Lihat pesanan</button>
      </form>
    </div>
  );
}
