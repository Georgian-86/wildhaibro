"use client";

import { useEffect, useState } from "react";
import { getSavedPassToken } from "@/lib/saved-pass";

export function StickyMobileCTA() {
  const [heroCtaVisible, setHeroCtaVisible] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => setSaved(getSavedPassToken()), []);

  useEffect(() => {
    const hero = document.getElementById("hero-cta");
    const form = document.getElementById("register");
    const heroObs = new IntersectionObserver(([e]) => setHeroCtaVisible(e.isIntersecting), { threshold: 0.1 });
    const formObs = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { threshold: 0.1 });
    if (hero) heroObs.observe(hero);
    if (form) formObs.observe(form);
    return () => {
      heroObs.disconnect();
      formObs.disconnect();
    };
  }, []);

  const scrollToRegister = () => {
    document.getElementById("register")?.scrollIntoView({ behavior: "smooth" });
  };

  if (heroCtaVisible || formVisible) return null;

  return (
    <aside
      aria-label="Quick actions"
      className="fixed bottom-0 left-0 right-0 z-50 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] bg-ink/95 backdrop-blur-md border-t border-bone/20 md:hidden flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/wild-hai-bro-logo.jpg" alt="" className="w-9 h-9 object-contain rounded-md border border-bone/20 shrink-0" />
        {saved ? (
          <span className="hidden min-[400px]:inline font-[family-name:var(--font-display)] text-xs text-bone leading-tight whitespace-nowrap">
            WILD HAI BRO
          </span>
        ) : (
          <a href="/find-pass" className="font-[family-name:var(--font-label)] text-[11px] font-bold uppercase text-bone/80 underline underline-offset-2 whitespace-nowrap">
            My pass
          </a>
        )}
      </div>
      {saved ? (
        <a
          href={`/pass/${saved}`}
          className="ml-auto bg-wild-orange text-ink font-[family-name:var(--font-label)] font-bold text-xs uppercase px-5 py-2.5 clip-chamfer-sm shadow-[2px_2px_0px_#000] min-h-[44px] inline-flex items-center whitespace-nowrap"
        >
          MY PASS ↗
        </a>
      ) : (
      <button
        onClick={scrollToRegister}
        className="ml-auto bg-wild-orange text-ink font-[family-name:var(--font-label)] font-bold text-xs uppercase px-5 py-2.5 clip-chamfer-sm active:translate-x-0.5 shadow-[2px_2px_0px_#000] min-h-[44px] whitespace-nowrap"
      >
        GET YOUR PASS ↗
      </button>
      )}
    </aside>
  );
}
