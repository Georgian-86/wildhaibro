"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download, Search, X } from "lucide-react";
import type { AdminParticipant } from "@/lib/admin-data";
import type { College } from "@/lib/college-format";
import { eventConfig } from "@/config/event";
import { StudentDrawer } from "@/components/admin/StudentDrawer";
import { statusOf, fmt, VARIANT_NAME } from "@/components/admin/student-utils";

export function StudentsTable({
  rows,
  total,
  page,
  pageSize,
  colleges,
  query,
}: {
  rows: AdminParticipant[];
  total: number;
  page: number;
  pageSize: number;
  colleges: College[];
  query: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(null);
  const collegeName = (id: string | null, other: string | null) => (id && colleges.find((c) => c.id === id)?.name) || other || "Unassigned";

  const setParam = (updates: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    Object.entries(updates).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in updates)) next.delete("page");
    router.push(`${pathname}?${next.toString()}`);
  };

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const exportQuery = new URLSearchParams(query);
  exportQuery.delete("page");
  exportQuery.set("format", "csv");
  const hasFilters = ["college", "status", "variant", "q", "from", "to"].some((k) => sp.get(k));

  return (
    <>
      {/* Filters */}
      <div className="admin-card p-3 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-3 items-end">
        <form
          className="col-span-2 md:col-span-3 xl:col-span-2"
          onSubmit={(e) => {
            e.preventDefault();
            setParam({ q: String(new FormData(e.currentTarget).get("q") || "").trim() });
          }}
        >
          <span className="admin-label">Search</span>
          <div className="relative">
            <Search className="w-[16px] h-[16px] absolute left-[12px] top-1/2 -translate-y-1/2 text-bone/40" />
            <input name="q" defaultValue={sp.get("q") || ""} key={sp.get("q") || ""} className="admin-input !pl-[38px]" placeholder="Name, email, phone, WILD-/GIFT- code" />
          </div>
        </form>
        <label>
          <span className="admin-label">College</span>
          <select className="admin-input" value={sp.get("college") || ""} onChange={(e) => setParam({ college: e.target.value })}>
            <option value="">All colleges</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="unassigned">Other college (not checked in)</option>
          </select>
        </label>
        <label>
          <span className="admin-label">Status</span>
          <select className="admin-input" value={sp.get("status") || ""} onChange={(e) => setParam({ status: e.target.value })}>
            <option value="">Any status</option>
            <option value="registered">Not checked in</option>
            <option value="checked_in">Checked in</option>
            <option value="story">Story submitted</option>
            <option value="claimed">Gift code, not collected</option>
            <option value="redeemed">Sample given</option>
          </select>
        </label>
        <label>
          <span className="admin-label">Variant picked</span>
          <select className="admin-input" value={sp.get("variant") || ""} onChange={(e) => setParam({ variant: e.target.value })}>
            <option value="">Any</option>
            {eventConfig.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="admin-label">Registered from</span>
          <input type="date" className="admin-input" value={sp.get("from") || ""} onChange={(e) => setParam({ from: e.target.value })} />
        </label>
        <label>
          <span className="admin-label">Registered to</span>
          <input type="date" className="admin-input" value={sp.get("to") || ""} onChange={(e) => setParam({ to: e.target.value })} />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-bone/60">
          {total.toLocaleString("en-IN")} student{total === 1 ? "" : "s"}
          {hasFilters && (
            <button className="ml-3 text-wild-orange hover:underline inline-flex items-center gap-1" onClick={() => router.push(pathname)}>
              <X className="w-3.5 h-3.5" /> Clear filters
            </button>
          )}
        </p>
        <a className="admin-btn" href={`/api/admin/participants?${exportQuery.toString()}`}>
          <Download className="w-[16px] h-[16px]" /> Export CSV
        </a>
      </div>

      {/* Table (desktop) / cards (mobile) */}
      <div className="admin-card overflow-x-auto">
        <table className="w-full text-sm hidden md:table">
          <thead>
            <tr className="text-left text-bone/50 text-xs uppercase">
              <th className="px-3 py-2">Student</th>
              <th className="px-3 py-2">College</th>
              <th className="px-3 py-2">Pass</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Checked in</th>
              <th className="px-3 py-2">Variant</th>
              <th className="px-3 py-2">Gift code</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const s = statusOf(p);
              return (
                <tr key={p.id} className="border-t border-bone/10 hover:bg-bone/5 cursor-pointer" onClick={() => setOpenId(p.id)}>
                  <td className="px-3 py-2">
                    <button className="text-left font-semibold text-bone hover:text-wild-orange" onClick={() => setOpenId(p.id)}>
                      {p.fullName}
                    </button>
                    <div className="text-xs text-bone/50">
                      {p.email} · {p.phone}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-bone/80">{collegeName(p.collegeId, p.collegeOther)}</td>
                  <td className="px-3 py-2 font-mono text-xs">{p.passCode}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 text-xs font-bold whitespace-nowrap ${s.cls}`}>{s.label}</span>
                  </td>
                  <td className="px-3 py-2 text-xs text-bone/70 whitespace-nowrap">{fmt(p.checkedInAt)}</td>
                  <td className="px-3 py-2 text-bone/80">{p.claim ? VARIANT_NAME[p.claim.variant] || p.claim.variant : "—"}</td>
                  <td className="px-3 py-2 font-mono text-xs">{p.claim?.code || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <ul className="md:hidden divide-y divide-bone/10">
          {rows.map((p) => {
            const s = statusOf(p);
            return (
              <li key={p.id}>
                <button className="w-full text-left p-3" onClick={() => setOpenId(p.id)}>
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-bone truncate">{p.fullName}</span>
                    <span className={`px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${s.cls}`}>{s.label}</span>
                  </div>
                  <div className="text-xs text-bone/50 mt-0.5">
                    {collegeName(p.collegeId, p.collegeOther)} · <span className="font-mono">{p.passCode}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
        {rows.length === 0 && <p className="p-6 text-center text-bone/50 text-sm">No students match these filters.</p>}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button className="admin-btn" disabled={page <= 1} onClick={() => setParam({ page: String(page - 1) })}>
            ← Prev
          </button>
          <span className="text-sm text-bone/60">
            Page {page} of {pages}
          </span>
          <button className="admin-btn" disabled={page >= pages} onClick={() => setParam({ page: String(page + 1) })}>
            Next →
          </button>
        </div>
      )}

      {openId && <StudentDrawer id={openId} colleges={colleges} onClose={() => setOpenId(null)} onChanged={() => router.refresh()} />}
    </>
  );
}
