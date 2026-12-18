import "server-only";

const TZ = "Asia/Jakarta";

/** Current date and time in WIB: { date: "YYYY-MM-DD", time: "HH:MM" } */
export function nowWIB(now: Date = new Date()): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${hour}:${get("minute")}` };
}

/** Adds n days to a "YYYY-MM-DD" date. */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** "YYMMDD" for order codes, in WIB. */
export function yymmddWIB(now: Date = new Date()): string {
  return nowWIB(now).date.slice(2).replaceAll("-", "");
}
