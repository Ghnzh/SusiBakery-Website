// Loads .env.local and .env from the project folder, like `next start` does, so `npm run db:*` and
// `npm run admin:create` work without exporting DATABASE_URL first. Variables already set in the
// shell win over the files, and .env.local wins over .env.
// To run a script against the hosted database instead, pass its settings file first, e.g.
//   node --env-file=.env.production scripts/create-admin.mjs
import fs from "node:fs";
import tls from "node:tls";

for (const file of [".env.local", ".env"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

/**
 * DATABASE_CA_CERT as PEM. Accepts the certificate file's text as is, with "\n" escapes, or only the base64 body
 * (pasted without its BEGIN/END lines). Same logic as caFromEnv() in src/lib/db.ts.
 */
function caFromEnv() {
  const raw = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n").trim();
  if (!raw) return undefined;
  if (raw.includes("-----BEGIN")) return raw;
  const body = raw.replace(/\s+/g, "");
  return `-----BEGIN CERTIFICATE-----\n${body.match(/.{1,64}/g)?.join("\n")}\n-----END CERTIFICATE-----`;
}

/**
 * pg connection options from DATABASE_URL, verifying the server against DATABASE_CA_CERT when it is set
 * (needed for Supabase). Same logic as connectionOptions() in src/lib/db.ts.
 */
export function pgOptions() {
  const url = process.env.DATABASE_URL;
  const ca = caFromEnv();
  if (!url || !ca) return { connectionString: url };
  const u = new URL(url);
  u.searchParams.delete("sslmode");
  u.searchParams.delete("uselibpqcompat");
  return { connectionString: u.toString(), ssl: { ca: [...tls.rootCertificates, ca] } };
}
