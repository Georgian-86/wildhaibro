import { DigitalPass } from "@/components/pass/DigitalPass";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadParticipantState } from "@/lib/participant-state";
import { formatCollegeDate } from "@/lib/colleges";
import { appBaseUrl } from "@/lib/app-url";
import { RememberPass } from "@/components/pass/RememberPass";
import { CheckInWatcher } from "@/components/pass/CheckInWatcher";

export const dynamic = "force-dynamic";


export default async function PassPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const state = await loadParticipantState(token);
  if (!state) notFound();
  const { participant, college, phase, claim } = state;

  const collegeName = college?.name || participant.college_other || "Campus to be assigned";
  const other = !college && !!participant.college_other;
  const venue = college?.venue || (other ? "Any Wild Hai Bro tour stop" : "Venue to be announced");
  const dateStr = college ? formatCollegeDate(college) : other ? "Walk in on any tour date" : "Date to be announced";

  const fullName = participant.full_name;
  const passCode = participant.pass_code;
  const rapName = participant?.generated_rap_name || "MC HYDRA";
  const fragrance = participant?.fragrance_preference || "Hydra Energy";

  return (
    <div className="min-h-screen bg-ink text-bone py-10 px-4">
      <div className="max-w-4xl mx-auto mb-8 flex justify-between items-center border-b border-bone/15 pb-4">
        <Link
          href="/"
          className="text-xs font-[family-name:var(--font-label)] text-wild-orange hover:underline font-bold"
        >
          ← BACK TO MICROSITE
        </Link>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-[family-name:var(--font-label)] text-bone/60 uppercase">
            {participant.checked_in_at ? "CHECKED IN" : "PASS ACTIVE"}
          </span>
        </div>
      </div>

      <RememberPass token={token} />
      {!participant.checked_in_at && <CheckInWatcher token={token} openPhase2 />}
      <div className="max-w-4xl mx-auto space-y-16">
        {/* View 1: Digital Gig Ticket (Mobile-first) */}
        <div>
          <div className="text-center mb-6">
            <span className="font-[family-name:var(--font-label)] text-xs text-wild-orange uppercase tracking-[0.3em] font-bold block mb-1">
              CAMPUS FEST ADMISSION
            </span>
            <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl text-bone">
              YOUR DIGITAL PASS
            </h1>
            <p className="font-[family-name:var(--font-body)] text-xs sm:text-sm text-bone/60 mt-1">
              Screenshot this ticket or keep this link saved. One QR for everything: staff scan it to check you in and again at the sample counter.
            </p>
          </div>

          <DigitalPass
            token={token}
            passCode={passCode}
            fullName={fullName}
            rapName={rapName}
            collegeName={collegeName}
            venue={venue}
            dateStr={dateStr}
            fragrance={fragrance}
            startsAt={college?.startsAt}
            endsAt={college?.endsAt}
            checkedIn={!!participant.checked_in_at}
            phase2Done={phase === "claimed"}
            giftCollected={!!claim?.redeemed_at}
            passUrl={`${appBaseUrl()}/pass/${token}`}
          />
        </div>

      </div>
    </div>
  );
}
