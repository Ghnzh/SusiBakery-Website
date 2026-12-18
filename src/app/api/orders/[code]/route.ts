import { HttpError, handle, json } from "@/lib/http";
import { getOrderForCustomer } from "@/lib/orders";

export const GET = handle(async (req: Request, ctx: { params: Promise<{ code: string }> }) => {
  const { code } = await ctx.params;
  const wa = new URL(req.url).searchParams.get("wa") ?? "";
  const order = await getOrderForCustomer(code, wa);
  if (!order) throw new HttpError(404, "Pesanan tidak ditemukan. Cek kode dan nomor WhatsApp.");
  const { events: _events, ...publicOrder } = order;
  return json({ order: publicOrder }, { headers: { "Cache-Control": "no-store" } });
});
