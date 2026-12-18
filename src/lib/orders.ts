import "server-only";
import crypto from "node:crypto";
import type { PoolClient } from "pg";
import { pool, query, queryOne, transaction } from "./db";
import { HttpError } from "./http";
import { getSettings, type Settings } from "./settings";
import { dateLong } from "./format";
import { ACTIVE_STATUSES, ADMIN_TRANSITIONS, PRODUCTION_STATUSES, STATUS_LABEL, WAITING_STATUSES, isOrderStatus, type OrderStatus } from "./status";
import { addDays, nowWIB, yymmddWIB } from "./time";
import { normalizeWhatsapp, type OrderInput } from "./validation";

export type CartLine = { variantId: number; qty: number };
export type PricedLine = {
  variantId: number;
  productId: number;
  productName: string;
  variantLabel: string;
  photoUrl: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
  categorySlug: string;
  leadDays: number;
};

type VariantRow = {
  variant_id: number;
  product_id: number;
  product_name: string;
  variant_label: string;
  photo_url: string;
  price: number;
  min_qty: number;
  is_sold_out: boolean;
  price_on_request: boolean;
  p_active: boolean;
  v_active: boolean;
  category_slug: string;
  lead_days: number;
  is_seasonal: boolean;
};

/** Prices a cart from the database. Never trusts client prices. Throws HttpError(422) on any problem. */
export async function priceCart(lines: CartLine[], settings?: Settings, db: Pick<PoolClient, "query"> = pool) {
  const s = settings ?? (await getSettings());
  const merged = new Map<number, number>();
  for (const l of lines) merged.set(l.variantId, (merged.get(l.variantId) ?? 0) + l.qty);
  const ids = [...merged.keys()];
  const { rows } = await db.query<VariantRow>(
    `SELECT v.id AS variant_id, p.id AS product_id, p.name AS product_name, v.label AS variant_label, p.photo_url,
            v.price, p.min_qty, p.is_sold_out, p.price_on_request, p.is_active AS p_active, v.is_active AS v_active,
            c.slug AS category_slug, c.lead_days, c.is_seasonal
       FROM product_variants v JOIN products p ON p.id = v.product_id JOIN categories c ON c.id = p.category_id
      WHERE v.id = ANY($1::int[])`,
    [ids]
  );
  const byId = new Map(rows.map((r) => [r.variant_id, r]));
  const priced: PricedLine[] = [];
  const problems: string[] = [];
  for (const [variantId, qty] of merged) {
    const r = byId.get(variantId);
    if (!r || !r.p_active || !r.v_active) {
      problems.push("Ada produk di keranjang yang sudah tidak tersedia.");
      continue;
    }
    const name = r.variant_label === "Satuan" ? r.product_name : `${r.product_name} (${r.variant_label})`;
    if (r.is_sold_out) problems.push(`${name} sedang habis.`);
    if (r.price_on_request) problems.push(`${name} hanya bisa dipesan lewat WhatsApp.`);
    if (r.is_seasonal && !s.season.hampers_open) problems.push(`${name} sedang tidak dijual.`);
    if (qty < r.min_qty) problems.push(`${name}: minimal pesan ${r.min_qty}.`);
    if (qty > 999) problems.push(`${name}: maksimal 999.`);
    priced.push({
      variantId,
      productId: r.product_id,
      productName: r.product_name,
      variantLabel: r.variant_label,
      photoUrl: r.photo_url,
      unitPrice: r.price,
      qty,
      lineTotal: r.price * qty,
      categorySlug: r.category_slug,
      leadDays: r.lead_days,
    });
  }
  if (problems.length) throw new HttpError(422, problems[0], { items: problems.join(" ") });
  const subtotal = priced.reduce((a, l) => a + l.lineTotal, 0);
  const leadDays = Math.max(0, ...priced.map((l) => l.leadDays));
  return { lines: priced, subtotal, leadDays };
}

/** Earliest date a cart with this lead time can be delivered/picked up (WIB, cut-off aware). */
export function earliestDate(leadDays: number, settings: Settings, now = new Date()): string {
  const { date, time } = nowWIB(now);
  const afterCutoff = time >= settings.ordering.cutoff_time;
  return addDays(date, leadDays + (afterCutoff ? 1 : 0));
}

export type DayAvailability = {
  date: string;
  slots: { id: number; label: string; start: string; end: string; available: boolean; remaining: number | null }[];
};

