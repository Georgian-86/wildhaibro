import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const NOT_FOUND = "No pass matches that mobile number and email. Check both, or register below.";

/** Lets a student reopen their pass with the mobile number + email they registered with. No login. */
export async function POST(req: NextRequest) {
  if (!rateLimit(req, "find-pass", 6)) {
    return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^[6-9]\d{9}$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return NextResponse.json({ error: "Enter the 10-digit mobile number and email you registered with." }, { status: 400 });
  }
  const { data, error } = await getAdminClient()
    .from("participants")
    .select("pass_token")
    .eq("phone", phone)
    .eq("email", email)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("find-pass error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
  return NextResponse.json({ passToken: data.pass_token }, { headers: { "Cache-Control": "no-store" } });
}
