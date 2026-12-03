import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireAdmin, logEvent } from "@/lib/admin-auth";
import { getAdminClient } from "@/lib/supabase-admin";
import { COLLEGES_TAG } from "@/lib/colleges";
import { collegeInputSchema, collegeInputToRow } from "@/lib/college-input";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const parsed = collegeInputSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  const { data, error } = await getAdminClient().from("colleges").update(collegeInputToRow(parsed.data)).eq("id", id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Couldn't save college." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  revalidateTag(COLLEGES_TAG);
  await logEvent("college_update", admin.name, null, { id, ...parsed.data });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const db = getAdminClient();
  const { count } = await db.from("participants").select("id", { count: "exact", head: true }).eq("college_id", id);
  if ((count ?? 0) > 0) {
    return NextResponse.json({ error: `${count} students are registered here. Deactivate the college instead.` }, { status: 409 });
  }
  await db.from("colleges").delete().eq("id", id);
  revalidateTag(COLLEGES_TAG);
  await logEvent("college_update", admin.name, null, { id, deleted: true });
  return NextResponse.json({ ok: true });
}
