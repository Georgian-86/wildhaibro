import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { redeemGift } from "@/lib/admin-data";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = await req.json().catch(() => ({}));
  return NextResponse.json(await redeemGift(String(body.input || ""), admin.name, body.lockCollegeId || null));
}
