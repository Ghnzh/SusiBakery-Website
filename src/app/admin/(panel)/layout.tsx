import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav, LogoutButton } from "@/components/admin/nav";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return (
    <div className="min-h-dvh bg-cream/60">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-full bg-brand font-script text-[22px] leading-none pt-1 text-white">S</span>
            <span className="font-serif text-[22px] leading-none">Admin</span>
          </Link>
          <span className="ml-auto hidden text-[13px] text-muted sm:inline">{admin.name}</span>
          <Link href="/" className="text-[13px] font-medium text-brand" target="_blank">Lihat toko</Link>
          <LogoutButton />
        </div>
        <AdminNav />
      </header>
      <main className="mx-auto max-w-[1200px] px-4 py-6">{children}</main>
    </div>
  );
}
