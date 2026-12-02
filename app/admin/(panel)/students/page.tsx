import { listParticipants, parseFilters } from "@/lib/admin-data";
import { getColleges } from "@/lib/colleges";
import { StudentsTable } from "@/components/admin/StudentsTable";

export default async function StudentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const raw = await searchParams;
  const sp = new URLSearchParams(Object.entries(raw).filter(([, v]) => v) as [string, string][]);
  const filters = parseFilters(sp);
  const [{ rows, total }, colleges] = await Promise.all([
    listParticipants({ ...filters, pageSize: 50 }),
    getColleges({ includeInactive: true, fresh: true }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-display)] text-2xl text-bone">STUDENTS</h1>
      <StudentsTable rows={rows} total={total} page={filters.page ?? 1} pageSize={50} colleges={colleges} query={sp.toString()} />
    </div>
  );
}