/** Bookable dates and slots for a cart's lead time. */
export async function getAvailability(leadDays: number): Promise<{ earliest: string; days: DayAvailability[] }> {
  const settings = await getSettings();
  const earliest = earliestDate(leadDays, settings);
  const { date: today } = nowWIB();
  const last = addDays(today, settings.ordering.booking_days + leadDays);
  const [slots, closed, counts] = await Promise.all([
    query<{ id: number; label: string; start_time: string; end_time: string; cap: number | null }>(
      "SELECT id, label, start_time::text, end_time::text, cap FROM time_slots WHERE is_active ORDER BY sort, id"
    ),
    query<{ date: string }>("SELECT date FROM closed_dates WHERE date BETWEEN $1 AND $2", [earliest, last]),
    query<{ delivery_date: string; slot_id: number; n: number }>(
      `SELECT delivery_date, slot_id, count(*)::int AS n FROM orders
        WHERE delivery_date BETWEEN $1 AND $2 AND status = ANY($3::order_status[])
        GROUP BY 1, 2`,
      [earliest, last, ACTIVE_STATUSES]
    ),
  ]);
  const closedSet = new Set(closed.map((c) => c.date));
  const used = new Map(counts.map((c) => [`${c.delivery_date}|${c.slot_id}`, c.n]));
  const days: DayAvailability[] = [];
  for (let d = earliest; d <= last; d = addDays(d, 1)) {
    if (closedSet.has(d)) continue;
    days.push({
      date: d,
      slots: slots.map((s) => {
        const n = used.get(`${d}|${s.id}`) ?? 0;
        const remaining = s.cap == null ? null : Math.max(0, s.cap - n);
        return { id: s.id, label: s.label, start: s.start_time, end: s.end_time, available: remaining !== 0, remaining };
      }),
    });
    if (days.length >= settings.ordering.booking_days) break;
  }
  return { earliest, days };
}

const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L
function newOrderCode(): string {
  const bytes = crypto.randomBytes(4);
  let s = "";
  for (const b of bytes) s += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `SB-${yymmddWIB()}-${s}`;
}

async function logEvent(
  db: Pick<PoolClient, "query">,
  orderId: number,
  from: OrderStatus | null,
  to: OrderStatus,
  actor: string,
  note = ""
) {
  await db.query("INSERT INTO order_events(order_id, from_status, to_status, actor, note) VALUES ($1,$2,$3,$4,$5)", [
    orderId,
    from,
    to,
    actor,
    note,
  ]);
}

/**
 * Creates an order. Re-prices server-side, checks date/slot capacity under a row lock.
 * The order then waits for Bu Susi's confirmation in WhatsApp, where payment is arranged.
 */
