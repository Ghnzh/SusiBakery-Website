import { z } from "zod";
import { audit, requireAdmin } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { transaction } from "@/lib/db";
import { HttpError, assertSameOrigin, handle, json } from "@/lib/http";

export const GET = handle(async () => {
  await requireAdmin();
  return json({ categories: await getCatalog({ admin: true }) });
});

const createSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(2).max(80),
  unitNote: z.string().trim().max(120).default(""),
  description: z.string().trim().max(500).default(""),
  variants: z.array(z.object({ label: z.string().trim().min(1).max(40), price: z.number().int().min(0).max(10_000_000) })).min(1).max(6),
});

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60);

export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, "Data produk tidak valid.");
  const d = parsed.data;
  const id = await transaction(async (db) => {
    const base = slugify(d.name) || "produk";
    const taken = await db.query<{ slug: string }>("SELECT slug FROM products WHERE slug LIKE $1", [`${base}%`]);
    const used = new Set(taken.rows.map((r) => r.slug));
    let slug = base;
    for (let i = 2; used.has(slug); i++) slug = `${base}-${i}`;
    const p = await db.query<{ id: number }>(
      `INSERT INTO products(category_id, slug, name, description, unit_note, sort)
       VALUES ($1,$2,$3,$4,$5,(SELECT COALESCE(max(sort),0)+1 FROM products)) RETURNING id`,
      [d.categoryId, slug, d.name, d.description, d.unitNote]
    );
    for (const [i, v] of d.variants.entries()) {
      await db.query("INSERT INTO product_variants(product_id, label, price, sort) VALUES ($1,$2,$3,$4)", [p.rows[0].id, v.label, v.price, i]);
    }
    return p.rows[0].id;
  });
  await audit(`admin:${admin.email}`, "product.create", { id, name: d.name });
  return json({ id }, 201);
});
