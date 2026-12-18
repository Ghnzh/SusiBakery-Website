// Creates or resets the admin account.
// Usage (bash):       ADMIN_EMAIL=bususi@example.com ADMIN_PASSWORD='a-long-password' npm run admin:create
// Usage (PowerShell): $env:ADMIN_EMAIL="bususi@example.com"; $env:ADMIN_PASSWORD="a-long-password"; npm run admin:create
import { pgOptions } from "./env.mjs";
import pg from "pg";
import bcrypt from "bcryptjs";

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD");
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 10) {
  console.error("Password must be at least 10 characters");
  process.exit(1);
}
const client = new pg.Client(pgOptions());
await client.connect();
const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
await client.query(
  `INSERT INTO admins(email,name,password_hash) VALUES(lower($1),$2,$3)
   ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name`,
  [ADMIN_EMAIL, ADMIN_NAME || "Bu Susi", hash]
);
await client.query("DELETE FROM sessions WHERE admin_id = (SELECT id FROM admins WHERE email = lower($1))", [ADMIN_EMAIL]);
console.log(`admin ${ADMIN_EMAIL.toLowerCase()} ready`);
await client.end();
