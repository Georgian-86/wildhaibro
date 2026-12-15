import Link from "next/link";
import { ScanLine, Gift } from "lucide-react";
import { getStats, type CollegeStats } from "@/lib/admin-data";
import { getColleges, formatCollegeDate, getEventStatus } from "@/lib/colleges";
import { eventConfig } from "@/config/event";

const EMPTY: CollegeStats = { registered: 0, checked_in: 0, stories: 0, claims: 0, redeemed: 0 };

function pct(a: number, b: number) {
  return b ? Math.round((a / b) * 100) : 0;
}

function Tile({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="admin-card p-4">
      <div className="admin-label !mb-1">{label}</div>
      <div className="font-[family-name:var(--font-display)] text-3xl text-bone tabular-nums">{value.toLocaleString("en-IN")}</div>
      {sub && <div className="text-xs text-bone/50 mt-1">{sub}</div>}
    </div>
  );
}

function Bar({ value, max, color = "var(--color-wild-orange)", label }: { value: number; max: number; color?: string; label: string }) {
  return (
    <div className="h-[8px] bg-bone/10 w-full" role="img" aria-label={label}>
      <div className="h-full" style={{ width: `${pct(value, max)}%`, backgroundColor: color }} />
    </div>
  );
}

export default async function Dashboard() {
  const [{ colleges: byCollege, totals, variants }, colleges] = await Promise.all([getStats(), getColleges({ includeInactive: true, fresh: true })]);
  const live = colleges.filter((c) => c.isActive && getEventStatus(c) === "live");
  const unassigned = byCollege["unassigned"];
  const maxVariant = Math.max(1, ...variants.map((v) => v.claims));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl text-bone">DASHBOARD</h1>
          <p className="text-sm text-bone/60">
            {live.length ? `Live now: ${live.map((c) => c.name).join(", ")}` : "No college event is live right now."}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
          <Link href="/admin/scan?mode=attendance" className="admin-btn-primary">
            <ScanLine className="w-[16px] h-[16px]" /> Scan attendance
          </Link>
          <Link href="/admin/scan?mode=gift" className="admin-btn">
            <Gift className="w-[16px] h-[16px]" /> Scan gifts
          </Link>
        </div>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3" aria-label="Totals">
        <Tile label="Registered" value={totals.registered} />
        <Tile label="Checked in" value={totals.checked_in} sub={`${pct(totals.checked_in, totals.registered)}% of registered`} />
        <Tile label="Stories" value={totals.stories} sub={`${pct(totals.stories, totals.checked_in)}% of checked in`} />
        <Tile label="Gift codes" value={totals.claims} />
        <Tile label="Samples given" value={totals.redeemed} sub={`${totals.claims - totals.redeemed} still to collect`} />
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        <section className="admin-card lg:col-span-2" aria-label="By college">
          <h2 className="admin-label p-4 pb-2">By college</h2>
          <ul className="md:hidden divide-y divide-bone/10 border-t border-bone/10">
            {colleges.map((c) => {
              const s = byCollege[c.id] ?? EMPTY;
              const status = getEventStatus(c);
              return (
                <li key={c.id} className={`px-4 py-3 ${c.isActive ? "" : "opacity-50"}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <Link href={`/admin/students?college=${c.id}`} className="font-semibold text-bone hover:text-wild-orange min-w-0">
                      {c.name}
                    </Link>
                    <span className="text-xs text-bone/60 tabular-nums whitespace-nowrap">{s.registered} reg · {s.stories} stories</span>
                  </div>
                  <div className="text-xs text-bone/50 flex items-center gap-2 mt-0.5">
                    {formatCollegeDate(c)}
                    {status === "live" && <span className="px-1.5 bg-wild-orange text-ink font-bold text-[10px]">LIVE</span>}
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <div>
                      <div className="text-[11px] text-bone/60 tabular-nums mb-1">
                        Checked in {s.checked_in} <span className="text-bone/40">({pct(s.checked_in, s.registered)}%)</span>
                      </div>
                      <Bar value={s.checked_in} max={s.registered} label={`${s.checked_in} of ${s.registered} checked in`} />
                    </div>
                    <div>
                      <div className="text-[11px] text-bone/60 tabular-nums mb-1">
                        Samples {s.redeemed} <span className="text-bone/40">/ {s.claims}</span>
                      </div>
                      <Bar value={s.redeemed} max={s.claims} color="#22c55e" label={`${s.redeemed} of ${s.claims} samples given`} />
                    </div>
                  </div>
                </li>
              );
            })}
            {unassigned && (
              <li className="px-4 py-3 text-sm">
                <Link href="/admin/students?college=unassigned" className="font-semibold text-bone hover:text-wild-orange">
                  Other college (walk-ins not checked in yet)
                </Link>
                <div className="text-xs text-bone/50">
                  {unassigned.registered} reg · {unassigned.checked_in} in · {unassigned.redeemed} samples
                </div>
              </li>
            )}
          </ul>
          <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-bone/50 text-xs uppercase">
                <th className="px-4 py-2 font-semibold">College</th>
                <th className="px-2 py-2 font-semibold text-right">Reg.</th>
                <th className="px-2 py-2 font-semibold w-36">Checked in</th>
                <th className="px-2 py-2 font-semibold text-right">Stories</th>
                <th className="px-2 py-2 font-semibold w-36">Samples given</th>
              </tr>
            </thead>
            <tbody>
              {colleges.map((c) => {
                const s = byCollege[c.id] ?? EMPTY;
                const status = getEventStatus(c);
                return (
                  <tr key={c.id} className={`border-t border-bone/10 ${c.isActive ? "" : "opacity-50"}`}>
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/students?college=${c.id}`} className="font-semibold text-bone hover:text-wild-orange">
                        {c.name}
                      </Link>
                      <div className="text-xs text-bone/50 flex items-center gap-2">
                        {formatCollegeDate(c)}
                        {status === "live" && <span className="px-1.5 bg-wild-orange text-ink font-bold text-[10px]">LIVE</span>}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{s.registered}</td>
                    <td className="px-2 py-2.5">
                      <div className="text-xs tabular-nums mb-1">
                        {s.checked_in} <span className="text-bone/40">({pct(s.checked_in, s.registered)}%)</span>
                      </div>
                      <Bar value={s.checked_in} max={s.registered} label={`${s.checked_in} of ${s.registered} checked in`} />
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{s.stories}</td>
                    <td className="px-2 py-2.5">
                      <div className="text-xs tabular-nums mb-1">
                        {s.redeemed} <span className="text-bone/40">/ {s.claims} codes</span>
                      </div>
                      <Bar value={s.redeemed} max={s.claims} color="#22c55e" label={`${s.redeemed} of ${s.claims} samples given`} />
                    </td>
                  </tr>
                );
              })}
              {unassigned && (
                <tr className="border-t border-bone/10">
                  <td className="px-4 py-2.5">
                    <Link href="/admin/students?college=unassigned" className="font-semibold text-bone hover:text-wild-orange">
                      Other college (walk-ins not checked in yet)
                    </Link>
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{unassigned.registered}</td>
                  <td className="px-2 py-2.5 text-xs">{unassigned.checked_in}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{unassigned.stories}</td>
                  <td className="px-2 py-2.5 text-xs">{unassigned.redeemed}</td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </section>

        <section className="admin-card p-4" aria-label="Favourite variants">
          <h2 className="admin-label">Favourite variant (gift codes)</h2>
          <ul className="space-y-3 mt-3">
            {eventConfig.products.map((p) => {
              const v = variants.find((x) => x.variant === p.id) ?? { claims: 0, redeemed: 0 };
              return (
                <li key={p.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-bone">{p.name}</span>
                    <span className="tabular-nums text-bone/70">
                      {v.claims} <span className="text-bone/40 text-xs">({v.redeemed} given)</span>
                    </span>
                  </div>
                  <Bar value={v.claims} max={maxVariant} color={p.color} label={`${p.name}: ${v.claims} picks`} />
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
