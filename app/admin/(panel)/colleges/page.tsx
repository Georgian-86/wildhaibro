import { getColleges } from "@/lib/colleges";
import { getStats } from "@/lib/admin-data";
import { CollegesManager } from "@/components/admin/CollegesManager";

export default async function CollegesPage() {
  const [colleges, stats] = await Promise.all([getColleges({ includeInactive: true, fresh: true }), getStats()]);
  const registered = Object.fromEntries(Object.entries(stats.colleges).map(([k, v]) => [k, v.registered]));
  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-display)] text-2xl text-bone">COLLEGES &amp; DATES</h1>
      <p className="text-sm text-bone/60 max-w-2xl">
        Each college&apos;s date, time and venue appear on every pass and confirmation email for that college. Phase 2 closes at the end time plus the grace period.
      </p>
      <CollegesManager colleges={colleges} registered={registered} />
    </div>
  );
}
