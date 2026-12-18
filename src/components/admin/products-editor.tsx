"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Product } from "@/lib/catalog";
import { api } from "./api";

type Cat = { id: number; name: string; products: Product[] };

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-[13px]">
      <input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function ProductRow({ p }: { p: Product }) {
  const router = useRouter();
  const [state, setState] = useState({
    name: p.name,
    unitNote: p.unitNote,
    minQty: p.minQty,
    soldOut: p.soldOut,
    priceOnRequest: p.priceOnRequest,
    featured: p.featured,
    isActive: p.isActive,
    variants: p.variants.map((v) => ({ id: v.id, label: v.label, price: v.price })),
  });
  const [photo, setPhoto] = useState(p.photoUrl);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof state>(k: K, v: (typeof state)[K]) => setState((s) => ({ ...s, [k]: v }));

  async function save(patch?: Partial<typeof state>) {
    setBusy(true);
    setMsg("");
    const body = { ...state, ...patch };
    try {
      await api(`/api/admin/products/${p.id}`, "PATCH", {
        name: body.name,
        unitNote: body.unitNote,
        minQty: body.minQty,
        soldOut: body.soldOut,
        priceOnRequest: body.priceOnRequest,
        featured: body.featured,
        isActive: body.isActive,
        variants: body.variants.map((v) => ({ id: v.id, price: v.price })),
      });
      setMsg("Tersimpan");
      router.refresh();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File) {
    setMsg("Mengunggah foto…");
    const fd = new FormData();
    fd.set("file", await shrinkPhoto(file), "foto.jpg");
    try {
      const d = await api<{ photoUrl: string }>(`/api/admin/products/${p.id}/photo`, "POST", fd);
      setPhoto(d.photoUrl);
      setMsg("Foto diganti");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <li className={`card flex flex-col gap-3 p-4 sm:flex-row ${state.isActive ? "" : "opacity-60"}`}>
      <label className="relative size-24 shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-tile" title="Ganti foto">
        {photo && <Image src={photo} alt={p.name} fill sizes="96px" className="object-cover" />}
        <span className="absolute inset-x-0 bottom-0 bg-ink/60 py-0.5 text-center text-[11px] text-white">Ganti foto</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_90px]">
          <input className="field !py-2" value={state.name} onChange={(e) => set("name", e.target.value)} aria-label="Nama produk" />
          <input className="field !py-2" value={state.unitNote} onChange={(e) => set("unitNote", e.target.value)} aria-label="Keterangan satuan" placeholder="Per biji / Toples 500 g" />
          <input className="field !py-2" type="number" min={1} value={state.minQty} onChange={(e) => set("minQty", Number(e.target.value) || 1)} aria-label="Minimal pesan" title="Minimal pesan" />
        </div>
        <div className="flex flex-wrap gap-2">
          {state.variants.map((v, i) => (
            <label key={v.id} className="flex items-center gap-2 rounded-2xl border border-line bg-bg px-3 py-1.5 text-[13px]">
              <span className="text-muted">{v.label}</span>
              <span>Rp</span>
              <input
                className="w-24 bg-transparent font-semibold outline-none"
                inputMode="numeric"
                value={v.price}
                onChange={(e) => set("variants", state.variants.map((x, j) => (j === i ? { ...x, price: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))}
                aria-label={`Harga ${v.label}`}
              />
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5">
          <Toggle label="Habis" checked={state.soldOut} onChange={(v) => { set("soldOut", v); save({ soldOut: v }); }} />
          <Toggle label="Tampil di toko" checked={state.isActive} onChange={(v) => { set("isActive", v); save({ isActive: v }); }} />
          <Toggle label="Unggulan (beranda)" checked={state.featured} onChange={(v) => set("featured", v)} />
          <Toggle label="Harga via WhatsApp" checked={state.priceOnRequest} onChange={(v) => set("priceOnRequest", v)} />
          <button type="button" className="btn-primary ml-auto !min-h-9 !px-4 !py-1.5 text-[13px]" disabled={busy} onClick={() => save()}>Simpan</button>
        </div>
        {msg && <p className="text-[12px] text-brand" role="status">{msg}</p>}
      </div>
    </li>
  );
}

function NewProduct({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 0);
  const [name, setName] = useState("");
  const [unitNote, setUnitNote] = useState("Per biji");
  const [variants, setVariants] = useState([{ label: "Satuan", price: 0 }]);
  const [msg, setMsg] = useState("");

  if (!open) return <button type="button" className="btn-primary self-start" onClick={() => setOpen(true)}>+ Tambah produk</button>;
  return (
    <form
      className="card grid gap-3 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api("/api/admin/products", "POST", { categoryId, name, unitNote, variants });
          setOpen(false);
          setName("");
          router.refresh();
        } catch (err) {
          setMsg((err as Error).message);
        }
      }}
    >
      <h2 className="font-semibold">Produk baru</h2>
      <div className="grid gap-2 sm:grid-cols-3">
        <select className="field" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))} aria-label="Kategori">
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama produk" required />
        <input className="field" value={unitNote} onChange={(e) => setUnitNote(e.target.value)} placeholder="Keterangan satuan" />
      </div>
      {variants.map((v, i) => (
        <div key={i} className="flex gap-2">
          <input className="field" value={v.label} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="Ukuran (500 g / Satuan)" required />
          <input className="field" inputMode="numeric" value={v.price || ""} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, price: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))} placeholder="Harga (Rp)" required />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary !min-h-0 !py-2 text-[13px]" onClick={() => setVariants([...variants, { label: "", price: 0 }])}>+ Ukuran lain</button>
        <button className="btn-primary !min-h-0 !py-2 text-[13px]">Simpan produk</button>
        <button type="button" className="!min-h-0 px-3 text-[13px] text-muted" onClick={() => setOpen(false)}>Batal</button>
      </div>
      <p className="text-[12px] text-muted">Foto bisa diunggah setelah produk tersimpan.</p>
      {msg && <p className="text-[13px] text-red-700">{msg}</p>}
    </form>
  );
}

export function ProductsEditor({ categories }: { categories: Cat[] }) {
  return (
    <div className="flex flex-col gap-8">
      <NewProduct categories={categories} />
      {categories.map((c) => (
        <section key={c.id}>
          <h2 className="mb-3 font-serif text-[28px]">{c.name} <span className="text-[16px] text-muted">· {c.products.length}</span></h2>
          <ul className="grid gap-3">
            {c.products.map((p) => <ProductRow key={p.id} p={p} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Shrinks a phone photo in the browser to at most 1600 px (JPEG) before it is sent: the server keeps 1200 px
 * anyway, and Vercel refuses requests over 4.5 MB. Returns the file unchanged when the browser cannot read it,
 * so the server still gives its own message for unsupported files.
 */
async function shrinkPhoto(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 2 * 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // JPEG has no transparency: put see-through parts on white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    return blob ?? file;
  } catch {
    return file;
  }
}
