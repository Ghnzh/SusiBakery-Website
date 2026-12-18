import { SettingsEditor } from "@/components/admin/settings-editor";
import { getSettings } from "@/lib/settings";

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-serif text-[40px] leading-tight">Pengaturan</h1>
        <p className="text-[14px] text-muted">Info toko, nomor WhatsApp, aturan pemesanan, dan musim hampers. Pembayaran diatur di chat WhatsApp.</p>
      </div>
      <SettingsEditor initial={settings} />
    </div>
  );
}
