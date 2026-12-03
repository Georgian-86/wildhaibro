import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, logEvent } from "@/lib/admin-auth";
import { getAdminClient } from "@/lib/supabase-admin";
import { sendPassEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const body = await req.json().catch(() => ({}));
  const { data: p } = await getAdminClient()
    .from("participants")
    .select("id, email, full_name, pass_code, pass_token, college_id, college_other, generated_rap_name")
    .eq("id", String(body.participantId || ""))
    .maybeSingle();
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const r = await sendPassEmail({
    toEmail: p.email,
    fullName: p.full_name,
    passCode: p.pass_code,
    passToken: p.pass_token,
    collegeId: p.college_id,
    collegeOther: p.college_other,
    rapName: p.generated_rap_name || "MC HYDRA",
  });
  if (!r.success) return NextResponse.json({ error: "Email could not be sent." }, { status: 502 });
  await logEvent("resend_pass", admin.name, p.id);
  return NextResponse.json({ ok: true });
}
