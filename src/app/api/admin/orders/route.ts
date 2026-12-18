import { requireAdmin } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { listOrders, statusCounts } from "@/lib/orders";

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const [orders, { byStatus, unpaid }] = await Promise.all([
    listOrders({ status: sp.get("status") ?? undefined, date: sp.get("date") ?? undefined, q: sp.get("q") ?? undefined }),
    statusCounts(),
  ]);
  return json({ orders, counts: byStatus, unpaid });
});
