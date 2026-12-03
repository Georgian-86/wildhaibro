import { NextRequest, NextResponse, after } from "next/server";
import { sendCheckInEmail } from "@/lib/phase-emails";
import { requireAdmin } from "@/lib/admin-auth";
import { checkIn, undoCheckIn } from "@/lib/admin-data";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = await req.json().catch(() => ({}));
  const r = await checkIn(String(body.input || ""), admin.name, body.lockCollegeId || null);
  // Email after responding so the scanner stays fast.
  if (r.result === "ok" && r.participant) {
    const id = r.participant.id;
    after(() => sendCheckInEmail(id));
  }
  return NextResponse.json(r);
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = await req.json().catch(() => ({}));
  const r = await undoCheckIn(String(body.participantId || ""), admin.name);
  return NextResponse.json(r, { status: r.ok ? 200 : 409 });
}
