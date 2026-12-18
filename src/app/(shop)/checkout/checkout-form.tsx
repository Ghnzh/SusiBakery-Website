"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { rememberOrder, useCart } from "@/components/cart";
import { QtyStepper } from "@/components/cart-drawer";
import { BackIcon, ChatIcon, CheckIcon, StoreIcon, TruckIcon } from "@/components/icons";
import { dateParts, hhmm, rupiah } from "@/lib/format";

type Zone = { id: number; name: string; fee: number };
type Day = { date: string; slots: { id: number; label: string; start: string; end: string; available: boolean; remaining: number | null }[] };
type Quote = { subtotal: number; deliveryFee: number; feePending: boolean; total: number };

export function CheckoutForm({ zones, cutoff, pickupAddress }: { zones: Zone[]; cutoff: string; pickupAddress: string }) {
  const router = useRouter();
  const { items, ready, setQty, remove, clear } = useCart();
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("delivery");
  const [zone, setZone] = useState<string>(zones[0] ? String(zones[0].id) : "out");
  const [address, setAddress] = useState("");
  const [days, setDays] = useState<Day[] | null>(null);
  const [date, setDate] = useState("");
  const [slotId, setSlotId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [note, setNote] = useState("");
  const [card, setCard] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const outOfZone = fulfillment === "delivery" && zone === "out";
  const variantKey = useMemo(() => items.map((i) => i.variantId).sort((a, b) => a - b).join(","), [items]);
  const hasHampers = items.some((i) => i.category === "hampers");

  useEffect(() => {
    if (!ready || !variantKey) return;
    let cancel = false;
    fetch(`/api/availability?variants=${variantKey}`)
      .then((r) => r.json())
      .then((d: { days: Day[] }) => {
        if (cancel) return;
        setDays(d.days);
        setDate((cur) => (d.days.some((x) => x.date === cur) ? cur : (d.days[0]?.date ?? "")));
      })
      .catch(() => !cancel && setDays([]));
    return () => {
      cancel = true;
    };
  }, [ready, variantKey]);

  const day = days?.find((d) => d.date === date);
  useEffect(() => {
    if (!day) return;
    setSlotId((cur) => (day.slots.some((s) => s.id === cur && s.available) ? cur : (day.slots.find((s) => s.available)?.id ?? null)));
  }, [day]);

  // The total always comes from the server; the browser never prices the cart.
  useEffect(() => {
    if (!ready || items.length === 0) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
          fulfillment,
          zoneId: fulfillment === "delivery" && zone !== "out" ? Number(zone) : null,
          outOfZone,
        }),
      })
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok) {
            setQuoteError(d.fields?.items ?? d.error);
            setQuote(null);
          } else {
            setQuoteError("");
            setQuote(d);
          }
        })
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [ready, items, fulfillment, zone, outOfZone]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slotId || !date) {
      setErrors({ slotId: "Pilih tanggal dan jam" });
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
          customerName: name,
          whatsapp: wa,
          fulfillment,
          address: fulfillment === "delivery" ? address : "",
          zoneId: fulfillment === "delivery" && zone !== "out" ? Number(zone) : null,
          outOfZone,
          date,
          slotId,
          note,
          cardMessage: card,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErrors({ ...(d.fields ?? {}), _: d.error });
        setSubmitting(false);
        document.getElementById("form-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      rememberOrder(d.code, d.whatsapp);
      clear();
      router.push(`/pesanan/${d.code}?baru=1`);
    } catch {
      setErrors({ _: "Koneksi bermasalah. Coba lagi." });
      setSubmitting(false);
    }
  }

  if (!ready) return <div className="container-x py-24 text-center text-muted">Memuat keranjang…</div>;
  if (items.length === 0)
    return (
      <div className="container-x flex flex-col items-center gap-4 py-24 text-center">
        <h1 className="font-serif text-[44px]">Keranjang masih kosong</h1>
        <p className="text-muted">Pilih kue dulu, lalu kembali ke sini.</p>
        <Link href="/menu" className="btn-primary">Lihat menu</Link>
      </div>
    );

  const err = (k: string) => errors[k] && <p className="mt-1.5 text-[13px] text-red-700">{errors[k]}</p>;
  const total = quote?.total;

  return (
    <form onSubmit={submit} noValidate className="container-x pt-8 pb-20 sm:pt-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[44px] leading-tight sm:text-[60px]">
            Sedikit lagi{name ? ", " : ""}<em className="text-brand">{name.split(" ")[0]}</em>
          </h1>
          <p className="text-[15px] text-muted">Pilih cara terima pesanan dan isi data. Pembayaran diatur lewat WhatsApp.</p>
        </div>
        <Link href="/menu" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium">
          <BackIcon className="size-4" /> Tambah kue lain
        </Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_440px] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          <fieldset className="card flex min-w-0 flex-col gap-5 p-5 sm:p-8">
            <legend className="sr-only">Cara terima pesanan</legend>
            <h2 className="font-serif text-[30px]">Mau diantar atau ambil sendiri?</h2>
            <div className="grid grid-cols-2 gap-1.5 rounded-full bg-cream p-1.5" role="radiogroup">
              {([["delivery", "Diantar", TruckIcon], ["pickup", "Ambil sendiri · gratis", StoreIcon]] as const).map(([k, label, Icon]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={fulfillment === k}
                  onClick={() => setFulfillment(k)}
                  className={`flex min-h-12 items-center justify-center gap-2 rounded-full px-3 text-[14px] sm:text-[15px] ${fulfillment === k ? "bg-white font-semibold shadow-soft" : "font-medium text-muted"}`}
                >
                  <Icon className={`size-[18px] ${fulfillment === k ? "text-brand" : ""}`} /> {label}
                </button>
              ))}
            </div>

            {fulfillment === "pickup" && (
              <p className="rounded-[10px] bg-cream px-5 py-4 text-[14px]">
                <span className="text-muted">Alamat ambil · </span>
                <span className="font-medium">{pickupAddress || "dikabarkan Bu Susi lewat WhatsApp setelah kamu memesan"}</span>
              </p>
            )}

            {fulfillment === "delivery" && (
              <div className="grid gap-4 sm:grid-cols-[1fr_1.4fr]">
                <label>
                  <span className="label">Zona pengiriman</span>
                  <select className="field" value={zone} onChange={(e) => setZone(e.target.value)}>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>{z.name} · {rupiah(z.fee)}</option>
                    ))}
                    <option value="out">Di luar zona (ongkir dikonfirmasi)</option>
                  </select>
                  {err("zoneId")}
                </label>
                <label>
                  <span className="label">Alamat lengkap</span>
                  <textarea className="field min-h-[52px]" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Jalan, nomor rumah, RT/RW, patokan" autoComplete="street-address" />
                  {err("address")}
                </label>
              </div>
            )}

            <div>
              <span className="label">Pilih tanggal</span>
              {days === null ? (
                <p className="text-[14px] text-muted">Memuat jadwal…</p>
              ) : days.length === 0 ? (
                <p className="text-[14px] text-red-700">Belum ada tanggal yang bisa dipilih. Hubungi Bu Susi lewat WhatsApp.</p>
              ) : (
                <div className="flex gap-2.5 overflow-x-auto pb-1" role="radiogroup" aria-label="Tanggal">
                  {days.map((d, i) => {
                    const p = dateParts(d.date);
                    const on = d.date === date;
                    const full = d.slots.every((s) => !s.available);
                    return (
                      <button
                        key={d.date}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        disabled={full}
                        onClick={() => setDate(d.date)}
                        className={`flex min-w-[92px] shrink-0 flex-col items-center rounded-[10px] px-3 py-3 disabled:opacity-40 ${on ? "bg-brand text-white" : "border border-line bg-white"}`}
                      >
                        <span className={`text-[12px] ${on ? "text-white/85" : "text-muted"}`}>{i === 0 ? "Paling cepat" : p.day}</span>
                        <span className="font-serif text-[24px] leading-tight">{p.date}</span>
                        {i === 0 && <span className={`text-[11px] ${on ? "text-white/80" : "text-muted"}`}>{p.day}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
              {err("date")}
            </div>

            {day && (
              <div>
                <span className="label">Jam {fulfillment === "pickup" ? "ambil" : "antar"}</span>
                <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Jam">
                  {day.slots.map((s) => {
                    const on = s.id === slotId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        disabled={!s.available}
                        onClick={() => setSlotId(s.id)}
                        className={`min-h-11 rounded-full px-4 text-[14px] disabled:line-through disabled:opacity-40 ${on ? "border-[1.5px] border-brand bg-blush font-semibold text-brand" : "border border-line bg-white font-medium"}`}
                      >
                        {s.label} · {hhmm(s.start)}–{hhmm(s.end)}
                        {s.remaining != null && s.available && s.remaining <= 3 ? ` (sisa ${s.remaining})` : ""}
                      </button>
                    );
                  })}
                </div>
                {err("slotId")}
                <p className="mt-3 text-[12px] text-muted">Pesanan setelah pukul {cutoff.replace(":", ".")} WIB dihitung masuk besok.</p>
              </div>
            )}
          </fieldset>

          <fieldset className="card flex min-w-0 flex-col gap-5 p-5 sm:p-8">
            <legend className="sr-only">Data pemesan</legend>
            <h2 className="font-serif text-[30px]">Data pemesan</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="label">Nama lengkap</span>
                <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
                {err("customerName")}
              </label>
              <label>
                <span className="label">Nomor WhatsApp</span>
                <input className="field" value={wa} onChange={(e) => setWa(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="0812-3456-7890" required />
                {err("whatsapp")}
              </label>
            </div>
            {hasHampers && (
              <label>
                <span className="label">Tulisan kartu ucapan (hampers)</span>
                <input className="field" value={card} onChange={(e) => setCard(e.target.value)} maxLength={300} placeholder="Selamat Idul Fitri, mohon maaf lahir dan batin" />
              </label>
            )}
            <label>
              <span className="label">Catatan untuk Bu Susi (opsional)</span>
              <textarea className="field" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Misalnya: tolong dipisah per kotak" />
            </label>
          </fieldset>
        </div>

        <aside className="card flex flex-col gap-4 p-5 shadow-soft sm:p-7 lg:sticky lg:top-24">
          <h2 className="font-serif text-[32px]">Ringkasan pesanan</h2>
          <ul className="flex flex-col gap-4">
            {items.map((i) => (
              <li key={i.variantId} className="flex items-center gap-3.5">
                <div className="relative size-[68px] shrink-0 overflow-hidden rounded-[10px] bg-tile">
                  {i.photoUrl && <Image src={i.photoUrl} alt="" fill sizes="68px" className="object-cover" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-serif text-[20px] leading-tight">{i.productName}</p>
                  <p className="text-[12px] text-muted">{i.variantLabel !== "Satuan" ? `${i.variantLabel} · ` : ""}{rupiah(i.price)}</p>
                  <div className="flex items-center gap-2">
                    <QtyStepper qty={i.qty} min={i.minQty} onChange={(n) => setQty(i.variantId, n)} label={i.productName} />
                    <button type="button" className="min-h-9 px-1 text-[12px] text-muted hover:underline" onClick={() => remove(i.variantId)}>Hapus</button>
                  </div>
                </div>
                <p className="text-[14px] font-semibold">{rupiah(i.price * i.qty)}</p>
              </li>
            ))}
          </ul>
          {quoteError && <p className="rounded-2xl bg-red-50 p-3 text-[13px] text-red-700">{quoteError}</p>}
          <dl className="flex flex-col gap-2 border-t border-line pt-4 text-[15px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-medium">{quote ? rupiah(quote.subtotal) : "…"}</dd></div>
            <div className="flex justify-between">
              <dt className="text-muted">Ongkir</dt>
              <dd className="font-medium">{fulfillment === "pickup" ? "Gratis" : quote?.feePending ? "Dikonfirmasi lewat WhatsApp" : quote ? rupiah(quote.deliveryFee) : "…"}</dd>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-4">
              <dt className="font-semibold">Total</dt>
              <dd className="font-serif text-[38px] leading-none">{total != null ? rupiah(total) : "…"}</dd>
            </div>
          </dl>
          {errors._ && <p id="form-error" role="alert" className="rounded-2xl bg-red-50 p-3 text-[13px] text-red-700">{errors._}{errors.items ? ` ${errors.items}` : ""}</p>}
          <button type="submit" className="btn-primary w-full !py-4" disabled={submitting || !!quoteError || !quote || !slotId}>
            {submitting ? "Memproses…" : `Buat pesanan${total != null ? ` · ${rupiah(total)}` : ""}`}
          </button>
          <p className="flex items-start gap-2 rounded-2xl bg-blush px-4 py-3 text-[13px] font-medium leading-snug text-brand">
            <ChatIcon className="mt-px size-4 shrink-0" />
            <span>Belum perlu bayar sekarang. Setelah memesan, kirim pesananmu ke WhatsApp Bu Susi. Cara bayarnya dikabarkan di sana.</span>
          </p>
          <p className="flex items-center justify-center gap-1.5 text-[12px] text-muted">
            <CheckIcon className="size-3.5" /> Total dihitung dari harga terbaru
          </p>
        </aside>
      </div>
    </form>
  );
}
