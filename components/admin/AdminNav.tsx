"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ScanLine, Users, School, History, LogOut } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/scan", label: "Scanner", icon: ScanLine },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/colleges", label: "Colleges", icon: School },
  { href: "/admin/activity", label: "Activity", icon: History },
];

export function AdminNav({ staffName }: { staffName: string }) {
  const path = usePathname();
  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };
  return (
    <>
    <header className="sticky top-0 z-30 bg-ink/95 backdrop-blur border-b border-bone/15">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
        <Link href="/admin" className="font-[family-name:var(--font-display)] text-sm text-wild-orange whitespace-nowrap">
          WHB ADMIN
        </Link>
        <nav className="hidden md:flex items-center gap-1 flex-1" aria-label="Admin">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const on = href === "/admin" ? path === "/admin" : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-[family-name:var(--font-label)] font-bold uppercase tracking-wide ${
                  on ? "text-ink bg-wild-orange" : "text-bone/70 hover:text-bone hover:bg-bone/10"
                }`}
              >
                <Icon className="w-[16px] h-[16px]" /> {label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-bone/60 truncate max-w-[140px]" title="Signed in as">
            {staffName}
          </span>
          <button onClick={logout} className="admin-btn !min-h-[34px] !px-2.5" aria-label="Sign out">
            <LogOut className="w-[16px] h-[16px]" />
          </button>
        </div>
      </div>
    </header>
      {/* Mobile bottom tab bar (outside the header: its backdrop-filter would trap position:fixed) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ink border-t border-bone/15 grid grid-cols-5" aria-label="Admin">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const on = href === "/admin" ? path === "/admin" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-[family-name:var(--font-label)] font-bold uppercase ${
                on ? "text-wild-orange" : "text-bone/60"
              }`}
            >
              <Icon className="w-[20px] h-[20px]" /> {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
