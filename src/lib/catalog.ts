import "server-only";
import { query } from "./db";
import { getSettings } from "./settings";

export type Variant = { id: number; label: string; price: number };
export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  unitNote: string;
  photoUrl: string;
  minQty: number;
  soldOut: boolean;
  priceOnRequest: boolean;
  featured: boolean;
  isActive: boolean;
  categorySlug: string;
  categoryName: string;
  variants: Variant[];
  /** Lowest variant price, for "mulai Rp …" */
  fromPrice: number;
};
export type Category = {
  id: number;
  slug: string;
  name: string;
  description: string;
  leadDays: number;
  isSeasonal: boolean;
  products: Product[];
};

type Row = {
  c_id: number;
  c_slug: string;
  c_name: string;
  c_description: string;
  lead_days: number;
  is_seasonal: boolean;
  p_id: number | null;
  p_slug: string;
  p_name: string;
  p_description: string;
  unit_note: string;
  photo_url: string;
  min_qty: number;
  is_sold_out: boolean;
  price_on_request: boolean;
  is_featured: boolean;
  is_active: boolean;
  variants: Variant[] | null;
};

/**
 * Full catalog grouped by category.
 * Storefront: active products only, seasonal categories hidden when the season is closed.
 * Admin (`admin: true`): everything.
 */
export async function getCatalog(opts: { admin?: boolean } = {}): Promise<Category[]> {
  const settings = await getSettings();
  const rows = await query<Row>(
    `SELECT c.id AS c_id, c.slug AS c_slug, c.name AS c_name, c.description AS c_description, c.lead_days, c.is_seasonal,
            p.id AS p_id, p.slug AS p_slug, p.name AS p_name, p.description AS p_description, p.unit_note, p.photo_url,
            p.min_qty, p.is_sold_out, p.price_on_request, p.is_featured, p.is_active,
            (SELECT json_agg(json_build_object('id', v.id, 'label', v.label, 'price', v.price) ORDER BY v.sort, v.id)
               FROM product_variants v WHERE v.product_id = p.id AND v.is_active) AS variants
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id ${opts.admin ? "" : "AND p.is_active"}
      ORDER BY c.sort, c.id, p.sort, p.id`
  );
  const cats: Category[] = [];
  const byId = new Map<number, Category>();
  for (const r of rows) {
    if (!opts.admin && r.is_seasonal && !settings.season.hampers_open) continue;
    let cat = byId.get(r.c_id);
    if (!cat) {
      cat = {
        id: r.c_id,
        slug: r.c_slug,
        name: r.c_name,
        description: r.c_description,
        leadDays: r.lead_days,
        isSeasonal: r.is_seasonal,
        products: [],
      };
      byId.set(r.c_id, cat);
      cats.push(cat);
    }
    if (r.p_id == null) continue;
    const variants = r.variants ?? [];
    cat.products.push({
      id: r.p_id,
      slug: r.p_slug,
      name: r.p_name,
      description: r.p_description,
      unitNote: r.unit_note,
      photoUrl: r.photo_url,
      minQty: r.min_qty,
      soldOut: r.is_sold_out,
      priceOnRequest: r.price_on_request,
      featured: r.is_featured,
      isActive: r.is_active,
      categorySlug: r.c_slug,
      categoryName: r.c_name,
      variants,
      fromPrice: variants.length ? Math.min(...variants.map((v) => v.price)) : 0,
    });
  }
  return cats;
}

export async function getZones() {
  return query<{ id: number; name: string; fee: number }>(
    "SELECT id, name, fee FROM delivery_zones WHERE is_active ORDER BY sort, id"
  );
}
