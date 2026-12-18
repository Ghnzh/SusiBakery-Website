import { ScheduleEditor } from "@/components/admin/schedule-editor";
import { query } from "@/lib/db";

export default async function SchedulePage() {
  const [zones, slots, closed, categories] = await Promise.all([
    query<{ id: number; name: string; fee: number; is_active: boolean }>("SELECT id, name, fee, is_active FROM delivery_zones ORDER BY sort, id"),
    query<{ id: number; label: string; start_time: string; end_time: string; cap: number | null; is_active: boolean }>(
      "SELECT id, label, to_char(start_time,'HH24:MI') AS start_time, to_char(end_time,'HH24:MI') AS end_time, cap, is_active FROM time_slots ORDER BY sort, id"
    ),
    query<{ date: string; reason: string }>("SELECT date, reason FROM closed_dates WHERE date >= current_date ORDER BY date"),
    query<{ id: number; name: string; lead_days: number }>("SELECT id, name, lead_days FROM categories ORDER BY sort, id"),
  ]);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-serif text-[40px] leading-tight">Ongkir & jadwal</h1>
        <p className="text-[14px] text-muted">Zona pengiriman, jam ambil/antar, hari libur, dan batas waktu pesan per kategori.</p>
      </div>
      <ScheduleEditor initial={{ zones, slots, closed, categories }} />
    </div>
  );
}
