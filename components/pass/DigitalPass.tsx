"use client";

import { CornerBrackets } from "@/components/brand/CornerBrackets";
import { BarcodeSticker } from "@/components/brand/BarcodeSticker";
import { PhaseTracker } from "@/components/phase2/PhaseTracker";
import { useState } from "react";
import { QrCode } from "@/components/pass/QrCode";
import { Share2, Calendar, Lock } from "lucide-react";

type DigitalPassProps = {
  token?: string;
  passCode?: string;
  fullName?: string;
  rapName?: string;
  collegeName?: string;
  venue?: string;
  dateStr?: string;
  fragrance?: string;
  /** ISO start time of the campus event, used for the calendar file */
  startsAt?: string;
  endsAt?: string;
  checkedIn?: boolean;
  giftCollected?: boolean;
  phase2Done?: boolean;
  passUrl?: string;
};

export function DigitalPass({
  token = "wld_9921_x902",
  passCode = "WILD-882X",
  fullName = "Aryan Sen",
  rapName = "MC HYDRA",
  collegeName = "Jadavpur University",
  venue = "Main Auditorium Grounds",
  dateStr = "Fri, 15 Jan • 10 AM",
  fragrance = "Hydra Energy",
  startsAt,
  endsAt,
  checkedIn = false,
  giftCollected = false,
  phase2Done = false,
  passUrl: passUrlProp,
}: DigitalPassProps) {
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  // The QR encodes the pass URL; staff scanners extract the token from it.
  const passUrl = passUrlProp || `${process.env.NEXT_PUBLIC_APP_URL || "https://wildhaibro.vigorspace.co"}/pass/${token}`;

  const sharePass = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "My Wild Hai Bro pass", url: passUrl });
        return;
      }
      await navigator.clipboard.writeText(passUrl);
      setShareMsg("Pass link copied!");
    } catch {
      setShareMsg("Copy this page's link from your browser.");
    }
    setTimeout(() => setShareMsg(null), 2500);
  };

  const addToCalendar = () => {
    const start = startsAt ? new Date(startsAt) : null;
    if (!start || isNaN(start.getTime())) return;
    const endParsed = endsAt ? new Date(endsAt) : null;
    const end = endParsed && !isNaN(endParsed.getTime()) ? endParsed : new Date(start.getTime() + 8 * 60 * 60 * 1000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const esc = (t: string) => t.replace(/([,;])/g, "\\$1");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wild Hai Bro//Pass//EN",
      "BEGIN:VEVENT",
      `UID:${token}@wildhaibro.vigorspace.co`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${esc("Wild Hai Bro - " + collegeName)}`,
      `LOCATION:${esc(venue + ", " + collegeName)}`,
      `DESCRIPTION:${esc("Show your pass " + passCode + " at the gate. " + passUrl)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "wild-hai-bro.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="mb-4">
        <PhaseTracker checkedIn={checkedIn} phase2Done={phase2Done} />
      </div>

      {/* Main Gig Ticket Card */}
      <div className="bg-ink border-2 border-bone/25 rounded-md overflow-hidden shadow-[0_0_40px_rgba(240,65,12,0.25)] relative text-bone">
        {/* Top Header Bar */}
        <div className="bg-wild-orange text-ink px-4 py-2 flex justify-between items-center">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/wild-hai-bro-logo.jpg"
              alt="Wild Hai Bro"
              className="w-7 h-7 object-contain rounded-sm"
            />
            <span className="font-[family-name:var(--font-display)] text-xs tracking-wider font-bold">
              WILD HAI BRO
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-ink px-1.5 py-1 rounded-xs flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/wild-stone-logo.avif"
                alt="Wild Stone"
                className="h-3 w-auto object-contain"
              />
            </span>
            <span className="text-xs font-bold text-ink">×</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/vigor-launchpad-logo.png"
              alt="Vigor Launchpad"
              className="h-3.5 w-auto object-contain brightness-0"
            />
          </div>
        </div>

        {/* Main Ticket Body */}
        <div className="p-6">
          <div className="mb-5">
            <span className="text-[10px] font-[family-name:var(--font-label)] text-wild-orange uppercase tracking-[0.25em] font-bold block">
              OFFICIAL PARTICIPANT
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl text-bone mt-1 truncate">
              {rapName || fullName}
            </h2>
            {rapName && (
              <p className="text-xs font-[family-name:var(--font-body)] text-bone/60">
                Name: {fullName}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 mb-6 p-3 bg-ink-2 border border-bone/10 rounded-sm">
            <div>
              <span className="text-[9px] font-[family-name:var(--font-label)] text-bone/40 uppercase block">
                CAMPUS
              </span>
              <span className="text-xs font-[family-name:var(--font-label)] text-bone font-bold block break-words leading-snug">
                {collegeName}
              </span>
            </div>
            <div>
              <span className="text-[9px] font-[family-name:var(--font-label)] text-bone/40 uppercase block">
                DATE &amp; TIME
              </span>
              <span className="text-xs font-[family-name:var(--font-label)] text-wild-orange font-bold block break-words leading-snug">
                {dateStr}
              </span>
            </div>
            <div className="col-span-full pt-2 border-t border-bone/10">
              <span className="text-[9px] font-[family-name:var(--font-label)] text-bone/40 uppercase block">
                VENUE
              </span>
              <span className="text-xs font-[family-name:var(--font-body)] text-bone/70 block break-words">
                {venue}
              </span>
            </div>
          </div>

          {/* QR Code Container on Bone Panel with Corner Brackets */}
          <div className="text-center my-6">
            <CornerBrackets bracketSize={20} color="#000000" padding={12} className="inline-block">
              <div className="bg-bone text-ink p-4 rounded-xs inline-flex flex-col items-center shadow-md">
                <QrCode value={passUrl} size={168} />
                <span className="text-[10px] font-mono font-bold tracking-widest text-ink mt-2">
                  PASS CODE: {passCode}
                </span>
              </div>
            </CornerBrackets>
            <p className="text-[11px] font-[family-name:var(--font-body)] text-bone/50 mt-2">
              {giftCollected
                ? "Free sample collected. Thanks for pulling up!"
                : phase2Done
                ? "Free gift unlocked! Show this QR at the sample counter."
                : checkedIn
                  ? "You're checked in. Phase 2 is open below."
                  : "Show this QR at the stall. Keep this page open: Phase 2 opens here the moment you’re scanned."}
            </p>
          </div>
        </div>

        {/* Perforated Tear-off line */}
        <div className="relative py-2 flex items-center justify-between border-t border-b border-dashed border-bone/30 bg-ink-2/50 px-4">
          <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0c0c0c]" />
          <span className="text-[9px] font-mono tracking-widest text-bone/40 uppercase">
            TEAR OR SCAN AT GATE
          </span>
          <span className="text-[9px] font-mono tracking-widest text-wild-orange font-bold uppercase">
            #WILDHAIBRO-KOL
          </span>
          <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0c0c0c]" />
        </div>

        {/* Perforated Stub Footer */}
        <div className="p-4 bg-ink flex justify-between items-center">
          <BarcodeSticker label="VALID ENTRY" className="text-bone/50" />
          <div className="text-right">
            <span className="text-[9px] font-[family-name:var(--font-label)] text-bone/40 uppercase block">
              YOUR VIBE
            </span>
            <span className="text-xs font-[family-name:var(--font-label)] text-bone font-bold block">
              {fragrance}
            </span>
          </div>
        </div>
      </div>

      {/* Tap-to-open button (UX rule: cannot scan QR on own screen) */}
      <div className="mt-5 space-y-2">
        {checkedIn ? (
          <a
            href={`/s/${token}`}
            className="w-full bg-wild-orange text-ink font-[family-name:var(--font-label)] font-bold py-3.5 px-4 text-center block uppercase text-xs tracking-wider clip-chamfer-sm hover:brightness-110 shadow-[3px_3px_0px_#000] min-h-[44px]"
          >
            {phase2Done ? "VIEW MY FREE GIFT ↗" : "START PHASE 2 ↗"}
          </a>
        ) : (
          <div className="w-full border border-dashed border-bone/30 text-bone/60 font-[family-name:var(--font-label)] font-bold py-3.5 px-4 text-center uppercase text-xs tracking-wider flex items-center justify-center gap-2 min-h-[44px]">
            <Lock className="w-3.5 h-3.5" /> PHASE 2 UNLOCKS AFTER CHECK-IN
          </div>
        )}
        <div className="flex gap-2">
          <button
            onClick={sharePass}
            className="flex-1 bg-ink-2 border border-bone/25 text-bone font-[family-name:var(--font-label)] text-xs py-2.5 rounded-xs hover:bg-bone/10 min-h-[40px] flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5 text-wild-orange" />
            <span>{shareMsg || "Share Pass Link"}</span>
          </button>
          <button
            onClick={addToCalendar}
            disabled={!startsAt}
            className="flex-1 bg-ink-2 border border-bone/25 text-bone font-[family-name:var(--font-label)] text-xs py-2.5 rounded-xs hover:bg-bone/10 min-h-[40px] flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Calendar className="w-3.5 h-3.5 text-wild-orange" />
            <span>Add to Calendar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
