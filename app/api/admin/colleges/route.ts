import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireAdmin, logEvent } from "@/lib/admin-auth";
import { getAdminClient } from "@/lib/supabase-admin";
import { getColleges, COLLEGES_TAG } from "@/lib/colleges";
import { collegeInputSchema, collegeInputToRow, slugify } from "@/lib/college-input";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  return NextResponse.json({ colleges: await getColleges({ includeInactive: true, fresh: true }) });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const parsed = collegeInputSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });

  const db = getAdminClient();
  const base = slugify(parsed.data.name);
  for (let i = 0; i < 20; i++) {
    const id = i === 0 ? base : `${base}-${i + 1}`;
    const { error } = await db.from("colleges").insert({ id, ...collegeInputToRow(parsed.data) });
    if (!error) {
      revalidateTag(COLLEGES_TAG);
      await logEvent("college_create", admin.name, null, { id, ...parsed.data });
      return NextResponse.json({ ok: true, id });
    }
    if (error.code !== "23505") return NextResponse.json({ error: "Couldn't save college." }, { status: 500 });
  }
  return NextResponse.json({ error: "Couldn't pick a unique id." }, { status: 500 });
}
