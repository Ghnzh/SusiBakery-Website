import { logout } from "@/lib/auth";
import { assertSameOrigin, handle, json } from "@/lib/http";

export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  await logout();
  return json({ ok: true });
});
