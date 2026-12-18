import { z } from "zod";
import { audit, requireAdmin } from "@/lib/auth";
import { HttpError, assertSameOrigin, handle, json } from "@/lib/http";
import { changeStatus, getOrderById, setDeliveryFee, setPaid } from "@/lib/orders";
import { ORDER_STATUSES } from "@/lib/status";

const patchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), to: z.enum(ORDER_STATUSES), note: z.string().max(300).optional() }),
  z.object({ action: z.literal("fee"), fee: z.number().int().min(0).max(1_000_000) }),
  z.object({ action: z.literal("paid"), paid: z.boolean() }),
]);

async function idOf(ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "ID tidak valid.");
  return id;
}

export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const order = await getOrderById(await idOf(ctx));
  if (!order) throw new HttpError(404, "Pesanan tidak ditemukan.");
  return json({ order });
});

export const PATCH = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const id = await idOf(ctx);
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, "Permintaan tidak valid.");
  const actor = `admin:${admin.email}`;
  if (parsed.data.action === "status") await changeStatus(id, parsed.data.to, actor, parsed.data.note ?? "");
  else if (parsed.data.action === "paid") await setPaid(id, parsed.data.paid, actor);
  else await setDeliveryFee(id, parsed.data.fee, actor);
  await audit(actor, `order.${parsed.data.action}`, { id, ...parsed.data });
  return json({ order: await getOrderById(id) });
});
