import { handle, HttpError } from "@/lib/http";
import { readUpload } from "@/lib/uploads";

// Serves uploaded product photos from UPLOAD_DIR/public.
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ path: string[] }> }) => {
  const { path } = await ctx.params;
  if (path.some((p) => p === ".." || p.includes("/") || p.includes("\\"))) throw new HttpError(400, "Path tidak valid.");
  const rel = ["public", ...path].join("/");
  const buf = await readUpload(rel);
  const type = rel.endsWith(".webp") ? "image/webp" : rel.endsWith(".png") ? "image/png" : "image/jpeg";
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
});
