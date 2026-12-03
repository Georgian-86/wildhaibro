"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * While a student waits at the stall, poll for the staff check-in and refresh the page
 * when it lands, so Phase 2 appears without a manual reload. Polls only while the tab is
 * visible and stops after 30 minutes.
 */
export function CheckInWatcher({ token }: { token: string }) {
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
          router.refresh();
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
  }, [token, router]);
  return null;
}
