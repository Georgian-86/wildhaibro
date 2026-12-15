"use client";

import { motion, useReducedMotion } from "framer-motion";
import { copy } from "@/content/copy";
import { FileText, QrCode, ScanLine, Camera, Gift, Award } from "lucide-react";

const steps = [
  {
    num: "01",
    title: "REGISTER IN 60 SEC",
    desc: "Fill the form on this page. Pick your college, or choose Other if yours isn't listed.",
    Icon: FileText,
    tag: "60 SEC",
  },
  {
    num: "02",
    title: "GET YOUR QR PASS",
    desc: "Your pass opens instantly and lands in your email. One QR does everything, so keep it handy.",
    Icon: QrCode,
    tag: "INSTANT",
  },
  {
    num: "03",
    title: "SHOW UP & GET SCANNED",
    desc: "Come to the Wild Hai Bro stall on your campus date. Staff scan your pass and Phase 2 opens on your phone.",
    Icon: ScanLine,
    tag: "EVENT DAY",
  },
  {
    num: "04",
    title: "PLAY & POST YOUR STORY",
    desc: "Hit the games, then post an Instagram story tagging @wildhaibro and upload 1-5 screenshots.",
    Icon: Camera,
    tag: "1-5 SHOTS",
  },
  {
    num: "05",
    title: "PICK YOUR WILD STONE",
    desc: "Choose your favourite fragrance from the range. Your free gift unlocks right away.",
    Icon: Gift,
    tag: "UNLOCKED",
  },
  {
    num: "06",
    title: "COLLECT YOUR FREE SAMPLE",
    desc: "Show the same pass QR at the sample counter and walk away with your Wild Stone sample.",
    Icon: Award,
    tag: "FREE GIFT",
  },
];

export function HowItWorks() {
  const reduced = useReducedMotion();

  return (
    <section id="how-it-works" className="py-12 md:py-16 px-4 bg-ink border-b border-bone/10 relative overflow-hidden">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <span className="font-[family-name:var(--font-label)] text-xs text-wild-orange uppercase tracking-[0.3em] font-bold block mb-2">
            THE 6-STEP PARTICIPANT FLOW
          </span>
          <motion.h2
            className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl md:text-5xl text-bone"
            initial={reduced ? {} : { y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true }}
          >
            {copy.howItWorks.title}
          </motion.h2>
          <p className="font-[family-name:var(--font-body)] text-bone/60 text-sm md:text-base mt-2 max-w-lg mx-auto">
            Register, get scanned, post your story, collect your free sample. All on the same day.
          </p>
        </div>

        {/* Connected 6-stop Track */}
        <div className="relative">
          {/* Desktop connecting hazard track line running behind cards */}
          <div
            className="hidden lg:block absolute left-4 right-4 top-1/2 -translate-y-1/2 h-2 pointer-events-none z-0"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, #F0410C 0, #F0410C 8px, #000 8px, #000 16px)",
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 relative z-10">
            {steps.map((step, i) => (
              <motion.div
                key={step.num}
                className="bg-ink-2 border-2 border-bone/20 p-5 relative group hover:border-wild-orange transition-all clip-chamfer-sm shadow-[4px_4px_0px_rgba(240,65,12,0.15)] flex flex-col justify-between"
                initial={reduced ? {} : { y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
              >
                {/* Top bar with stop number & high-contrast chip */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4 pb-2 border-b border-bone/10">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 bg-wild-orange inline-block shrink-0" />
                      <span className="font-[family-name:var(--font-label)] text-[11px] font-bold text-bone/50 tracking-widest">STOP</span>
                      <span className="font-[family-name:var(--font-display)] text-2xl text-wild-orange leading-none">{step.num}</span>
                    </div>
                    {/* High contrast badge */}
                    <span className="shrink-0 whitespace-nowrap text-[10px] font-[family-name:var(--font-label)] font-black px-2 py-0.5 bg-wild-orange text-ink uppercase tracking-wider rounded-xs shadow-xs">
                      {step.tag}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xs bg-ink border border-bone/20 flex items-center justify-center text-wild-orange group-hover:bg-wild-orange group-hover:text-ink transition-colors">
                      <step.Icon className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <h3 className="font-[family-name:var(--font-label)] text-sm sm:text-base text-bone font-bold uppercase tracking-wider">
                      {step.title}
                    </h3>
                  </div>

                  <p className="font-[family-name:var(--font-body)] text-xs sm:text-sm text-bone/70 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                {/* Bottom track indicator */}
                <div className="mt-4 pt-2.5 border-t border-bone/10 flex items-center justify-between text-[10px] font-[family-name:var(--font-label)] text-bone/40">
                  <span>STAGE {i + 1} OF 6</span>
                  <span className="text-wild-orange group-hover:translate-x-1 transition-transform">{i < steps.length - 1 ? "NEXT STOP ➔" : "DONE ✓"}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
