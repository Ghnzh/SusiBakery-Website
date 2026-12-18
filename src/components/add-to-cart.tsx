"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { rupiah } from "@/lib/format";
import { useCart } from "./cart";
import { CloseIcon, PlusIcon } from "./icons";

export type CardProduct = {
  name: string;
  categorySlug: string;
  photoUrl: string;
  minQty: number;
  soldOut: boolean;
  priceOnRequest: boolean;
  variants: { id: number; label: string; price: number }[];
};

/** "+" button. Products with several sizes open a small picker first. */
export function AddToCart({ product, waNumber }: { product: CardProduct; waNumber: string }) {
  const { add } = useCart();
  const [picking, setPicking] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // The picker is right-aligned to the button; on a left-column card it would stick out of the screen, so shift it in.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!picking || !panel) return;
    const fit = () => {
      panel.style.transform = "";
      const { left, right } = panel.getBoundingClientRect();
      const edge = 8;
      const width = document.documentElement.clientWidth;
      const dx = left < edge ? edge - left : right > width - edge ? width - edge - right : 0;
      panel.style.transform = dx ? `translateX(${Math.round(dx)}px)` : "";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [picking]);

  if (product.priceOnRequest) {
    return (
      <a
        href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Halo Bu Susi, saya mau tanya harga ${product.name}.`)}`}
        target="_blank"
        rel="noopener"
        className="rounded-md bg-blush px-3 py-2 text-[13px] font-semibold text-brand hover:bg-brand hover:text-white"
      >
        Tanya harga
      </a>
    );
  }
  if (product.soldOut) {
    return <span className="rounded-md bg-cream px-3 py-2 text-[13px] font-semibold text-muted">Habis</span>;
  }

  const addVariant = (v: CardProduct["variants"][number]) => {
    add({
      variantId: v.id,
      qty: product.minQty,
      productName: product.name,
      variantLabel: v.label,
      price: v.price,
      photoUrl: product.photoUrl,
      minQty: product.minQty,
      category: product.categorySlug,
    });
    setPicking(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => (product.variants.length > 1 ? setPicking((v) => !v) : addVariant(product.variants[0]))}
        className="grid size-10 place-items-center rounded-md bg-brand text-white transition-colors hover:bg-brand-dark"
        aria-label={`Tambah ${product.name} ke keranjang`}
        aria-expanded={product.variants.length > 1 ? picking : undefined}
      >
        <PlusIcon className="size-5" />
      </button>
      {picking && (
        <div
          ref={panelRef}
          className="absolute right-0 bottom-14 z-20 w-60 max-w-[calc(100vw-1rem)] rounded-xl border border-line bg-white p-3 text-ink shadow-float"
          role="dialog"
          aria-label={`Pilih ukuran ${product.name}`}
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[13px] font-semibold">Pilih ukuran</span>
            <button type="button" onClick={() => setPicking(false)} className="grid size-8 place-items-center rounded-full hover:bg-cream" aria-label="Tutup">
              <CloseIcon className="size-4" />
            </button>
          </div>
          <div className="grid gap-1.5">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => addVariant(v)}
                className="flex min-h-11 items-center justify-between rounded-lg border border-line px-3.5 text-left text-[14px] hover:border-brand hover:bg-blush"
              >
                <span className="font-medium">{v.label}</span>
                <span className="font-semibold">{rupiah(v.price)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
