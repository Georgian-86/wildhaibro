import { Check, Lock } from "lucide-react";

type Step = { label: string; sub: string; state: "done" | "current" | "locked" };

/** Two-phase progress strip shared by the pass and Phase 2 pages. */
export function PhaseTracker({ checkedIn, phase2Done }: { checkedIn: boolean; phase2Done: boolean }) {
  const steps: Step[] = [
    { label: "PHASE 1", sub: checkedIn ? "Checked in" : "Get scanned at the gate", state: checkedIn ? "done" : "current" },
    {
      label: "PHASE 2",
      sub: phase2Done ? "Gift unlocked" : checkedIn ? "Story + pick your variant" : "Unlocks after check-in",
      state: phase2Done ? "done" : checkedIn ? "current" : "locked",
    },
  ];
  return (
    <ol className="grid grid-cols-2 gap-[8px]" aria-label="Your progress">
      {steps.map((s) => (
        <li
          key={s.label}
          aria-current={s.state === "current" ? "step" : undefined}
          className={`flex items-center gap-[10px] px-[10px] py-[10px] border clip-chamfer-sm ${
            s.state === "done"
              ? "border-green-500/50 bg-green-500/10"
              : s.state === "current"
                ? "border-wild-orange bg-wild-orange/10"
                : "border-bone/15 bg-ink-2/60 opacity-70"
          }`}
        >
          <span
            className={`w-[28px] h-[28px] shrink-0 rounded-full flex items-center justify-center ${
              s.state === "done" ? "bg-green-500 text-ink" : s.state === "current" ? "bg-wild-orange text-ink" : "bg-bone/15 text-bone/60"
            }`}
          >
            {s.state === "done" ? <Check className="w-[16px] h-[16px] stroke-[3]" /> : s.state === "locked" ? <Lock className="w-[14px] h-[14px]" /> : <span className="w-[8px] h-[8px] rounded-full bg-ink" />}
          </span>
          <span className="min-w-0">
            <span className="block font-[family-name:var(--font-label)] text-xs font-bold tracking-wider text-bone whitespace-nowrap">{s.label}</span>
            <span className="block font-[family-name:var(--font-body)] text-[11px] text-bone/60 leading-tight">{s.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
