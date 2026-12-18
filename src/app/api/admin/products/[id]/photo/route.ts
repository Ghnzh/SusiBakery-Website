import { audit, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { HttpError, assertSameOrigin, handle, json } from "@/lib/http";
import { saveProductPhoto } from "@/lib/uploads";

export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const id = Number((await ctx.params).id);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new HttpError(422, "Pilih foto.");
  const url = await saveProductPhoto(file);
  const r = await query("UPDATE products SET photo_url = $2 WHERE id = $1 RETURNING id", [id, url]);
  if (!r.length) throw new HttpError(404, "Produk tidak ditemukan.");
  await audit(`admin:${admin.email}`, "product.photo", { id, url });
  return json({ photoUrl: url });
});
