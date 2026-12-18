import { z } from "zod";
import { login } from "@/lib/auth";
import { HttpError, assertSameOrigin, clientIp, handle, json } from "@/lib/http";

const schema = z.object({ email: z.string().email(), password: z.string().min(1).max(200) });

export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw new HttpError(422, "Isi email dan kata sandi.");
  const secure = req.headers.get("x-forwarded-proto") === "https" || new URL(req.url).protocol === "https:";
  const admin = await login(parsed.data.email, parsed.data.password, clientIp(req), secure);
  return json({ admin });
});
