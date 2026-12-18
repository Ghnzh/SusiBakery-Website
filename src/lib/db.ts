import "server-only";
import tls from "node:tls";
import { Pool, type PoolClient, type PoolConfig, type QueryResultRow, types } from "pg";

// Return DATE columns as plain "YYYY-MM-DD" strings (no timezone shifting).
types.setTypeParser(1082, (v) => v);

/**
 * DATABASE_CA_CERT as PEM. Accepts the certificate file's text as is, with "\n" escapes, or only the base64 body
 * (pasted without its BEGIN/END lines). Same logic as caFromEnv() in scripts/env.mjs.
 */
function caFromEnv(): string | undefined {
  const raw = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n").trim();
  if (!raw) return undefined;
  if (raw.includes("-----BEGIN")) return raw;
  const body = raw.replace(/\s+/g, "");
  return `-----BEGIN CERTIFICATE-----\n${body.match(/.{1,64}/g)?.join("\n")}\n-----END CERTIFICATE-----`;
}

/**
 * Connection options from DATABASE_URL. Hosted databases such as Supabase sign their certificate with their own
 * CA, which Node does not know: put that CA (PEM) in DATABASE_CA_CERT and the server is verified against it as
 * well as the public roots. sslmode is dropped from the URL then, since pg lets it override these options.
 * Same logic as pgOptions() in scripts/env.mjs.
 */
function connectionOptions(): PoolConfig {
  const url = process.env.DATABASE_URL;
  const ca = caFromEnv();
  if (!url || !ca) return { connectionString: url };
  const u = new URL(url);
  u.searchParams.delete("sslmode");
  u.searchParams.delete("uselibpqcompat");
  return { connectionString: u.toString(), ssl: { ca: [...tls.rootCertificates, ca] } };
}

const globalForPool = globalThis as unknown as { __susiPool?: Pool };

export const pool = globalForPool.__susiPool ?? new Pool({ ...connectionOptions(), max: 10, idleTimeoutMillis: 30_000 });

if (process.env.NODE_ENV !== "production") globalForPool.__susiPool = pool;

export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
