import "server-only";
import { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>
  ) {
    super(message);
  }
}

export function json<T>(data: T, init?: number | ResponseInit) {
  return NextResponse.json(data, typeof init === "number" ? { status: init } : init);
}

/** Largest request body the API accepts: a 5 MB product photo plus form overhead. */
const MAX_BODY_BYTES = 6 * 1024 * 1024;

/**
 * Wraps a route handler so thrown HttpErrors become JSON error responses.
 * Also refuses oversized bodies up front, since there may be no proxy in front of the app to do it.
 */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      const req = args[0];
      if (req instanceof Request && Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
        throw new HttpError(413, "Data yang dikirim terlalu besar.");
      }
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) {
        return json({ error: err.message, fields: err.fields }, err.status);
      }
      console.error(err);
      return json({ error: "Terjadi kesalahan di server. Tunggu sebentar, lalu coba lagi." }, 500);
    }
  };
}

/** Rejects cross-site state-changing requests (admin API CSRF guard). */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // same-origin fetches from older browsers / server calls
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw new HttpError(403, "Permintaan ditolak");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(403, "Permintaan ditolak");
  }
}

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}
