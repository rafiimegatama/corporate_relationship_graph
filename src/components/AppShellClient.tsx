"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Link2,
  Share2,
  PieChart,
  FileCheck2,
  ShieldCheck,
  History,
  LogOut,
  Settings,
} from "lucide-react";
import { api } from "@/lib/apiClient";
import { STAFF_ROLE_LABEL_ID } from "@/lib/id";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/entities", label: "Entitas", icon: Users },
  { href: "/relationships", label: "Hubungan", icon: Link2 },
  { href: "/graph", label: "Peta Hubungan", icon: Share2 },
  { href: "/ownership", label: "Kepemilikan", icon: PieChart },
  { href: "/evidence", label: "Bukti Pendukung", icon: FileCheck2 },
  { href: "/verification", label: "Verifikasi", icon: ShieldCheck },
  { href: "/audit-log", label: "Riwayat Aktivitas", icon: History },
];

export function AppShellClient({
  staffName,
  role,
  children,
}: {
  staffName: string;
  role: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await api.post("/api/auth/logout");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col justify-between border-r border-[var(--color-border)] bg-[var(--color-navy)] text-white">
        <div>
          <div className="border-b border-white/10 px-5 py-5">
            <p className="text-sm font-semibold leading-tight">Peta Hubungan Korporasi</p>
            <p className="text-xs text-white/50">Portal Kantor Notaris</p>
          </div>
          <nav className="flex flex-col gap-0.5 px-3 py-4" aria-label="Navigasi utama">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-sm transition ${
                    active ? "bg-white/15 font-medium text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
            {role === "ADMIN" && (
              <Link
                href="/admin/staff"
                aria-current={pathname.startsWith("/admin") ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-sm transition ${
                  pathname.startsWith("/admin") ? "bg-white/15 font-medium text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Settings size={16} aria-hidden="true" />
                Admin Staf
              </Link>
            )}
          </nav>
        </div>
        <div className="border-t border-white/10 px-5 py-4">
          <p className="text-sm font-medium">{staffName}</p>
          <p className="mb-2 text-xs text-white/50">{STAFF_ROLE_LABEL_ID[role as keyof typeof STAFF_ROLE_LABEL_ID] ?? role}</p>
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs text-white/70 hover:text-white">
            <LogOut size={14} aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 bg-[var(--color-bg)] p-8">{children}</main>
    </div>
  );
}
