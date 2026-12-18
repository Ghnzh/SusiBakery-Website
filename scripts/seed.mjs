// Seeds the real Susi Bakery catalog (from the Kue Bu Susi price lists and Lebaran flyers)
// plus default settings. Safe to run once: it stops if categories already exist.
// Usage: npm run db:seed
import { pgOptions } from "./env.mjs";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const client = new pg.Client(pgOptions());
await client.connect();

const img = (k) => `/images/products/${k}.webp`;

const categories = [
  { slug: "kue-kering", name: "Kue Kering", description: "Toples 250 g & 500 g", lead_days: 2, sort: 1 },
  { slug: "kue-basah", name: "Kue Basah", description: "Harga per biji / potong", lead_days: 1, sort: 2 },
  { slug: "gorengan", name: "Gorengan & Donat", description: "Harga per biji", lead_days: 1, sort: 3 },
  { slug: "hampers", name: "Hampers Lebaran", description: "Termasuk kotak & kartu ucapan gratis", lead_days: 3, is_seasonal: true, sort: 4 },
];

// [category, slug, name, unit_note, photo, variants[[label, price]], opts]
const products = [
  ["kue-kering", "nastar", "Nastar", "Toples 500 g · 250 g", "nastar", [["500 g", 70000], ["250 g", 35000]], { featured: true, desc: "Nastar lembut isi selai nanas, dihias cengkih." }],
  ["kue-kering", "kastengel", "Kastengel", "Toples 500 g · 250 g", "kastengel", [["500 g", 75000], ["250 g", 37500]], { featured: true, desc: "Kue keju gurih dengan taburan keju di atasnya." }],
  ["kue-kering", "lidah-kucing", "Lidah Kucing", "Toples 500 g · 250 g", "lidah-kucing", [["500 g", 60000], ["250 g", 30000]], { featured: true, desc: "Tipis, renyah dan wangi butter." }],
  ["kue-kering", "semprit-keju", "Semprit Keju", "Toples 500 g · 250 g", "semprit-keju", [["500 g", 60000], ["250 g", 30000]], { featured: true, desc: "Semprit renyah dengan rasa keju." }],
  ["kue-kering", "kue-mawar", "Kue Mawar", "Toples 500 g · 250 g", "kue-mawar", [["500 g", 50000], ["250 g", 25000]], { featured: true, desc: "Kue semprit berbentuk bunga mawar dengan hiasan cokelat." }],

  ["kue-basah", "lemper-ayam", "Lemper Ayam", "Per biji", "lemper", [["Satuan", 4000]], { featured: true }],
  ["kue-basah", "sosis-solo", "Sosis Solo", "Per biji", "sosis-solo", [["Satuan", 4000]], { featured: true }],
  ["kue-basah", "kue-tok", "Kue Tok", "Per biji", "kue-tok", [["Satuan", 4000]], {}],
  ["kue-basah", "putu-ayu", "Putu Ayu", "Per biji", "putu-ayu", [["Satuan", 4000]], { featured: true }],
  ["kue-basah", "pastel-telur", "Pastel dengan Telur", "Per biji", "pastel", [["Satuan", 4000]], {}],
  ["kue-basah", "pastel", "Pastel tanpa Telur", "Per biji", "pastel", [["Satuan", 3500]], {}],
  ["kue-basah", "rainbow-kukus", "Rainbow Kukus", "Per potong", "rainbow-kukus", [["Satuan", 3500]], { featured: true }],
  ["kue-basah", "zebra-kukus", "Zebra Kukus", "Per potong", "zebra-cokelat", [["Satuan", 3500]], { featured: true }],
  ["kue-basah", "zebra-panggang", "Zebra Panggang", "Per potong", "zebra-panggang", [["Satuan", 3500]], {}],
  ["kue-basah", "kue-spiku", "Kue Spiku", "Per potong", "kue-spiku", [["Satuan", 3500]], {}],
  ["kue-basah", "putu-pelangi", "Putu Pelangi", "Per biji", "putu-pelangi", [["Satuan", 3500]], {}],
  ["kue-basah", "pie-buah", "Pie Buah", "Per biji", "pie-buah", [["Satuan", 3500]], {}],
  ["kue-basah", "apem", "Apem", "Per biji", "apem", [["Satuan", 3500]], {}],
  ["kue-basah", "roti-kukus", "Roti Kukus", "Per biji", "roti-kukus", [["Satuan", 3000]], {}],
  ["kue-basah", "kue-boneka", "Kue Boneka", "Harga via WhatsApp", "kue-boneka", [["Satuan", 0]], { onRequest: true }],
  ["kue-basah", "kue-kelinci", "Kue Kelinci", "Harga via WhatsApp", "kue-kelinci", [["Satuan", 0]], { onRequest: true }],
  ["kue-basah", "kue-semangka", "Kue Semangka", "Harga via WhatsApp", "kue-semangka", [["Satuan", 0]], { onRequest: true }],
  ["kue-basah", "zebra-hijau", "Zebra Hijau", "Harga via WhatsApp", "zebra-hijau", [["Satuan", 0]], { onRequest: true }],

  ["gorengan", "risol-sayur", "Risol Sayur", "Per biji", "risol", [["Satuan", 3500]], {}],
  ["gorengan", "risol-mayo", "Risol Mayo (tanpa keju)", "Per biji", "risoles-piring", [["Satuan", 3500]], {}],
  ["gorengan", "donat-meses", "Donat Meses", "Per biji", "donat-meses", [["Satuan", 3500]], {}],
  ["gorengan", "tahu-fantasi", "Tahu Fantasi", "Besar Rp 3.000 · Kecil Rp 2.000", "tahu-fantasi", [["Besar", 3000], ["Kecil", 2000]], {}],

  ["hampers", "paket-a", "Paket A", "Nastar, Semprit Keju, Lidah Kucing, Kue Mawar · @250 g", "hampers-lebaran", [["Paket", 115000]], { featured: true, bundle: [["nastar", "250 g", 1], ["semprit-keju", "250 g", 1], ["lidah-kucing", "250 g", 1], ["kue-mawar", "250 g", 1]] }],
  ["hampers", "paket-b", "Paket B", "Nastar & Kue Mawar · @250 g", "hampers-box", [["Paket", 57500]], { featured: true, bundle: [["nastar", "250 g", 1], ["kue-mawar", "250 g", 1]] }],
  ["hampers", "paket-c", "Paket C", "Nastar, Lidah Kucing, Semprit Keju · @500 g", "toples-nastar", [["Paket", 180000]], { featured: true, bundle: [["nastar", "500 g", 1], ["lidah-kucing", "500 g", 1], ["semprit-keju", "500 g", 1]] }],
  ["hampers", "paket-d", "Paket D", "Nastar & Lidah Kucing · @500 g", "toples-stok", [["Paket", 125000]], { featured: true, bundle: [["nastar", "500 g", 1], ["lidah-kucing", "500 g", 1]] }],
];

