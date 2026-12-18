// Backs up the database and the uploaded product photos into backups/<date-time>/ and deletes
// backups older than 14 days. Usage: npm run db:backup
// Run it daily: cron on Linux (0 2 * * * cd /srv/susi-bakery && npm run db:backup),
// Task Scheduler on Windows. Copy the backups folder off the server now and then.
// Needs pg_dump from PostgreSQL (same major version as the server or newer) on PATH, or PG_DUMP set to its path.
// Restore: pg_restore --clean --if-exists --no-owner -d "<DATABASE_URL>" backups/<date-time>/database.dump
//          and copy backups/<date-time>/uploads back to UPLOAD_DIR.
import "./env.mjs";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const KEEP_DAYS = 14;
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

// Pass the connection to pg_dump through libpq variables so the password never shows up in the process list
const u = new URL(url);
const pgEnv = {
  ...process.env,
  PGHOST: u.hostname,
  PGPORT: u.port || "5432",
  PGUSER: decodeURIComponent(u.username),
  PGPASSWORD: decodeURIComponent(u.password),
  PGDATABASE: decodeURIComponent(u.pathname.slice(1)),
};
if (u.searchParams.get("sslmode")) pgEnv.PGSSLMODE = u.searchParams.get("sslmode");

const pad = (n) => String(n).padStart(2, "0");
const now = new Date();
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
const root = path.resolve("backups");
const dest = path.join(root, stamp);
fs.mkdirSync(root, { recursive: true });
fs.mkdirSync(dest); // throws if it exists, so a failed run below only ever removes its own folder

const dump = spawnSync(process.env.PG_DUMP || "pg_dump", ["--format=custom", "--no-owner", `--file=${path.join(dest, "database.dump")}`], {
  env: pgEnv,
  stdio: "inherit",
});
if (dump.error || dump.status !== 0) {
  fs.rmSync(dest, { recursive: true, force: true });
  console.error(dump.error?.code === "ENOENT" ? "pg_dump not found: install the PostgreSQL client tools or set PG_DUMP" : "pg_dump failed");
  process.exit(1);
}

const uploads = path.resolve(process.env.UPLOAD_DIR || "./uploads");
if (fs.existsSync(uploads)) fs.cpSync(uploads, path.join(dest, "uploads"), { recursive: true });

const cutoff = Date.now() - KEEP_DAYS * 86400_000;
for (const name of fs.readdirSync(root)) {
  const dir = path.join(root, name);
  if (name !== stamp && fs.statSync(dir).isDirectory() && fs.statSync(dir).mtimeMs < cutoff) fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`backup saved to ${path.relative(process.cwd(), dest)}`);
