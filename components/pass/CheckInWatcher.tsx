"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * While a student waits at the stall, poll for the staff check-in and refresh the page
 * when it lands, so Phase 2 appears without a manual reload. Polls only while the tab is
 * visible and stops after 30 minutes.
 */
export function CheckInWatcher({ token, openPhase2 = false }: { token: string; openPhase2?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    let stopped = false;
    const until = Date.now() + 30 * 60 * 1000;
    const check = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/pass-status?token=${encodeURIComponent(token)}`, { cache: "no-store" });
        const data = await res.json();
        if (data.checkedIn && !stopped) {
          stopped = true;
          navigator.vibrate?.(80);
          // From the pass, jump straight into Phase 2; elsewhere just re-render.
          if (openPhase2) router.push(`/s/${token}?welcome=1`);
          else router.refresh();
        }
      } catch {
        /* offline: try again next tick */
      }
    };
    const id = setInterval(() => (Date.now() > until ? clearInterval(id) : check()), 5000);
    const onVis = () => check();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [token, router, openPhase2]);
  return null;
}
