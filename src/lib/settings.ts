import "server-only";
import { query } from "./db";

export type ShopSettings = {
  name: string;
  tagline: string;
  order_whatsapp: string; // number that receives order messages, 62xxxxxxxxx
  whatsapp_numbers: string[];
  instagram: string;
  address: string;
  hours: string;
};
export type OrderingSettings = {
  cutoff_time: string; // "20:00" WIB — orders after this count from the next day
  booking_days: number; // how many days ahead customers can book
};
export type SeasonSettings = { hampers_open: boolean };

export type Settings = {
  shop: ShopSettings;
  ordering: OrderingSettings;
  season: SeasonSettings;
};

export const DEFAULT_SETTINGS: Settings = {
  shop: {
    name: "Susi Bakery",
    tagline: "Snack · Cake · Cookies",
    order_whatsapp: "6282237855178",
    whatsapp_numbers: ["6282237855178"],
    instagram: "susibakery_",
    address: "",
    hours: "",
  },
  ordering: { cutoff_time: "20:00", booking_days: 14 },
  season: { hampers_open: true },
};

export async function getSettings(): Promise<Settings> {
  const rows = await query<{ key: keyof Settings; value: unknown }>("SELECT key, value FROM settings");
  const out = structuredClone(DEFAULT_SETTINGS) as Settings;
  for (const r of rows) {
    if (r.key in out) {
      (out as Record<string, unknown>)[r.key] = { ...(out[r.key] as object), ...(r.value as object) };
    }
  }
  return out;
}

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
  await query(
    "INSERT INTO settings(key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, JSON.stringify(value)]
  );
}
