import { getCatalog } from "@/lib/catalog";
import { handle, json } from "@/lib/http";

export const GET = handle(async () => {
  const categories = await getCatalog();
  return json({ categories }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
});
