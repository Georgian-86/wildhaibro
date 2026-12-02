import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, logEvent } from "@/lib/admin-auth";
import { getAdminClient } from "@/lib/supabase-admin";

const STATUSES = new Set(["pending", "approved", "rejected"]);

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const status = String(body.status || "");
  if (!STATUSES.has(status)) return NextResponse.json({ error: "Bad status" }, { status: 400 });

  const db = getAdminClient();
  const { data: sub } = await db.from("submissions").update({ status }).eq("id", id).select("participant_id").maybeSingle();
  if (!sub) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let removedClaim: string | null = null;
  if (status === "rejected") {
    // Student redoes Phase 2: drop their uncollected gift code.
    const { data } = await db
      .from("gift_claims")
      .delete()
      .eq("participant_id", sub.participant_id)
      .is("redeemed_at", null)
      .select("claim_code")
      .maybeSingle();
    removedClaim = data?.claim_code ?? null;
  }
  await logEvent("submission_status", admin.name, sub.participant_id, { status, removedClaim });
  return NextResponse.json({ ok: true, removedClaim });
}
