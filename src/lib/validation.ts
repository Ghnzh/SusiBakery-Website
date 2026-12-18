import { z } from "zod";

/** Normalises an Indonesian mobile number to "62xxxxxxxxx"; returns null when invalid. */
export function normalizeWhatsapp(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^\+/, "");
  let n = digits;
  if (n.startsWith("0")) n = "62" + n.slice(1);
  else if (n.startsWith("8")) n = "62" + n;
  return /^628[1-9]\d{7,10}$/.test(n) ? n : null;
}

export const cartLineSchema = z.object({
  variantId: z.number().int().positive(),
  qty: z.number().int().min(1).max(999),
});

export const quoteSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(50),
  fulfillment: z.enum(["pickup", "delivery"]).default("pickup"),
  zoneId: z.number().int().positive().nullable().optional(),
  outOfZone: z.boolean().optional(),
});

export const orderSchema = z
  .object({
    items: z.array(cartLineSchema).min(1, "Keranjang masih kosong").max(50),
    customerName: z.string().trim().min(2, "Nama minimal 2 huruf").max(80),
    whatsapp: z.string().trim().min(8).max(20),
    fulfillment: z.enum(["pickup", "delivery"]),
    address: z.string().trim().max(300).default(""),
    zoneId: z.number().int().positive().nullable().optional(),
    outOfZone: z.boolean().default(false),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    slotId: z.number().int().positive(),
    note: z.string().trim().max(500).default(""),
    cardMessage: z.string().trim().max(300).default(""),
  })
  .superRefine((v, ctx) => {
    if (!normalizeWhatsapp(v.whatsapp)) {
      ctx.addIssue({ code: "custom", path: ["whatsapp"], message: "Nomor WhatsApp tidak valid (contoh 0812-3456-7890)" });
    }
    if (v.fulfillment === "delivery") {
      if (v.address.length < 10) ctx.addIssue({ code: "custom", path: ["address"], message: "Alamat pengiriman wajib diisi lengkap" });
      if (!v.outOfZone && !v.zoneId) ctx.addIssue({ code: "custom", path: ["zoneId"], message: "Pilih zona pengiriman" });
    }
  });
export type OrderInput = z.infer<typeof orderSchema>;

/** First error message per field, for showing next to inputs */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
