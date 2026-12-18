import Image from "next/image";
import type { Product } from "@/lib/catalog";
import { rupiah } from "@/lib/format";
import { AddToCart } from "./add-to-cart";

export function priceLabel(p: Product): string {
  if (p.priceOnRequest) return "Harga via WhatsApp";
  if (p.variants.length > 1) return `mulai ${rupiah(p.fromPrice)}`;
  return rupiah(p.fromPrice);
}

export function ProductCard({
  product,
  waNumber,
  priority = false,
  tone = "light",
}: {
  product: Product;
  waNumber: string;
  priority?: boolean;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <article className={`group flex flex-col ${dark ? "text-white" : "text-ink"}`}>
      <div
        className={`relative aspect-[4/5] overflow-hidden rounded-[10px] transition-[translate,box-shadow] duration-500 ease-out group-hover:-translate-y-1 ${dark ? "bg-night-2" : "bg-tile group-hover:shadow-float"}`}
      >
        {product.photoUrl && (
          <Image
            src={product.photoUrl}
            alt={product.name}
            fill
            sizes="(min-width: 1280px) 250px, (min-width: 768px) 30vw, 50vw"
            className={`object-cover transition-transform duration-500 group-hover:scale-[1.04] ${product.soldOut ? "opacity-60 grayscale" : ""}`}
            priority={priority}
          />
        )}
        {product.soldOut && (
          <span className="absolute top-3 left-3 rounded-md bg-white px-2.5 py-1 text-[12px] font-semibold text-ink">Habis hari ini</span>
        )}
        <span className="absolute bottom-0 left-0 rounded-tr-[10px] bg-brand px-2.5 py-1 text-[10px] font-semibold tracking-[0.14em] text-white uppercase">
          {product.categoryName}
        </span>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <h3 className="font-serif text-[19px] leading-[1.05] uppercase sm:text-[21px]">{product.name}</h3>
        <p className={`mt-1 text-[13px] leading-snug ${dark ? "text-white/55" : "text-muted"}`}>{product.unitNote}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className={product.priceOnRequest ? `text-[13px] ${dark ? "text-white/60" : "text-muted"}` : "font-serif text-[16px] tracking-[0.02em] whitespace-nowrap sm:text-[20px]"}>
            {priceLabel(product)}
          </span>
          <AddToCart
            waNumber={waNumber}
            product={{
              name: product.name,
              categorySlug: product.categorySlug,
              photoUrl: product.photoUrl,
              minQty: product.minQty,
              soldOut: product.soldOut,
              priceOnRequest: product.priceOnRequest,
              variants: product.variants,
            }}
          />
        </div>
      </div>
    </article>
  );
}
