import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { HttpError } from "./http";

const MAX_BYTES = 5 * 1024 * 1024;
export const UPLOAD_ROOT = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./uploads");

function sniff(buf: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

const BUCKET = "products";
type Storage = ReturnType<typeof createClient>["storage"];

/** Supabase Storage when SUPABASE_URL and SUPABASE_SECRET_KEY are set, as on Vercel (whose disk is read-only). */
function supabaseStorage(): Storage | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
}

async function storeInSupabase(storage: Storage, name: string, body: Buffer): Promise<string> {
  const put = () => storage.from(BUCKET).upload(name, body, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  let { error } = await put();
  if (error && /bucket not found/i.test(error.message)) {
    // First photo ever: create the public bucket the product photos live in
    const made = await storage.createBucket(BUCKET, { public: true, fileSizeLimit: MAX_BYTES, allowedMimeTypes: ["image/webp"] });
    if (made.error && !/already exists/i.test(made.error.message)) error = made.error;
    else ({ error } = await put());
  }
  if (error) {
    console.error("Supabase Storage upload failed:", error.message);
    throw new HttpError(502, "Foto gagal disimpan. Tunggu sebentar, lalu coba lagi.");
  }
  return storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
}

/**
 * Stores a product photo uploaded by the admin (the only upload the site takes). Validates by content
 * (not by file name), re-encodes to WebP at most 1200 px (strips metadata) and returns its public URL:
 * in Supabase Storage when it is configured, otherwise under UPLOAD_DIR on this machine's disk.
 */
export async function saveProductPhoto(file: File): Promise<string> {
  if (file.size === 0) throw new HttpError(422, "File kosong.");
  if (file.size > MAX_BYTES) throw new HttpError(413, "Ukuran file maksimal 5 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!sniff(buf)) throw new HttpError(415, "Format foto harus JPG, PNG, atau WebP.");
  let out: Buffer;
  try {
    out = await sharp(buf).rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw new HttpError(415, "Gambar tidak bisa dibaca.");
  }
  const name = `${crypto.randomUUID()}.webp`;
  const storage = supabaseStorage();
  if (storage) return storeInSupabase(storage, name, out);
  if (process.env.VERCEL) throw new HttpError(503, "Penyimpanan foto belum diatur: isi SUPABASE_URL dan SUPABASE_SECRET_KEY di Vercel.");

  const dir = "public/products";
  await fs.mkdir(path.join(/* turbopackIgnore: true */ UPLOAD_ROOT, dir), { recursive: true });
  await fs.writeFile(path.join(/* turbopackIgnore: true */ UPLOAD_ROOT, dir, name), out);
  return `/media/products/${name}`;
}

/** Reads a stored file; refuses paths that escape the upload root. */
export async function readUpload(relPath: string): Promise<Buffer> {
  const full = path.resolve(/* turbopackIgnore: true */ UPLOAD_ROOT, relPath);
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) throw new HttpError(400, "Path tidak valid.");
  try {
    return await fs.readFile(full);
  } catch {
    throw new HttpError(404, "File tidak ditemukan.");
  }
}