const settings = {
  shop: {
    name: "Susi Bakery",
    tagline: "Snack · Cake · Cookies",
    order_whatsapp: "6282237855178",
    whatsapp_numbers: ["6282237855178", "6285854993949"],
    instagram: "susibakery_",
    address: "",
    hours: "",
  },
  ordering: { cutoff_time: "20:00", booking_days: 14 },
  season: { hampers_open: true },
};

try {
  const exists = await client.query("SELECT count(*)::int AS n FROM categories");
  if (exists.rows[0].n > 0) {
    console.log("catalog already seeded — skipping");
    process.exit(0);
  }
  await client.query("BEGIN");
  const catId = {};
  for (const c of categories) {
    const r = await client.query(
      "INSERT INTO categories(slug,name,description,lead_days,is_seasonal,sort) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",
      [c.slug, c.name, c.description, c.lead_days, c.is_seasonal ?? false, c.sort]
    );
    catId[c.slug] = r.rows[0].id;
  }
  const variantId = {}; // `${slug}|${label}` -> id
  let sort = 0;
  for (const [cat, slug, name, unit, photo, variants, o] of products) {
    sort += 1;
    const p = await client.query(
      `INSERT INTO products(category_id,slug,name,description,unit_note,photo_url,price_on_request,is_featured,sort)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [catId[cat], slug, name, o.desc ?? "", unit, img(photo), !!o.onRequest, !!o.featured, sort]
    );
    let vs = 0;
    for (const [label, price] of variants) {
      const v = await client.query(
        "INSERT INTO product_variants(product_id,label,price,sort) VALUES($1,$2,$3,$4) RETURNING id",
        [p.rows[0].id, label, price, vs++]
      );
      variantId[`${slug}|${label}`] = v.rows[0].id;
    }
  }
  for (const [, slug, , , , variants, o] of products) {
    if (!o.bundle) continue;
    const bundleVariant = variantId[`${slug}|${variants[0][0]}`];
    for (const [itemSlug, label, qty] of o.bundle) {
      await client.query("INSERT INTO bundle_items(bundle_variant_id,item_variant_id,qty) VALUES($1,$2,$3)", [
        bundleVariant,
        variantId[`${itemSlug}|${label}`],
        qty,
      ]);
    }
  }
  // Example delivery zones — Bu Susi must replace these with real kecamatan and fees
  for (const [i, [name, fee]] of [["Zona 1 · s.d. 3 km (contoh)", 10000], ["Zona 2 · 3–5 km (contoh)", 15000]].entries()) {
    await client.query("INSERT INTO delivery_zones(name,fee,sort) VALUES($1,$2,$3)", [name, fee, i]);
  }
  for (const [i, [label, s, e]] of [["Pagi", "07:00", "10:00"], ["Siang", "10:00", "14:00"], ["Sore", "14:00", "17:00"]].entries()) {
    await client.query("INSERT INTO time_slots(label,start_time,end_time,cap,sort) VALUES($1,$2,$3,NULL,$4)", [label, s, e, i]);
  }
  for (const [k, v] of Object.entries(settings)) {
    await client.query("INSERT INTO settings(key,value) VALUES($1,$2)", [k, JSON.stringify(v)]);
  }
  await client.query("COMMIT");
  console.log(`seeded ${categories.length} categories, ${products.length} products`);
} catch (err) {
  await client.query("ROLLBACK").catch(() => {});
  throw err;
} finally {
  await client.end();
}
