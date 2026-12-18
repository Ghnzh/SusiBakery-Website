import { z } from "zod";
import { audit, requireAdmin } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { HttpError, assertSameOrigin, handle, json } from "@/lib/http";

async function load() {
  const [zones, slots, closed, categories] = await Promise.all([
    query("SELECT id, name, fee, is_active FROM delivery_zones ORDER BY sort, id"),
    query("SELECT id, label, start_time::text, end_time::text, cap, is_active FROM time_slots ORDER BY sort, id"),
    query("SELECT date, reason FROM closed_dates WHERE date >= current_date ORDER BY date"),
    query("SELECT id, name, lead_days FROM categories ORDER BY sort, id"),
  ]);
  return { zones, slots, closed, categories };
}

export const GET = handle(async () => {
  await requireAdmin();
  return json(await load());
});

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:00)?$/);
const schema = z.object({
  zones: z.array(z.object({ id: z.number().int().positive().optional(), name: z.string().trim().min(2).max(80), fee: z.number().int().min(0).max(1_000_000), is_active: z.boolean() })).max(30),
  slots: z.array(z.object({ id: z.number().int().positive().optional(), label: z.string().trim().min(1).max(30), start_time: time, end_time: time, cap: z.number().int().min(1).max(500).nullable(), is_active: z.boolean() })).min(1).max(8),
  closed: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().trim().max(80) })).max(60),
  categories: z.array(z.object({ id: z.number().int().positive(), lead_days: z.number().int().min(0).max(30) })),
});

// Zones and slots that orders refer to are deactivated, never deleted.
export const PUT = handle(async (req: Request) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, parsed.error.issues[0]?.message ?? "Data jadwal tidak valid.");
  const d = parsed.data;
  await transaction(async (db) => {
    const keepZones: number[] = [];
    for (const [i, z] of d.zones.entries()) {
      if (z.id) {
        await db.query("UPDATE delivery_zones SET name=$2, fee=$3, is_active=$4, sort=$5 WHERE id=$1", [z.id, z.name, z.fee, z.is_active, i]);
        keepZones.push(z.id);
      } else {
        const r = await db.query<{ id: number }>("INSERT INTO delivery_zones(name, fee, is_active, sort) VALUES ($1,$2,$3,$4) RETURNING id", [z.name, z.fee, z.is_active, i]);
        keepZones.push(r.rows[0].id);
      }
    }
    await db.query("UPDATE delivery_zones SET is_active = false WHERE NOT (id = ANY($1::int[]))", [keepZones]);
    const keepSlots: number[] = [];
    for (const [i, s] of d.slots.entries()) {
      if (s.id) {
        await db.query("UPDATE time_slots SET label=$2, start_time=$3, end_time=$4, cap=$5, is_active=$6, sort=$7 WHERE id=$1", [s.id, s.label, s.start_time, s.end_time, s.cap, s.is_active, i]);
        keepSlots.push(s.id);
      } else {
        const r = await db.query<{ id: number }>("INSERT INTO time_slots(label, start_time, end_time, cap, is_active, sort) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [s.label, s.start_time, s.end_time, s.cap, s.is_active, i]);
        keepSlots.push(r.rows[0].id);
      }
    }
    await db.query("UPDATE time_slots SET is_active = false WHERE NOT (id = ANY($1::int[]))", [keepSlots]);
    await db.query("DELETE FROM closed_dates WHERE date >= current_date");
    for (const c of d.closed) await db.query("INSERT INTO closed_dates(date, reason) VALUES ($1,$2) ON CONFLICT (date) DO UPDATE SET reason = EXCLUDED.reason", [c.date, c.reason]);
    for (const c of d.categories) await db.query("UPDATE categories SET lead_days = $2 WHERE id = $1", [c.id, c.lead_days]);
  });
  await audit(`admin:${admin.email}`, "schedule.update", d);
  return json(await load());
});
