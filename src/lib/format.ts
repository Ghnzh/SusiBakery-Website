
export function rupiah(n: number): string {
  return "Rp " + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12-14" -> "Senin, 14 Des 2026" */
export function dateLong(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${DAYS[dow]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

/** "2026-12-14" -> { day: "Senin", date: "14 Des" } */
export function dateParts(iso: string): { day: string; date: string } {
  const [y, m, d] = iso.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { day: DAYS[dow], date: `${d} ${MONTHS[m - 1]}` };
}

/** "07:00:00" -> "07.00" */
export function hhmm(t: string): string {
  return t.slice(0, 5).replace(":", ".");
}

/** Timestamp -> "12 Des 2026, 19.40 WIB" */
export function dateTimeWIB(ts: string | Date): string {
  const d = new Date(ts);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("day")} ${MONTHS[Number(get("month")) - 1]} ${get("year")}, ${get("hour")}.${get("minute")} WIB`;
}

/** "6282237855178" -> "0822-3785-5178" */
export function phoneDisplay(wa: string): string {
  const local = wa.startsWith("62") ? "0" + wa.slice(2) : wa;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}
