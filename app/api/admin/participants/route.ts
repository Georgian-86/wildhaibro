import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listParticipants, parseFilters, type AdminParticipant } from "@/lib/admin-data";
import { getColleges } from "@/lib/colleges";

function csvCell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formulas
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const sp = req.nextUrl.searchParams;
  const filters = parseFilters(sp);

  if (sp.get("format") !== "csv") {
    return NextResponse.json(await listParticipants({ ...filters, pageSize: 50 }));
  }

  const colleges = new Map((await getColleges({ includeInactive: true })).map((c) => [c.id, c.name]));
  const all: AdminParticipant[] = [];
  for (let page = 1; page <= 50; page++) {
    const { rows } = await listParticipants({ ...filters, page, pageSize: 1000 });
    all.push(...rows);
    if (rows.length < 1000) break;
  }
  const header = [
    "Name", "Email", "Phone", "College", "Year", "Instagram", "Pass code", "Registered at",
    "Checked in at", "Checked in by", "Story status", "Variant", "Gift code", "Gift collected at", "Gift collected by", "Gift voided",
  ];
  const lines = [header.join(",")];
  for (const r of all) {
    lines.push(
      [
        r.fullName, r.email, r.phone, (r.collegeId && colleges.get(r.collegeId)) || r.collegeOther || "Unassigned", r.year, r.instagram,
        r.passCode, r.registeredAt, r.checkedInAt, r.checkedInBy, r.submission?.status, r.claim?.variant, r.claim?.code,
        r.claim?.redeemedAt, r.claim?.redeemedBy, r.claim?.voidedAt ? "yes" : "",
      ].map(csvCell).join(","),
    );
  }
  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wildhaibro-students-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
