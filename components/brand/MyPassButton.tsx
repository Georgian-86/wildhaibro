"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { getSavedPassToken } from "@/lib/saved-pass";

function useMyPassHref() {
  const [href, setHref] = useState("/find-pass");
  useEffect(() => {
    const t = getSavedPassToken();
    if (t) setHref(`/pass/${t}`);
  }, []);
  return href;
}

/** Floating shortcut back to the student's pass (tablet/desktop; phones use the hero link + bottom bar). */
export function MyPassButton() {
  const href = useMyPassHref();
  return (
    <Link
      href={href}
      className="hidden md:inline-flex fixed top-4 right-4 z-50 items-center gap-1.5 bg-ink/85 backdrop-blur-md border border-bone/25 hover:border-wild-orange text-bone font-[family-name:var(--font-label)] font-bold text-[11px] uppercase tracking-wider px-3 py-2 min-h-[40px] clip-chamfer-sm"
    >
      <Ticket className="w-[15px] h-[15px] text-wild-orange" /> My pass
    </Link>
  );
}

/** Inline "Already registered?" link for the hero. */
export function MyPassLink({ className = "" }: { className?: string }) {
  const href = useMyPassHref();
  return (
    <Link href={href} className={`inline-flex items-center gap-1.5 text-sm text-bone/70 hover:text-bone font-[family-name:var(--font-body)] ${className}`}>
      <Ticket className="w-[15px] h-[15px] text-wild-orange" />
      Already registered? <span className="font-bold text-wild-orange underline underline-offset-2">Open my pass</span>
    </Link>
  );
}
