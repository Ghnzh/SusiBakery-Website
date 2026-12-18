import { z } from "zod";
import { audit, requireAdmin } from "@/lib/auth";
import { HttpError, assertSameOrigin, handle, json } from "@/lib/http";
import { getSettings, saveSetting } from "@/lib/settings";
import { normalizeWhatsapp } from "@/lib/validation";

export const GET = handle(async () => {
  await requireAdmin();
  return json({ settings: await getSettings() });
});

const wa = z.string().transform((s, ctx) => {
  const n = normalizeWhatsapp(s);
  if (!n) ctx.addIssue({ code: "custom", message: `Nomor tidak valid: ${s}` });
  return n ?? "";
});

const schema = z.object({
  shop: z.object({
    name: z.string().trim().min(2).max(60),
    tagline: z.string().trim().max(80),
    order_whatsapp: wa,
    whatsapp_numbers: z.array(wa).max(4),
    instagram: z.string().trim().max(40).transform((s) => s.replace(/^@/, "")),
    address: z.string().trim().max(300),
    hours: z.string().trim().max(120),
  }),
  ordering: z.object({
    cutoff_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    booking_days: z.number().int().min(1).max(60),
  }),
  season: z.object({ hampers_open: z.boolean() }),
});

export const PUT = handle(async (req: Request) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, parsed.error.issues[0]?.message ?? "Pengaturan tidak valid.");
  for (const key of ["shop", "ordering", "season"] as const) await saveSetting(key, parsed.data[key] as never);
  await audit(`admin:${admin.email}`, "settings.update", parsed.data);
  return json({ settings: await getSettings() });
});
