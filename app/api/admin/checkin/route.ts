import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { checkIn, undoCheckIn } from "@/lib/admin-data";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = await req.json().catch(() => ({}));
  return NextResponse.json(await checkIn(String(body.input || ""), admin.name, body.lockCollegeId || null));
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = await req.json().catch(() => ({}));
  const r = await undoCheckIn(String(body.participantId || ""), admin.name);
  return NextResponse.json(r, { status: r.ok ? 200 : 409 });
}
