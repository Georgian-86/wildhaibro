"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Gift, Check, Ban, Ticket } from "lucide-react";
import Link from "next/link";
import { eventConfig } from "@/config/event";
import { CornerBrackets } from "@/components/brand/CornerBrackets";

export type ClientClaim = {
  claim_code: string;
  variant: string;
  redeemed_at: string | null;
  voided_at: string | null;
};

const BOTTLE_IMG: Record<string, string> = {
  edge: "/campaign/bottle_edge.jpg",
  king: "/campaign/bottle_king.jpg",
  icon: "/campaign/bottle_icon.jpg",
  "hydra-energy": "/campaign/bottle_hydra.jpg",
  "night-rider": "/campaign/bottle_nightrider.jpg",
};

function product(id: string) {
  return eventConfig.products.find((p) => p.id === id) ?? { id, name: id, color: "#F0410C" };
}

/** Phase 2 step 2 → reward animation → claim card. */
export function ClaimFlow({ token, initialClaim, firstName }: { token: string; initialClaim: ClientClaim | null; firstName: string }) {
  const router = useRouter();
  const [claim, setClaim] = useState<ClientClaim | null>(initialClaim);
  const [revealing, setRevealing] = useState(false);
  const finishReveal = useCallback(() => {
    setRevealing(false);
    router.refresh(); // updates the phase tracker above
  }, [router]);

  if (claim && !revealing) return <ClaimCard claim={claim} token={token} />;
  if (claim && revealing) return <RewardReveal claim={claim} firstName={firstName} onDone={finishReveal} />;
  return (
    <VariantPicker
      token={token}
      onClaimed={(c) => {
        setClaim(c);
        setRevealing(true);
      }}
    />
  );
}

