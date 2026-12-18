"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { rupiah } from "@/lib/format";
import { useCart } from "./cart";
import { BagIcon, CloseIcon, MinusIcon, PlusIcon } from "./icons";

export function CartButton() {
  const { count, setOpen, ready } = useCart();
  return (
    <button type="button" onClick={() => setOpen(true)} className="btn-primary !px-4 sm:!px-5" aria-label={`Keranjang, ${count} item`}>
      <BagIcon className="size-[18px]" />
      <span className="hidden sm:inline">Keranjang</span>
      <span className="min-w-5 rounded-full bg-white/20 px-1.5 text-[13px] tabular-nums">{ready ? count : 0}</span>
    </button>
  );
}

export function QtyStepper({ qty, min, onChange, label }: { qty: number; min: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-full bg-cream" role="group" aria-label={`Jumlah ${label}`}>
      <button type="button" className="grid size-9 place-items-center rounded-full disabled:opacity-40" onClick={() => onChange(qty - 1)} disabled={qty <= min} aria-label="Kurangi">
        <MinusIcon className="size-4" />
      </button>
      <input
        className="w-10 bg-transparent text-center text-[14px] font-semibold tabular-nums outline-none"
        inputMode="numeric"
        value={qty}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, "") || "0", 10);
          if (n >= 1) onChange(n);
        }}
        aria-label={`Jumlah ${label}`}
      />
      <button type="button" className="grid size-9 place-items-center rounded-full" onClick={() => onChange(qty + 1)} aria-label="Tambah">
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
}

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove, subtotal } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  if (!open) return null;
  const belowMin = items.some((i) => i.qty < i.minQty);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Keranjang belanja">
      <button type="button" className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} aria-label="Tutup keranjang" tabIndex={-1} />
      <aside className="absolute top-0 right-0 flex h-full w-full max-w-[440px] flex-col bg-bg shadow-float">
        <header className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-serif text-[30px]">Keranjang</h2>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full hover:bg-cream" aria-label="Tutup">
            <CloseIcon />
          </button>
        </header>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="font-serif text-[26px]">Keranjang masih kosong</p>
            <p className="text-[14px] text-muted">Pilih kue favoritmu dulu, ya.</p>
            <Link href="/menu" className="btn-primary" onClick={() => setOpen(false)}>
              Lihat menu
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
              {items.map((i) => (
                <li key={i.variantId} className="flex gap-4 py-4">
                  <div className="relative size-[76px] shrink-0 overflow-hidden rounded-2xl bg-tile">
                    {i.photoUrl && <Image src={i.photoUrl} alt="" fill sizes="76px" className="object-cover" />}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-serif text-[21px] leading-tight">{i.productName}</p>
                        <p className="text-[12px] text-muted">
                          {i.variantLabel !== "Satuan" ? `${i.variantLabel} · ` : ""}
                          {rupiah(i.price)}
                        </p>
                      </div>
                      <p className="text-[14px] font-semibold">{rupiah(i.price * i.qty)}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <QtyStepper qty={i.qty} min={i.minQty} onChange={(n) => setQty(i.variantId, n)} label={i.productName} />
                      <button type="button" onClick={() => remove(i.variantId)} className="min-h-11 px-2 text-[13px] text-muted underline-offset-2 hover:underline">
                        Hapus
                      </button>
                    </div>
                    {i.qty < i.minQty && <p className="text-[12px] text-red-700">Minimal pesan {i.minQty}.</p>}
                  </div>
                </li>
              ))}
            </ul>
            <footer className="border-t border-line px-6 py-5">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[15px] text-muted">Subtotal</span>
                <span className="font-serif text-[30px]">{rupiah(subtotal)}</span>
              </div>
              <p className="mb-4 text-[12px] text-muted">Ongkir dan jadwal dipilih di halaman berikutnya.</p>
              <Link
                href="/checkout"
                className={`btn-primary w-full ${belowMin ? "pointer-events-none opacity-50" : ""}`}
                aria-disabled={belowMin}
                onClick={() => setOpen(false)}
              >
                Lanjut ke checkout
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
