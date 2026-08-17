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

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/entities", label: "Entities", icon: Users },
  { href: "/relationships", label: "Relationships", icon: Link2 },
  { href: "/graph", label: "Graph Explorer", icon: Share2 },
  { href: "/ownership", label: "Ownership", icon: PieChart },
  { href: "/evidence", label: "Evidence", icon: FileCheck2 },
  { href: "/verification", label: "Verification", icon: ShieldCheck },
  { href: "/audit-log", label: "Audit Trail", icon: History },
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
            <p className="text-sm font-semibold leading-tight">Corporate Relationship Graph</p>
            <p className="text-xs text-white/50">Notary Office Portal</p>
          </div>
          <nav className="flex flex-col gap-0.5 px-3 py-4">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-sm transition ${
                    active ? "bg-white/15 font-medium text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              );
            })}
            {role === "ADMIN" && (
              <Link
                href="/admin/staff"
                className={`flex items-center gap-2.5 rounded-[var(--radius-control)] px-3 py-2 text-sm transition ${
                  pathname.startsWith("/admin") ? "bg-white/15 font-medium text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Settings size={16} />
                Staff Admin
              </Link>
            )}
          </nav>
        </div>
        <div className="border-t border-white/10 px-5 py-4">
          <p className="text-sm font-medium">{staffName}</p>
          <p className="mb-2 text-xs text-white/50">{role}</p>
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs text-white/70 hover:text-white">
            <LogOut size={14} />
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 bg-[var(--color-bg)] p-8">{children}</main>
    </div>
  );
}
