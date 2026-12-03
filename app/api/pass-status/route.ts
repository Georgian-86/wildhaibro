import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

/** Lightweight check the pass page polls while waiting to be checked in. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  if (!/^wld_[a-z0-9]{4,40}$/.test(token)) return NextResponse.json({ checkedIn: false }, { status: 400 });
  const { data } = await getAdminClient().from("participants").select("checked_in_at").eq("pass_token", token).maybeSingle();
  return NextResponse.json({ checkedIn: !!data?.checked_in_at }, { headers: { "Cache-Control": "no-store" } });
}
