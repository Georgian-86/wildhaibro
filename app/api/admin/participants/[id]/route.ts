import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, logEvent } from "@/lib/admin-auth";
import { getParticipant } from "@/lib/admin-data";
import { getAdminClient } from "@/lib/supabase-admin";
import { getCollege } from "@/lib/colleges";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const p = await getParticipant(id);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let screenshotUrls: string[] = [];
  if (p.submission?.screenshots.length) {
    const { data } = await getAdminClient().storage.from("story-proofs").createSignedUrls(p.submission.screenshots, 60 * 30);
    screenshotUrls = (data ?? []).map((d) => d.signedUrl).filter(Boolean) as string[];
  }
  return NextResponse.json({ participant: p, screenshotUrls });
}

/** Assign a college (used for legacy "Other" registrations). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const college = await getCollege(String(body.collegeId || ""));
  if (!college) return NextResponse.json({ error: "Unknown college" }, { status: 400 });
  const { error } = await getAdminClient().from("participants").update({ college_id: college.id }).eq("id", id);
  if (error) return NextResponse.json({ error: "Update failed" }, { status: 500 });
  await logEvent("participant_update", admin.name, id, { collegeId: college.id });
  return NextResponse.json({ ok: true });
}
