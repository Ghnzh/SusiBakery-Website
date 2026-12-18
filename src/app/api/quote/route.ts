import { query } from "@/lib/db";
import { HttpError, handle, json } from "@/lib/http";
import { priceCart } from "@/lib/orders";
import { fieldErrors, quoteSchema } from "@/lib/validation";

export const POST = handle(async (req: Request) => {
  const parsed = quoteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, "Data keranjang tidak valid.", fieldErrors(parsed.error));
  const { items, fulfillment, zoneId, outOfZone } = parsed.data;
  const { lines, subtotal, leadDays } = await priceCart(items);
  let deliveryFee = 0;
  let feePending = false;
  if (fulfillment === "delivery") {
    if (outOfZone) feePending = true;
    else if (zoneId) {
      const z = await query<{ fee: number }>("SELECT fee FROM delivery_zones WHERE id = $1 AND is_active", [zoneId]);
      deliveryFee = z[0]?.fee ?? 0;
    }
  }
  return json({ lines, subtotal, deliveryFee, feePending, total: subtotal + deliveryFee, leadDays });
});
