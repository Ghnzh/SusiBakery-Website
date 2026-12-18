// Order status machine, shared by server and client. Payment is not a status: it is the separate paid_at mark.

export const ORDER_STATUSES = [
  "menunggu_ongkir",
  "menunggu_konfirmasi",
  "dikonfirmasi",
  "diproses",
  "siap",
  "selesai",
  "dibatalkan",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const isOrderStatus = (s: string): s is OrderStatus => (ORDER_STATUSES as readonly string[]).includes(s);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  menunggu_ongkir: "Menunggu konfirmasi ongkir",
  menunggu_konfirmasi: "Menunggu konfirmasi",
  dikonfirmasi: "Dikonfirmasi",
  diproses: "Sedang dibuat",
  siap: "Siap diambil / diantar",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

/** Tailwind classes for a status badge */
export const STATUS_TONE: Record<OrderStatus, string> = {
  menunggu_ongkir: "bg-butter text-ink",
  menunggu_konfirmasi: "bg-blush text-brand",
  dikonfirmasi: "bg-emerald-50 text-emerald-700",
  diproses: "bg-brand text-white",
  siap: "bg-brand text-white",
  selesai: "bg-cream text-muted",
  dibatalkan: "bg-red-50 text-red-700",
};

/** Transitions an admin may trigger. Fee-setting (menunggu_ongkir -> menunggu_konfirmasi) has its own action. */
export const ADMIN_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  menunggu_ongkir: ["dibatalkan"],
  menunggu_konfirmasi: ["dikonfirmasi", "dibatalkan"],
  dikonfirmasi: ["diproses", "dibatalkan"],
  diproses: ["siap"],
  siap: ["selesai"],
  selesai: [],
  dibatalkan: [],
};

export const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  dikonfirmasi: "Konfirmasi pesanan",
  diproses: "Mulai dibuat",
  siap: "Siap diambil / diantar",
  selesai: "Selesai",
  dibatalkan: "Batalkan pesanan",
};

/** Statuses that wait on Bu Susi (shown under "Perlu tindakan") */
export const WAITING_STATUSES: OrderStatus[] = ["menunggu_ongkir", "menunggu_konfirmasi"];

/** Statuses whose orders count toward the daily production list */
export const PRODUCTION_STATUSES: OrderStatus[] = ["dikonfirmasi", "diproses", "siap"];

/** Statuses that still occupy a delivery slot */
export const ACTIVE_STATUSES: OrderStatus[] = ORDER_STATUSES.filter((s) => s !== "dibatalkan");

/** Customer-facing progress steps */
export function progressSteps(status: OrderStatus) {
  const order: OrderStatus[] = ["menunggu_konfirmasi", "dikonfirmasi", "diproses", "siap", "selesai"];
  const idx = Math.max(0, order.indexOf(status)); // menunggu_ongkir counts as just received
  const labels = ["Pesanan diterima", "Dikonfirmasi Bu Susi", "Sedang dibuat", "Siap diambil / diantar", "Selesai"];
  return labels.map((label, i) => ({ label, state: i < idx + 1 ? "done" : i === idx + 1 ? "now" : "todo" })) as {
    label: string;
    state: "done" | "now" | "todo";
  }[];
}
