"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Pesanan" },
  { href: "/admin/produksi", label: "Produksi" },
  { href: "/admin/produk", label: "Produk" },
  { href: "/admin/jadwal", label: "Ongkir & jadwal" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="mx-auto flex max-w-[1200px] gap-1 overflow-x-auto px-3 pb-2" aria-label="Admin">
      {TABS.map((t) => {
        const on = t.href === "/admin" ? path === "/admin" || path.startsWith("/admin/pesanan") : path === t.href || path.startsWith(t.href + "/");
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2.5 text-[14px] ${on ? "bg-brand font-semibold text-white" : "font-medium text-ink hover:bg-cream"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function LogoutButton() {
  return (
    <button
      type="button"
      className="rounded-full border border-line px-3.5 py-2 text-[13px] font-medium"
      onClick={async () => {
        await fetch("/api/admin/logout", { method: "POST" });
        window.location.href = "/admin/login";
      }}
    >
      Keluar
    </button>
  );
}
