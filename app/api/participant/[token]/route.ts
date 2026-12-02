import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";

// Returns only the non-sensitive fields the "done" screen needs (no email/phone).
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || token.length > 64) return NextResponse.json({ participant: null });
  const { data } = await getAdminClient()
    .from("participants")
    .select("college_id, college_other, generated_rap_name, fragrance_preference, coupon_code")
    .eq("pass_token", token)
    .maybeSingle();
  return NextResponse.json({ participant: data ?? null });
}
