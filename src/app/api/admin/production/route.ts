import { requireAdmin } from "@/lib/auth";
import { HttpError, handle, json } from "@/lib/http";
import { productionList } from "@/lib/orders";

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const date = new URL(req.url).searchParams.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(422, "Tanggal tidak valid.");
  return json(await productionList(date));
});
