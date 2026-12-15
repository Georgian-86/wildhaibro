"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { getSavedPassToken } from "@/lib/saved-pass";

/** Top-right shortcut back to the student's pass: their saved pass, or the finder. */
export function MyPassButton() {
  const [href, setHref] = useState("/find-pass");
  useEffect(() => {
    const t = getSavedPassToken();
    if (t) setHref(`/pass/${t}`);
  }, []);
  return (
    <Link
      href={href}
      className="fixed top-3 right-3 z-50 inline-flex items-center gap-1.5 bg-ink/85 backdrop-blur-md border border-bone/25 hover:border-wild-orange text-bone font-[family-name:var(--font-label)] font-bold text-[11px] uppercase tracking-wider px-3 py-2 min-h-[40px] clip-chamfer-sm"
    >
      <Ticket className="w-[15px] h-[15px] text-wild-orange" /> My pass
    </Link>
  );
}