export async function createOrder(input: OrderInput): Promise<{ code: string; whatsapp: string }> {
  const settings = await getSettings();
  const whatsapp = normalizeWhatsapp(input.whatsapp)!;

  return transaction(async (db) => {
    const { lines, subtotal, leadDays } = await priceCart(input.items, settings, db);

    const earliest = earliestDate(leadDays, settings);
    const { date: today } = nowWIB();
    const last = addDays(today, settings.ordering.booking_days + leadDays);
    if (input.date < earliest) throw new HttpError(422, "Tanggal terlalu dekat untuk pesanan ini.", { date: `Paling cepat ${dateLong(earliest)}` });
    if (input.date > last) throw new HttpError(422, "Tanggal terlalu jauh.", { date: "Pilih tanggal lain" });
    const closed = await db.query("SELECT 1 FROM closed_dates WHERE date = $1", [input.date]);
    if (closed.rowCount) throw new HttpError(422, "Toko tutup pada tanggal itu.", { date: "Pilih tanggal lain" });

    // Lock the slot row so two orders cannot take its last place at once
    const slot = await db.query<{ cap: number | null; is_active: boolean }>(
      "SELECT cap, is_active FROM time_slots WHERE id = $1 FOR UPDATE",
      [input.slotId]
    );
    if (!slot.rowCount || !slot.rows[0].is_active) throw new HttpError(422, "Jam tidak tersedia.", { slotId: "Pilih jam lain" });
    if (slot.rows[0].cap != null) {
      const used = await db.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM orders WHERE delivery_date = $1 AND slot_id = $2 AND status = ANY($3::order_status[])",
        [input.date, input.slotId, ACTIVE_STATUSES]
      );
      if (used.rows[0].n >= slot.rows[0].cap) throw new HttpError(409, "Jam ini sudah penuh.", { slotId: "Pilih jam lain" });
    }

    let deliveryFee = 0;
    let zoneId: number | null = null;
    const outOfZone = input.fulfillment === "delivery" && input.outOfZone;
    if (input.fulfillment === "delivery" && !outOfZone) {
      const zone = await db.query<{ id: number; fee: number }>(
        "SELECT id, fee FROM delivery_zones WHERE id = $1 AND is_active",
        [input.zoneId]
      );
      if (!zone.rowCount) throw new HttpError(422, "Zona pengiriman tidak valid.", { zoneId: "Pilih zona" });
      deliveryFee = zone.rows[0].fee;
      zoneId = zone.rows[0].id;
    }

    const status: OrderStatus = outOfZone ? "menunggu_ongkir" : "menunggu_konfirmasi";

    let code = "";
    let orderId = 0;
    for (let attempt = 0; attempt < 5; attempt++) {
      code = newOrderCode();
      const res = await db.query<{ id: number }>(
        `INSERT INTO orders(code, status, customer_name, whatsapp, fulfillment, address, zone_id, out_of_zone,
                            delivery_date, slot_id, subtotal, delivery_fee, total, note, card_message)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (code) DO NOTHING RETURNING id`,
        [
          code,
          status,
          input.customerName,
          whatsapp,
          input.fulfillment,
          input.fulfillment === "delivery" ? input.address : "",
          zoneId,
          outOfZone,
          input.date,
          input.slotId,
          subtotal,
          deliveryFee,
          subtotal + deliveryFee,
          input.note,
          input.cardMessage,
        ]
      );
      if (res.rowCount) {
        orderId = res.rows[0].id;
        break;
      }
    }
    if (!orderId) throw new HttpError(500, "Gagal membuat kode pesanan, coba lagi.");

    for (const l of lines) {
      await db.query(
        `INSERT INTO order_items(order_id, variant_id, product_name, variant_label, unit_price, qty, line_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [orderId, l.variantId, l.productName, l.variantLabel, l.unitPrice, l.qty, l.lineTotal]
      );
    }
    await logEvent(db, orderId, null, status, "customer");
    return { code, whatsapp };
  });
}

export type OrderDetail = {
  id: number;
  code: string;
  status: OrderStatus;
  customer_name: string;
  whatsapp: string;
  fulfillment: "pickup" | "delivery";
  address: string;
  zone_name: string | null;
  out_of_zone: boolean;
  delivery_date: string;
  slot_label: string;
  slot_start: string;
  slot_end: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  note: string;
  card_message: string;
  created_at: string;
  paid_at: string | null;
  cancel_reason: string;
  items: { id: number; product_name: string; variant_label: string; unit_price: number; qty: number; line_total: number; photo_url: string }[];
  events: { from_status: OrderStatus | null; to_status: OrderStatus; actor: string; note: string; created_at: string }[];
};

async function loadOrder(where: string, param: unknown): Promise<OrderDetail | null> {
  const o = await queryOne<OrderDetail>(
    `SELECT o.id, o.code, o.status, o.customer_name, o.whatsapp, o.fulfillment, o.address, z.name AS zone_name, o.out_of_zone,
            o.delivery_date, s.label AS slot_label, s.start_time::text AS slot_start, s.end_time::text AS slot_end,
            o.subtotal, o.delivery_fee, o.total, o.note, o.card_message, o.created_at, o.paid_at, o.cancel_reason
       FROM orders o JOIN time_slots s ON s.id = o.slot_id LEFT JOIN delivery_zones z ON z.id = o.zone_id
      WHERE ${where}`,
    [param]
  );
  if (!o) return null;
  const [items, events] = await Promise.all([
    query<OrderDetail["items"][number]>(
      `SELECT i.id, i.product_name, i.variant_label, i.unit_price, i.qty, i.line_total, p.photo_url
         FROM order_items i JOIN product_variants v ON v.id = i.variant_id JOIN products p ON p.id = v.product_id
        WHERE i.order_id = $1 ORDER BY i.id`,
      [o.id]
    ),
    query<OrderDetail["events"][number]>(
      "SELECT from_status, to_status, actor, note, created_at FROM order_events WHERE order_id = $1 ORDER BY id",
      [o.id]
    ),
  ]);
  return { ...o, items, events };
}

/** Customer view: requires the matching WhatsApp number. */
export async function getOrderForCustomer(code: string, wa: string): Promise<OrderDetail | null> {
  const n = normalizeWhatsapp(wa);
  if (!n) return null;
  const o = await loadOrder("o.code = $1", code.toUpperCase());
  if (!o || o.whatsapp !== n) return null;
  return o;
}

export async function getOrderById(id: number) {
  return loadOrder("o.id = $1", id);
}

/** Admin status change, validated against the status machine. */
export async function changeStatus(id: number, to: OrderStatus, actor: string, note = "") {
  await transaction(async (db) => {
    const r = await db.query<{ status: OrderStatus }>("SELECT status FROM orders WHERE id = $1 FOR UPDATE", [id]);
    if (!r.rowCount) throw new HttpError(404, "Pesanan tidak ditemukan.");
    const from = r.rows[0].status;
    if (!ADMIN_TRANSITIONS[from].includes(to)) throw new HttpError(422, `Status tidak bisa diubah dari "${STATUS_LABEL[from]}" ke "${STATUS_LABEL[to]}".`);
    const sets: string[] = ["status = $2"];
    const params: unknown[] = [id, to];
    if (to === "dibatalkan") {
      params.push(note || "Dibatalkan admin");
      sets.push(`cancel_reason = $${params.length}`);
    }
    await db.query(`UPDATE orders SET ${sets.join(", ")} WHERE id = $1`, params);
    await logEvent(db, id, from, to, actor, note);
  });
}

/** Admin marks an order paid (or takes the mark back). Payment itself happens in the WhatsApp chat. */
export async function setPaid(id: number, paid: boolean, actor: string) {
  await transaction(async (db) => {
    const r = await db.query<{ status: OrderStatus; paid: boolean }>(
      "SELECT status, paid_at IS NOT NULL AS paid FROM orders WHERE id = $1 FOR UPDATE",
      [id]
    );
    if (!r.rowCount) throw new HttpError(404, "Pesanan tidak ditemukan.");
    const o = r.rows[0];
    if (o.status === "dibatalkan") throw new HttpError(422, "Pesanan yang dibatalkan tidak bisa diubah.");
    if (o.paid === paid) return;
    await db.query(`UPDATE orders SET paid_at = ${paid ? "now()" : "NULL"} WHERE id = $1`, [id]);
    await logEvent(db, id, o.status, o.status, actor, paid ? "Ditandai lunas" : "Tanda lunas dibatalkan");
  });
}

/** Admin sets the delivery fee for an out-of-zone order, which moves it on to confirmation. */
export async function setDeliveryFee(id: number, fee: number, actor: string) {
  await transaction(async (db) => {
    const r = await db.query<{ status: OrderStatus }>("SELECT status FROM orders WHERE id = $1 FOR UPDATE", [id]);
    if (!r.rowCount) throw new HttpError(404, "Pesanan tidak ditemukan.");
    if (r.rows[0].status !== "menunggu_ongkir") throw new HttpError(422, "Ongkir hanya bisa diisi saat status menunggu konfirmasi ongkir.");
    await db.query("UPDATE orders SET delivery_fee = $2, total = subtotal + $2, status = 'menunggu_konfirmasi' WHERE id = $1", [id, fee]);
    await logEvent(db, id, "menunggu_ongkir", "menunggu_konfirmasi", actor, `Ongkir ditetapkan Rp ${fee}`);
  });
}

export type OrderListRow = {
  id: number;
  code: string;
  status: OrderStatus;
  customer_name: string;
  whatsapp: string;
  fulfillment: "pickup" | "delivery";
  delivery_date: string;
  slot_label: string;
  total: number;
  created_at: string;
  item_summary: string;
  is_paid: boolean;
};

/** Filters: perlu_tindakan, aktif, belum_lunas, semua, or one status. Unknown filters show everything. */
export async function listOrders(opts: { status?: string; date?: string; q?: string }) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.status === "perlu_tindakan") {
    params.push(WAITING_STATUSES);
    where.push(`o.status = ANY($${params.length}::order_status[])`);
  } else if (opts.status === "aktif") {
    where.push("o.status NOT IN ('selesai','dibatalkan')");
  } else if (opts.status === "belum_lunas") {
    where.push("o.status NOT IN ('selesai','dibatalkan') AND o.paid_at IS NULL");
  } else if (opts.status && isOrderStatus(opts.status)) {
    params.push(opts.status);
    where.push(`o.status = $${params.length}::order_status`);
  }
  if (opts.date) {
    params.push(opts.date);
    where.push(`o.delivery_date = $${params.length}`);
  }
  if (opts.q) {
    params.push(`%${opts.q}%`);
    where.push(`(o.code ILIKE $${params.length} OR o.customer_name ILIKE $${params.length} OR o.whatsapp ILIKE $${params.length})`);
  }
  return query<OrderListRow>(
    `SELECT o.id, o.code, o.status, o.customer_name, o.whatsapp, o.fulfillment, o.delivery_date, s.label AS slot_label,
            o.total, o.created_at, o.paid_at IS NOT NULL AS is_paid,
            (SELECT string_agg(i.qty || '× ' || i.product_name || CASE WHEN i.variant_label <> 'Satuan' THEN ' ' || i.variant_label ELSE '' END, ', ' ORDER BY i.id)
               FROM order_items i WHERE i.order_id = o.id) AS item_summary
       FROM orders o JOIN time_slots s ON s.id = o.slot_id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY o.delivery_date ASC, s.sort ASC, o.created_at ASC
      LIMIT 300`,
    params
  );
}

/** Open orders per status, plus how many open orders are not marked paid yet. */
export async function statusCounts() {
  const rows = await query<{ status: OrderStatus; n: number; unpaid: number }>(
    `SELECT status, count(*)::int AS n, count(*) FILTER (WHERE paid_at IS NULL)::int AS unpaid
       FROM orders WHERE status NOT IN ('selesai','dibatalkan') GROUP BY status`
  );
  return {
    byStatus: Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<OrderStatus, number>>,
    unpaid: rows.reduce((a, r) => a + r.unpaid, 0),
  };
}

export type ProductionRow = { category: string; product: string; variant: string; qty: number; pickup: number; delivery: number };

/** Daily production list: quantity per variant for one date; hampers expanded into their jars. */
export async function productionList(date: string) {
  const statuses = PRODUCTION_STATUSES;
  const rows = await query<ProductionRow>(
    `WITH lines AS (
        SELECT i.variant_id, i.qty, o.fulfillment FROM order_items i JOIN orders o ON o.id = i.order_id
         WHERE o.delivery_date = $1 AND o.status = ANY($2::order_status[])
     ), expanded AS (
        SELECT COALESCE(b.item_variant_id, l.variant_id) AS variant_id, l.qty * COALESCE(b.qty, 1) AS qty, l.fulfillment
          FROM lines l LEFT JOIN bundle_items b ON b.bundle_variant_id = l.variant_id
     )
     SELECT c.name AS category, p.name AS product, v.label AS variant,
            sum(e.qty)::int AS qty,
            sum(CASE WHEN e.fulfillment = 'pickup' THEN e.qty ELSE 0 END)::int AS pickup,
            sum(CASE WHEN e.fulfillment = 'delivery' THEN e.qty ELSE 0 END)::int AS delivery
       FROM expanded e JOIN product_variants v ON v.id = e.variant_id JOIN products p ON p.id = v.product_id
       JOIN categories c ON c.id = p.category_id
      GROUP BY c.sort, c.name, p.sort, p.name, v.sort, v.label
      ORDER BY c.sort, p.sort, v.sort`,
    [date, statuses]
  );
  const hampers = await query<{ product: string; qty: number }>(
    `SELECT p.name AS product, sum(i.qty)::int AS qty
       FROM order_items i JOIN orders o ON o.id = i.order_id JOIN product_variants v ON v.id = i.variant_id
       JOIN products p ON p.id = v.product_id
      WHERE o.delivery_date = $1 AND o.status = ANY($2::order_status[])
        AND EXISTS (SELECT 1 FROM bundle_items b WHERE b.bundle_variant_id = i.variant_id)
      GROUP BY p.sort, p.name ORDER BY p.sort`,
    [date, statuses]
  );
  const orders = await query<{ n: number }>(
    "SELECT count(*)::int AS n FROM orders WHERE delivery_date = $1 AND status = ANY($2::order_status[])",
    [date, statuses]
  );
  return { rows, hampers, orderCount: orders[0]?.n ?? 0 };
}