function VariantPicker({ token, onClaimed }: { token: string; onClaimed: (c: ClientClaim) => void }) {
  const [selected, setSelected] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!selected) return setError("Tap the variant you liked best.");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passToken: token, variant: selected }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      onClaimed(data.claim);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  };

  return (
    <div className="bg-ink-2 border border-bone/20 p-6 sm:p-10 clip-chamfer">
      <span className="font-[family-name:var(--font-label)] text-xs text-wild-orange uppercase tracking-[0.25em] font-bold block mb-1">
        PHASE 2 • STEP 2 OF 2
      </span>
      <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-4xl text-bone leading-tight">WHICH ONE HIT DIFFERENT?</h1>
      <p className="font-[family-name:var(--font-body)] text-xs sm:text-sm text-bone/60 mt-1 mb-6">
        Story received. Pick the Wild Stone variant you liked best at the stall. This locks in your free sample.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" role="radiogroup" aria-label="Wild Stone variants">
        {eventConfig.products.map((p) => {
          const on = selected === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setSelected(p.id)}
              className={`relative p-2 pb-3 text-center border-2 transition-all clip-chamfer-sm last:col-span-2 sm:last:col-span-1 ${
                on ? "border-wild-orange bg-wild-orange/15 scale-[1.03] shadow-[0_0_24px_rgba(240,65,12,0.45)]" : "border-bone/15 bg-ink hover:border-bone/40"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BOTTLE_IMG[p.id]} alt="" className="w-full aspect-[3/4] object-cover mb-2 bg-ink" loading="lazy" />
              <span className="block font-[family-name:var(--font-label)] text-xs text-bone uppercase font-bold">{p.name}</span>
              <span className="block h-[4px] mt-1.5 mx-auto w-[32px]" style={{ backgroundColor: p.color }} />
              {on && (
                <span className="absolute top-1.5 right-1.5 w-[24px] h-[24px] rounded-full bg-wild-orange text-ink flex items-center justify-center">
                  <Check className="w-[16px] h-[16px] stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && <p className="text-logo-red text-xs font-[family-name:var(--font-label)] font-bold mt-4">{error}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={busy}
        className="mt-6 w-full bg-wild-orange text-ink font-[family-name:var(--font-display)] text-lg py-4 uppercase tracking-wider clip-chamfer-sm hover:brightness-110 disabled:opacity-60 shadow-[4px_4px_0px_#000] min-h-[50px]"
      >
        {busy ? "LOCKING IT IN..." : selected ? `LOCK IN ${product(selected).name.toUpperCase()} ➔` : "PICK A VARIANT"}
      </button>
    </div>
  );
}

function RewardReveal({ claim, firstName, onDone }: { claim: ClientClaim; firstName: string; onDone: () => void }) {
  const reduced = useReducedMotion();
  const p = product(claim.variant);
  const sparks = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2;
        const dist = 120 + (i % 4) * 35;
        return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, c: i % 3 === 0 ? p.color : i % 3 === 1 ? "#F0410C" : "#E4E1D8" };
      }),
    [p.color],
  );

  useEffect(() => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([60, 40, 120]);
    const t = setTimeout(onDone, reduced ? 1200 : 3400);
    return () => clearTimeout(t);
  }, [onDone, reduced]);

  return (
    <div
      className="relative min-h-[420px] flex flex-col items-center justify-center overflow-hidden bg-ink-2 border-2 border-wild-orange clip-chamfer p-8 text-center"
      role="status"
      aria-live="polite"
      onClick={onDone}
    >
      {!reduced &&
        sparks.map((s, i) => (
          <motion.span
            key={i}
            className="absolute w-2.5 h-2.5"
            style={{ backgroundColor: s.c, top: "45%", left: "50%" }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
            animate={{ x: s.x, y: s.y, opacity: [0, 1, 0], scale: [0.4, 1.2, 0.6], rotate: 220 }}
            transition={{ duration: 1.3, delay: 0.55, ease: "easeOut" }}
          />
        ))}

      <motion.div
        initial={reduced ? false : { scale: 0.2, rotate: -25, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 14 }}
        className="relative w-28 h-28 rounded-full flex items-center justify-center mb-6"
        style={{ backgroundColor: p.color, boxShadow: `0 0 60px ${p.color}` }}
      >
        <Gift className="w-14 h-14 text-bone" strokeWidth={1.75} />
      </motion.div>

      <motion.div
        initial={reduced ? false : { scale: 2.4, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: -3 }}
        transition={{ delay: 0.5, duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
        className="border-4 border-wild-orange text-wild-orange font-[family-name:var(--font-display)] text-2xl sm:text-3xl px-5 py-2 uppercase tracking-widest"
      >
        FREE SAMPLE UNLOCKED
      </motion.div>

      <motion.p
        initial={reduced ? false : { y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 1.1 }}
        className="font-[family-name:var(--font-body)] text-sm text-bone/80 mt-5 max-w-xs"
      >
        Respect, {firstName}. A Wild Stone {p.name} sample has your name on it.
      </motion.p>
      <span className="sr-only">Your gift code is {claim.claim_code}</span>
    </div>
  );
}

function ClaimCard({ claim, token }: { claim: ClientClaim; token: string }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const p = product(claim.variant);

  // Re-check status when the student comes back to the tab (e.g. after the counter scans their pass).
  useEffect(() => {
    const onVis = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [router]);

  const status = claim.voided_at ? "void" : claim.redeemed_at ? "redeemed" : "ready";
  const when = claim.redeemed_at
    ? new Date(claim.redeemed_at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })
    : "";
  const live = status === "ready" && !reduced;

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <CornerBrackets bracketSize={28} color="#F0410C" padding={12} className="w-full">
          <div className="relative overflow-hidden bg-ink-2 border-2 border-wild-orange p-5 sm:p-8 clip-chamfer text-center">
            {/* Rotating light rays behind the bottle */}
            {status === "ready" && (
              <motion.div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-[38%] w-[520px] h-[520px] -translate-x-1/2 -translate-y-1/2 opacity-40"
                style={{ background: `repeating-conic-gradient(from 0deg, ${p.color}55 0deg 10deg, transparent 10deg 30deg)`, maskImage: "radial-gradient(circle, black 20%, transparent 65%)", WebkitMaskImage: "radial-gradient(circle, black 20%, transparent 65%)" }}
                animate={live ? { rotate: 360 } : undefined}
                transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
              />
            )}
            <div className="relative">
              <motion.span
                className="inline-flex items-center gap-2 font-[family-name:var(--font-label)] text-xs text-wild-orange uppercase tracking-[0.3em] font-bold mb-2"
                animate={live ? { opacity: [1, 0.55, 1] } : undefined}
                transition={{ duration: 1.8, repeat: Infinity }}
              >
                <Gift className="w-[16px] h-[16px]" /> FREE GIFT UNLOCKED
              </motion.span>
              <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl text-bone leading-tight">WILD STONE {p.name.toUpperCase()}</h1>

              <motion.div
                className={`mx-auto mt-5 w-36 sm:w-44 ${status !== "ready" ? "opacity-40 grayscale" : ""}`}
                animate={live ? { y: [0, -10, 0], rotate: [-2, 2, -2] } : undefined}
                transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              >
                {BOTTLE_IMG[p.id] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={BOTTLE_IMG[p.id]} alt={`Wild Stone ${p.name}`} className="w-full aspect-[3/4] object-cover border-2 shadow-[0_0_40px_rgba(240,65,12,0.45)]" style={{ borderColor: p.color }} />
                )}
              </motion.div>

              {status === "ready" && (
                <>
                  <p className="font-[family-name:var(--font-body)] text-sm text-bone/80 mt-5 max-w-sm mx-auto">
                    Head to the Wild Hai Bro sample counter and show <strong className="text-bone">your pass QR</strong>. Staff scan it once and hand over your sample.
                  </p>
                  <Link
                    href={`/pass/${token}`}
                    className="mt-5 inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3.5 bg-wild-orange text-ink font-[family-name:var(--font-label)] font-bold text-sm uppercase tracking-wider clip-chamfer"
                  >
                    <Ticket className="w-[18px] h-[18px]" /> Show my pass QR
                  </Link>
                </>
              )}
              {status === "redeemed" && (
                <p className="inline-flex items-center gap-2 mt-5 px-3 py-1.5 bg-green-500/15 border border-green-500/50 text-green-400 font-[family-name:var(--font-label)] text-xs font-bold uppercase">
                  <Check className="w-[16px] h-[16px]" /> Collected at {when}. Enjoy!
                </p>
              )}
              {status === "void" && (
                <p className="inline-flex items-center gap-2 mt-5 px-3 py-1.5 bg-logo-red/15 border border-logo-red/50 text-logo-red font-[family-name:var(--font-label)] text-xs font-bold uppercase">
                  <Ban className="w-[16px] h-[16px]" /> This gift was voided. Please see the staff.
                </p>
              )}
              <p className="font-[family-name:var(--font-body)] text-[11px] text-bone/45 mt-4">
                One sample per person · Ref <span className="font-mono select-all">{claim.claim_code}</span>
              </p>
            </div>
          </div>
        </CornerBrackets>
      </motion.div>
    </AnimatePresence>
  );
}
