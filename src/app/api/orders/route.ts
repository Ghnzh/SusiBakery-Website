import { HttpError, handle, json } from "@/lib/http";
import { createOrder } from "@/lib/orders";
import { fieldErrors, orderSchema } from "@/lib/validation";

export const POST = handle(async (req: Request) => {
  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, "Periksa lagi isian formulir.", fieldErrors(parsed.error));
  const { code, whatsapp } = await createOrder(parsed.data);
  return json({ code, whatsapp }, 201);
});
