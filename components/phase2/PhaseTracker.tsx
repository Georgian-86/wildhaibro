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
    <ol className="grid grid-cols-2 gap-2" aria-label="Your progress">
      {steps.map((s) => (
        <li
          key={s.label}
          aria-current={s.state === "current" ? "step" : undefined}
          className={`flex items-center gap-3 p-3 border clip-chamfer-sm ${
            s.state === "done"
              ? "border-green-500/50 bg-green-500/10"
              : s.state === "current"
                ? "border-wild-orange bg-wild-orange/10"
                : "border-bone/15 bg-ink-2/60 opacity-70"
          }`}
        >
          <span
            className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${
              s.state === "done" ? "bg-green-500 text-ink" : s.state === "current" ? "bg-wild-orange text-ink" : "bg-bone/15 text-bone/60"
            }`}
          >
            {s.state === "done" ? <Check className="w-4 h-4 stroke-[3]" /> : s.state === "locked" ? <Lock className="w-4 h-4" /> : <span className="w-2 h-2 rounded-full bg-ink" />}
          </span>
          <span className="min-w-0">
            <span className="block font-[family-name:var(--font-label)] text-xs font-bold tracking-wider text-bone">{s.label}</span>
            <span className="block font-[family-name:var(--font-body)] text-[11px] text-bone/60 leading-tight">{s.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
