import { z } from "zod";
import { audit, requireAdmin } from "@/lib/auth";
import { transaction } from "@/lib/db";
import { HttpError, assertSameOrigin, handle, json } from "@/lib/http";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  unitNote: z.string().trim().max(120).optional(),
  minQty: z.number().int().min(1).max(999).optional(),
  soldOut: z.boolean().optional(),
  priceOnRequest: z.boolean().optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  variants: z.array(z.object({ id: z.number().int().positive(), price: z.number().int().min(0).max(10_000_000) })).max(6).optional(),
});

const COLS: Record<string, string> = {
  name: "name",
  description: "description",
  unitNote: "unit_note",
  minQty: "min_qty",
  soldOut: "is_sold_out",
  priceOnRequest: "price_on_request",
  featured: "is_featured",
  isActive: "is_active",
};

// Price changes never touch placed orders: order items keep the price they were sold at.
export const PATCH = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "ID tidak valid.");
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, "Data produk tidak valid.");
  const { variants, ...fields } = parsed.data;
  await transaction(async (db) => {
    const sets: string[] = [];
    const params: unknown[] = [id];
    for (const [k, v] of Object.entries(fields)) {
      if (v === undefined) continue;
      params.push(v);
      sets.push(`${COLS[k]} = $${params.length}`);
    }
    if (sets.length) {
      const r = await db.query(`UPDATE products SET ${sets.join(", ")} WHERE id = $1`, params);
      if (!r.rowCount) throw new HttpError(404, "Produk tidak ditemukan.");
    }
    for (const v of variants ?? []) {
      await db.query("UPDATE product_variants SET price = $3 WHERE id = $1 AND product_id = $2", [v.id, id, v.price]);
    }
  });
  await audit(`admin:${admin.email}`, "product.update", { id, ...parsed.data });
  return json({ ok: true });
});
