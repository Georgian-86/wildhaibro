import Link from "next/link";
import { Lock, Clock } from "lucide-react";

/** Full-card message for a locked (pre check-in) or closed Phase 2. */
export function PhaseNotice({ kind, title, body, token }: { kind: "locked" | "closed"; title: string; body: string; token: string }) {
  const Icon = kind === "locked" ? Lock : Clock;
  return (
    <div className="bg-ink-2 border border-bone/20 p-8 clip-chamfer text-center">
      <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-bone/10 flex items-center justify-center">
        <Icon className="w-7 h-7 text-wild-orange" />
      </div>
      <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl text-bone mb-2">{title}</h1>
      <p className="font-[family-name:var(--font-body)] text-sm text-bone/70 max-w-md mx-auto mb-6 leading-relaxed">{body}</p>
      <Link
        href={`/pass/${token}`}
        className="inline-block bg-wild-orange text-ink font-[family-name:var(--font-label)] font-bold px-6 py-3 uppercase text-xs tracking-wider clip-chamfer-sm hover:brightness-110"
      >
        Open my pass
      </Link>
    </div>
  );
}
