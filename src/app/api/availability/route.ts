import { query } from "@/lib/db";
import { handle, json } from "@/lib/http";
import { getAvailability } from "@/lib/orders";

export const GET = handle(async (req: Request) => {
  const ids = (new URL(req.url).searchParams.get("variants") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 50);
  let lead = 1;
  if (ids.length) {
    const r = await query<{ lead: number }>(
      `SELECT COALESCE(max(c.lead_days), 1)::int AS lead FROM product_variants v
         JOIN products p ON p.id = v.product_id JOIN categories c ON c.id = p.category_id WHERE v.id = ANY($1::int[])`,
      [ids]
    );
    lead = r[0]?.lead ?? 1;
  }
  return json(await getAvailability(lead), { headers: { "Cache-Control": "no-store" } });
});
