import Link from "next/link";
import { getAdminClient } from "@/lib/supabase-admin";

const LABELS: Record<string, string> = {
  check_in: "Checked in",
  undo_check_in: "Undid check-in",
  redeem_gift: "Gave sample",
  void_gift: "Voided gift code",
  college_create: "Added college",
  college_update: "Edited college",
  submission_status: "Story status",
  participant_update: "Edited student",
  resend_pass: "Resent pass email",
};

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ action?: string; actor?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(Number(sp.page) || 1, 1);
  const size = 100;
  let q = getAdminClient()
    .from("admin_events")
    .select("id, action, actor, detail, created_at, participants(full_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  if (sp.action && LABELS[sp.action]) q = q.eq("action", sp.action);
  if (sp.actor) q = q.ilike("actor", `%${sp.actor.replace(/[%_,()]/g, "")}%`);
  const { data, count } = await q;

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-display)] text-2xl text-bone">ACTIVITY</h1>
      <form className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 items-end">
        <label>
          <span className="admin-label">Action</span>
          <select name="action" defaultValue={sp.action || ""} className="admin-input">
            <option value="">All</option>
            {Object.entries(LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="admin-label">Staff</span>
          <input name="actor" defaultValue={sp.actor || ""} className="admin-input" placeholder="Name" />
        </label>
        <button className="admin-btn-primary col-span-2 sm:col-span-1">Filter</button>
      </form>
      <ul className="md:hidden admin-card divide-y divide-bone/10">
        {(data ?? []).map((e) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const p: any = Array.isArray(e.participants) ? e.participants[0] : e.participants;
          const d = e.detail as Record<string, unknown>;
          const extra = [d.claimCode, d.variant, d.status, d.reason, d.collegeMismatch ? "different college" : null].filter(Boolean).join(" · ");
          return (
            <li key={e.id} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-bone">{LABELS[e.action] || e.action}</span>
                <span className="text-xs text-bone/50 whitespace-nowrap">
                  {new Date(e.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </span>
              </div>
              <div className="text-sm text-bone/70 mt-0.5">
                {p?.full_name || "—"} <span className="text-bone/40">· by {e.actor}</span>
              </div>
              {extra && <div className="text-xs text-bone/50 mt-0.5 break-words">{extra}</div>}
            </li>
          );
        })}
        {!data?.length && <li className="px-4 py-6 text-center text-bone/50">No activity yet.</li>}
      </ul>
      <div className="hidden md:block admin-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-bone/50 text-xs uppercase">
              <th className="px-3 py-2">When</th>
              <th className="px-3 py-2">Staff</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Student</th>
              <th className="px-3 py-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((e) => {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const p: any = Array.isArray(e.participants) ? e.participants[0] : e.participants;
              const d = e.detail as Record<string, unknown>;
              return (
                <tr key={e.id} className="border-t border-bone/10 align-top">
                  <td className="px-3 py-2 whitespace-nowrap text-bone/70">
                    {new Date(e.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </td>
                  <td className="px-3 py-2">{e.actor}</td>
                  <td className="px-3 py-2">{LABELS[e.action] || e.action}</td>
                  <td className="px-3 py-2">{p?.full_name || "—"}</td>
                  <td className="px-3 py-2 text-xs text-bone/60">
                    {[d.claimCode, d.variant, d.status, d.reason, d.id, d.collegeMismatch ? "different college" : null, d.deleted ? "deleted" : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </td>
                </tr>
              );
            })}
            {!data?.length && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-bone/50">
                  No activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {(count ?? 0) > page * size && (
        <Link className="admin-btn" href={`?${new URLSearchParams({ ...(sp.action ? { action: sp.action } : {}), ...(sp.actor ? { actor: sp.actor } : {}), page: String(page + 1) })}`}>
          Older →
        </Link>
      )}
    </div>
  );
}
