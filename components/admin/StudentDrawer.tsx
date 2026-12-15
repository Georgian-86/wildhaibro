"use client";

import { useCallback, useEffect, useState } from "react";
import { X, ExternalLink } from "lucide-react";
import type { AdminParticipant } from "@/lib/admin-data";
import type { College } from "@/lib/college-format";
import { statusOf, fmt, VARIANT_NAME } from "@/components/admin/student-utils";

type Detail = { participant: AdminParticipant; screenshotUrls: string[] };

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-2 py-1.5 border-b border-bone/10 text-sm">
      <dt className="text-bone/50">{k}</dt>
      <dd className="text-bone break-words">{v}</dd>
    </div>
  );
}

export function StudentDrawer({ id, colleges, onClose, onChanged }: { id: string; colleges: College[]; onClose: () => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [assignTo, setAssignTo] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/participants/${id}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || "Couldn't load student");
    setDetail(data);
  }, [id]);

  useEffect(() => {
    load();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [load, onClose]);

  const act = async (key: string, url: string, method: string, body?: unknown, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusy(key);
    setNotice(null);
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.result === "not_found" || data.result === "unknown") {
        setNotice(data.error || data.message || "Action failed");
      } else {
        setNotice(data.message || "Done");
        await load();
        onChanged();
      }
    } finally {
      setBusy(null);
    }
  };

  const p = detail?.participant;
  const s = p ? statusOf(p) : null;
  const college = p?.collegeId ? colleges.find((c) => c.id === p.collegeId) : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Student details">
      <button className="absolute inset-0 bg-black/60" aria-label="Close" onClick={onClose} />
      <div className="relative w-full max-w-lg h-full overflow-y-auto bg-ink-2 border-l border-bone/20 p-5 pb-24">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="font-[family-name:var(--font-display)] text-xl text-bone truncate">{p?.fullName || "Loading…"}</h2>
            {s && <span className={`inline-block mt-1 px-2 py-0.5 text-xs font-bold ${s.cls}`}>{s.label}</span>}
          </div>
          <button className="admin-btn !px-2.5" onClick={onClose} aria-label="Close">
            <X className="w-[16px] h-[16px]" />
          </button>
        </div>

        {error && <p className="text-logo-red">{error}</p>}
        {notice && <p className="mb-3 p-2 border border-bone/20 text-sm text-bone" role="status">{notice}</p>}

        {p && (
          <div className="space-y-6">
            <dl>
              <Row k="Email" v={p.email} />
              <Row k="Phone" v={p.phone || "—"} />
              <Row k="College" v={college?.name || p.collegeOther || "Unassigned"} />
              {college && p.collegeOther && <Row k="Own college" v={`${p.collegeOther} (walk-in)`} />}
              <Row k="Year" v={p.year || "—"} />
              <Row k="Instagram" v={p.instagram ? `@${p.instagram}` : "—"} />
              <Row k="Pass code" v={<span className="font-mono">{p.passCode}</span>} />
              <Row k="Registered" v={fmt(p.registeredAt)} />
              <Row
                k="Pass link"
                v={
                  <a className="text-wild-orange inline-flex items-center gap-1 hover:underline" href={`/pass/${p.passToken}`} target="_blank" rel="noreferrer">
                    Open pass <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                }
              />
            </dl>

            {!p.collegeId && (
              <section className="space-y-2">
                <h3 className="admin-label">Assign college</h3>
                <div className="flex gap-2">
                  <select className="admin-input" value={assignTo} onChange={(e) => setAssignTo(e.target.value)}>
                    <option value="">Pick college…</option>
                    {colleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button className="admin-btn-primary" disabled={!assignTo || !!busy} onClick={() => act("assign", `/api/admin/participants/${p.id}`, "PATCH", { collegeId: assignTo })}>
                    Save
                  </button>
                </div>
              </section>
            )}

            <section className="space-y-2">
              <h3 className="admin-label">Phase 1 · Attendance</h3>
              {p.checkedInAt ? (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm">
                    Checked in {fmt(p.checkedInAt)} by {p.checkedInBy || "—"}
                  </p>
                  {!p.claim && (
                    <button
                      className="admin-btn"
                      disabled={!!busy}
                      onClick={() => act("undo", "/api/admin/checkin", "DELETE", { participantId: p.id }, "Undo this check-in? Phase 2 will lock again.")}
                    >
                      Undo
                    </button>
                  )}
                </div>
              ) : (
                <button className="admin-btn-primary" disabled={!!busy} onClick={() => act("checkin", "/api/admin/checkin", "POST", { input: p.passToken })}>
                  Mark present (manual check-in)
                </button>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="admin-label">Phase 2 · Story</h3>
              {p.submission ? (
                <>
                  <p className="text-sm">
                    Submitted {fmt(p.submission.createdAt)} · status <strong>{p.submission.status}</strong>
                  </p>
                  {detail.screenshotUrls.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {detail.screenshotUrls.map((u, i) => (
                        <a key={i} href={u} target="_blank" rel="noreferrer" className="block aspect-[9/16] bg-ink border border-bone/20 overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={u} alt={`Story screenshot ${i + 1}`} className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      className="admin-btn"
                      disabled={!!busy || p.submission.status === "approved"}
                      onClick={() => act("approve", `/api/admin/submissions/${p.submission!.id}`, "PATCH", { status: "approved" })}
                    >
                      Approve
                    </button>
                    <button
                      className="admin-btn"
                      disabled={!!busy || p.submission.status === "rejected" || !!p.claim?.redeemedAt}
                      onClick={() =>
                        act(
                          "reject",
                          `/api/admin/submissions/${p.submission!.id}`,
                          "PATCH",
                          { status: "rejected" },
                          "Reject this story? Any uncollected gift code is removed and the student must upload again.",
                        )
                      }
                    >
                      Reject
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-bone/50">No story yet.</p>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="admin-label">Free sample</h3>
              {p.claim ? (
                <>
                  <dl>
                    <Row k="Gift code" v={<span className="font-mono">{p.claim.code}</span>} />
                    <Row k="Variant" v={VARIANT_NAME[p.claim.variant] || p.claim.variant} />
                    <Row k="Issued" v={fmt(p.claim.createdAt)} />
                    <Row k="Collected" v={p.claim.redeemedAt ? `${fmt(p.claim.redeemedAt)} by ${p.claim.redeemedBy || "—"}` : "Not yet"} />
                    {p.claim.voidedAt && <Row k="Voided" v={`${fmt(p.claim.voidedAt)}${p.claim.voidReason ? ` — ${p.claim.voidReason}` : ""}`} />}
                  </dl>
                  {!p.claim.redeemedAt && !p.claim.voidedAt && (
                    <div className="flex gap-2">
                      <button className="admin-btn-primary" disabled={!!busy} onClick={() => act("redeem", "/api/admin/redeem", "POST", { input: p.claim!.code })}>
                        Mark sample given
                      </button>
                      <button
                        className="admin-btn"
                        disabled={!!busy}
                        onClick={() => {
                          const reason = prompt("Reason for voiding this gift code?");
                          if (reason !== null) act("void", `/api/admin/claims/${p.claim!.id}/void`, "POST", { reason });
                        }}
                      >
                        Void code
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-bone/50">No gift code yet.</p>
              )}
            </section>

            <section>
              <button className="admin-btn" disabled={!!busy} onClick={() => act("resend", "/api/admin/resend-pass", "POST", { participantId: p.id })}>
                {busy === "resend" ? "Sending…" : "Resend pass email"}
              </button>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
