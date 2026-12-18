"use client";

/** Small JSON fetch helper for the admin panel. Throws Error(message) on non-2xx. */
export async function api<T = unknown>(path: string, method: string = "GET", body?: unknown): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(path, {
    method,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body ? (isForm ? (body as FormData) : JSON.stringify(body)) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Sesi habis");
  }
  // A 413 from the host itself (Vercel takes at most 4.5 MB per request) comes without our JSON body
  if (!res.ok) throw new Error((data as { error?: string }).error ?? (res.status === 413 ? "Ukuran file terlalu besar." : "Gagal menyimpan"));
  return data as T;
}
