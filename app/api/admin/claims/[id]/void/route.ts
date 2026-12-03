import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, logEvent } from "@/lib/admin-auth";
import { getAdminClient } from "@/lib/supabase-admin";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = String(body.reason || "").slice(0, 200) || null;
  const { data } = await getAdminClient()
    .from("gift_claims")
    .update({ voided_at: new Date().toISOString(), void_reason: reason })
    .eq("id", id)
    .is("voided_at", null)
    .is("redeemed_at", null)
    .select("participant_id, claim_code")
    .maybeSingle();
  if (!data) return NextResponse.json({ error: "Code is already collected or voided." }, { status: 409 });
  await logEvent("void_gift", admin.name, data.participant_id, { claimCode: data.claim_code, reason });
  return NextResponse.json({ ok: true });
}
