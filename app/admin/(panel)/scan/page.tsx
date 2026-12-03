import { ScannerPanel } from "@/components/admin/ScannerPanel";
import { getColleges } from "@/lib/colleges";

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  const colleges = await getColleges({ includeInactive: true, fresh: true });
  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-display)] text-2xl text-bone">SCANNER</h1>
      <ScannerPanel colleges={colleges} initialMode={mode === "gift" ? "gift" : "attendance"} />
    </div>
  );
}
