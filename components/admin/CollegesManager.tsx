"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { formatCollegeDate, getEventStatus, type College } from "@/lib/college-format";

type FormState = {
  name: string;
  city: string;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  isActive: boolean;
  sortOrder: number;
};

const TZ = "Asia/Kolkata";
function istParts(iso: string) {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
  const time = d.toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  return { date, time };
}

function toForm(c?: College, nextOrder = 0): FormState {
  if (!c) return { name: "", city: "Kolkata", venue: "", date: "", startTime: "10:00", endTime: "18:00", graceMinutes: 60, isActive: true, sortOrder: nextOrder };
  const s = istParts(c.startsAt);
  const e = istParts(c.endsAt);
  return { name: c.name, city: c.city, venue: c.venue, date: s.date, startTime: s.time, endTime: e.time, graceMinutes: c.graceMinutes, isActive: c.isActive, sortOrder: c.sortOrder };
}

export function CollegesManager({ colleges, registered }: { colleges: College[]; registered: Record<string, number> }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<FormState>(toForm());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = (c?: College) => {
    setEditing(c ? c.id : "new");
    setForm(toForm(c, (colleges.at(-1)?.sortOrder ?? 0) + 1));
    setError(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(editing === "new" ? "/api/admin/colleges" : `/api/admin/colleges/${editing}`, {
      method: editing === "new" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Save failed");
    setEditing(null);
    router.refresh();
  };

  const remove = async (c: College) => {
    if (!confirm(`Delete ${c.name}? This can't be undone.`)) return;
    const res = await fetch(`/api/admin/colleges/${c.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return alert(data.error || "Delete failed");
    router.refresh();
  };

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <button className="admin-btn-primary" onClick={() => open()}>
        <Plus className="w-[16px] h-[16px]" /> Add college
      </button>

      {editing && (
        <form onSubmit={save} className="admin-card p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label={editing === "new" ? "New college" : "Edit college"}>
          <label className="sm:col-span-2">
            <span className="admin-label">College name</span>
            <input className="admin-input" value={form.name} onChange={(e) => set("name", e.target.value)} required />
          </label>
          <label>
            <span className="admin-label">City</span>
            <input className="admin-input" value={form.city} onChange={(e) => set("city", e.target.value)} required />
          </label>
          <label>
            <span className="admin-label">Venue</span>
            <input className="admin-input" value={form.venue} onChange={(e) => set("venue", e.target.value)} />
          </label>
          <label>
            <span className="admin-label">Event date</span>
            <input type="date" className="admin-input" value={form.date} onChange={(e) => set("date", e.target.value)} required />
          </label>
          <label>
            <span className="admin-label">Starts (IST)</span>
            <input type="time" className="admin-input" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} required />
          </label>
          <label>
            <span className="admin-label">Ends (IST)</span>
            <input type="time" className="admin-input" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} required />
          </label>
          <label>
            <span className="admin-label">Phase 2 grace (minutes)</span>
            <input type="number" min={0} className="admin-input" value={form.graceMinutes} onChange={(e) => set("graceMinutes", Number(e.target.value))} />
          </label>
          <label>
            <span className="admin-label">Display order</span>
            <input type="number" min={0} className="admin-input" value={form.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} />
          </label>
          <label className="flex items-center gap-2 self-end min-h-[42px]">
            <input type="checkbox" className="accent-wild-orange w-[16px] h-[16px]" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
            <span className="text-sm">Active (shown on site &amp; registration)</span>
          </label>
          {error && <p className="sm:col-span-2 lg:col-span-4 text-logo-red text-sm font-bold">{error}</p>}
          <div className="sm:col-span-2 lg:col-span-4 flex gap-2">
            <button className="admin-btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" className="admin-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <ul className="md:hidden admin-card divide-y divide-bone/10">
          {colleges.map((c) => {
            const st = getEventStatus(c);
            const closes = new Date(new Date(c.endsAt).getTime() + c.graceMinutes * 60000);
            const n = registered[c.id] ?? 0;
            return (
              <li key={c.id} className={`px-4 py-3 ${c.isActive ? "" : "opacity-50"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-bone">
                      {c.name}
                      {st === "live" && <span className="ml-2 px-1.5 bg-wild-orange text-ink text-[10px] font-bold align-middle">LIVE</span>}
                      {st === "done" && <span className="ml-2 text-[10px] text-bone/40 align-middle">DONE</span>}
                    </div>
                    <div className="text-xs text-bone/50">
                      {c.venue} · {c.city} {!c.isActive && "· inactive"}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button className="admin-btn !min-h-[36px] !px-2.5" onClick={() => open(c)} aria-label={`Edit ${c.name}`}>
                      <Pencil className="w-[16px] h-[16px]" />
                    </button>
                    <button
                      className="admin-btn !min-h-[36px] !px-2.5"
                      onClick={() => remove(c)}
                      disabled={n > 0}
                      title={n > 0 ? "Has registrations — deactivate instead" : "Delete"}
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="w-[16px] h-[16px]" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 text-sm text-bone/80">{formatCollegeDate(c)}</div>
                <div className="mt-1 flex justify-between text-xs text-bone/50">
                  <span>
                    Phase 2 closes {closes.toLocaleTimeString("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit" })} (+{c.graceMinutes} min)
                  </span>
                  <span className="tabular-nums">{n} registered</span>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="hidden md:block admin-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-bone/50 text-xs uppercase">
              <th className="px-3 py-2">College</th>
              <th className="px-3 py-2">Date &amp; time (IST)</th>
              <th className="px-3 py-2">Phase 2 closes</th>
              <th className="px-3 py-2 text-right">Registered</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {colleges.map((c) => {
              const st = getEventStatus(c);
              const closes = new Date(new Date(c.endsAt).getTime() + c.graceMinutes * 60000);
              const n = registered[c.id] ?? 0;
              return (
                <tr key={c.id} className={`border-t border-bone/10 ${c.isActive ? "" : "opacity-50"}`}>
                  <td className="px-3 py-2">
                    <div className="font-semibold text-bone">{c.name}</div>
                    <div className="text-xs text-bone/50">
                      {c.venue} · {c.city} {!c.isActive && "· inactive"}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {formatCollegeDate(c)}
                    {st === "live" && <span className="ml-2 px-1.5 bg-wild-orange text-ink text-[10px] font-bold">LIVE</span>}
                    {st === "done" && <span className="ml-2 text-[10px] text-bone/40">DONE</span>}
                  </td>
                  <td className="px-3 py-2 text-bone/70 text-xs">
                    {closes.toLocaleTimeString("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit" })} (+{c.graceMinutes} min)
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{n}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1 justify-end">
                      <button className="admin-btn !min-h-[32px] !px-2" onClick={() => open(c)} aria-label={`Edit ${c.name}`}>
                        <Pencil className="w-[16px] h-[16px]" />
                      </button>
                      <button
                        className="admin-btn !min-h-[32px] !px-2"
                        onClick={() => remove(c)}
                        disabled={n > 0}
                        title={n > 0 ? "Has registrations — deactivate instead" : "Delete"}
                        aria-label={`Delete ${c.name}`}
                      >
                        <Trash2 className="w-[16px] h-[16px]" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
