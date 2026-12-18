import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query, queryOne } from "./db";
import { HttpError } from "./http";

const COOKIE = "sb_admin";
const SESSION_DAYS = 7;
const MAX_ATTEMPTS = 10; // per IP per 15 minutes

export type Admin = { id: number; email: string; name: string };

let dummyHash: string | null = null;
const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export async function login(email: string, password: string, ip: string, secure: boolean): Promise<Admin> {
  const recent = await queryOne<{ n: number }>(
    "SELECT count(*)::int AS n FROM login_attempts WHERE ip = $1 AND created_at > now() - interval '15 minutes'",
    [ip]
  );
  if ((recent?.n ?? 0) >= MAX_ATTEMPTS) throw new HttpError(429, "Terlalu banyak percobaan. Coba lagi 15 menit lagi.");

  const admin = await queryOne<Admin & { password_hash: string }>(
    "SELECT id, email, name, password_hash FROM admins WHERE email = lower($1)",
    [email.trim()]
  );
  // Always run bcrypt so response time does not reveal whether the email exists
  dummyHash ??= await bcrypt.hash("not-a-real-password", 12);
  const ok = await bcrypt.compare(password, admin?.password_hash ?? dummyHash);
  if (!admin || !ok) {
    await query("INSERT INTO login_attempts(ip) VALUES ($1)", [ip]);
    throw new HttpError(401, "Email atau kata sandi salah.");
  }
  await query("DELETE FROM login_attempts WHERE ip = $1", [ip]);

  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await query("INSERT INTO sessions(token_hash, admin_id, expires_at) VALUES ($1, $2, $3)", [sha256(token), admin.id, expires]);
  await query("DELETE FROM sessions WHERE expires_at < now()");
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure, // true behind HTTPS (the proxy or host sets x-forwarded-proto); false only for local http testing
    sameSite: "lax",
    path: "/",
    expires,
  });
  return { id: admin.id, email: admin.email, name: admin.name };
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
  jar.delete(COOKIE);
}

export async function currentAdmin(): Promise<Admin | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  return queryOne<Admin>(
    `SELECT a.id, a.email, a.name FROM sessions s JOIN admins a ON a.id = s.admin_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)]
  );
}

/** For admin API routes. */
export async function requireAdmin(): Promise<Admin> {
  const a = await currentAdmin();
  if (!a) throw new HttpError(401, "Silakan masuk sebagai admin.");
  return a;
}

/** For admin pages. */
export async function requireAdminPage(): Promise<Admin> {
  const a = await currentAdmin();
  if (!a) redirect("/admin/login");
  return a;
}

export async function audit(actor: string, action: string, detail: unknown = {}) {
  await query("INSERT INTO audit_log(actor, action, detail) VALUES ($1, $2, $3)", [actor, action, JSON.stringify(detail)]);
}
