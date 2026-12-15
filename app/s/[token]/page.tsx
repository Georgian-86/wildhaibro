import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmissionForm } from "@/components/forms/SubmissionForm";
import { ClaimFlow } from "@/components/phase2/ClaimFlow";
import { PhaseNotice } from "@/components/phase2/PhaseNotice";
import { CheckInWatcher } from "@/components/pass/CheckInWatcher";
import { RememberPass } from "@/components/pass/RememberPass";
import { PhaseTracker } from "@/components/phase2/PhaseTracker";
import { loadParticipantState } from "@/lib/participant-state";
import { formatCollegeDate, formatDateTime } from "@/lib/colleges";
import { phase2ClosesAt } from "@/lib/phase";

export const dynamic = "force-dynamic";

export default async function Phase2Page({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { token } = await params;
  const welcome = (await searchParams).welcome === "1";
  const state = await loadParticipantState(token);
  if (!state) notFound();

  const { participant, college, submission, claim, phase } = state;
  const collegeName = college?.name || participant.college_other || "your campus";
  const rapName = participant.generated_rap_name || "MC HYDRA";
  const firstName = participant.full_name.split(" ")[0] || participant.full_name;

  let content: React.ReactNode;
  switch (phase) {
    case "phase1":
      content = (
        <>
        <CheckInWatcher token={token} />
        <PhaseNotice
          kind="locked"
          token={token}
          title="PHASE 2 IS LOCKED"
          body={
            college
              ? `Phase 2 unlocks once you're scanned in at ${college.name} on ${formatCollegeDate(college)}. Show the QR on your pass at the Wild Hai Bro stall.`
              : "Phase 2 unlocks once you're scanned in at the event. Show the QR on your pass at the Wild Hai Bro stall."
          }
        />
        </>
      );
      break;
    case "closed":
      content = (
        <PhaseNotice
          kind="closed"
          token={token}
          title="PHASE 2 HAS CLOSED"
          body={
            college
              ? `Phase 2 for ${college.name} closed at ${formatDateTime(phase2ClosesAt(college).toISOString())}. Thanks for pulling up!`
              : "Phase 2 is closed for your pass. Please speak to the Wild Hai Bro team."
          }
        />
      );
      break;
    case "story":
      content = (
        <>
          {submission?.status === "rejected" && (
            <p className="mb-4 p-3 border border-logo-red/50 bg-logo-red/10 text-sm text-bone font-[family-name:var(--font-body)]">
              Our team couldn&apos;t verify your last story. Please post again with <strong>@wildhaibro</strong> clearly tagged and re-upload.
            </p>
          )}
          <SubmissionForm participantName={participant.full_name} rapName={rapName} collegeName={collegeName} isDemo={false} token={token} />
        </>
      );
      break;
    case "pick":
    case "claimed":
      content = (
        <ClaimFlow
          token={token}
          firstName={firstName}
          initialClaim={claim ? { claim_code: claim.claim_code, variant: claim.variant, redeemed_at: claim.redeemed_at, voided_at: claim.voided_at } : null}
        />
      );
      break;
  }

  return (
    <div className="min-h-screen bg-ink text-bone py-10 px-4">
      <div className="max-w-3xl mx-auto mb-6 flex justify-between items-center border-b border-bone/15 pb-4 gap-3">
        <Link href={`/pass/${token}`} className="text-xs font-[family-name:var(--font-label)] text-wild-orange hover:underline font-bold">
          ← MY PASS
        </Link>
        <span className="text-xs font-[family-name:var(--font-label)] text-bone/50 uppercase text-right">{collegeName}</span>
      </div>
      <RememberPass token={token} />
      <div className="max-w-3xl mx-auto space-y-6">
        {welcome && phase === "story" && (
          <p role="status" className="p-3 border border-green-500/50 bg-green-500/10 text-sm text-bone font-[family-name:var(--font-body)]">
            <strong className="text-green-400">You&apos;re checked in!</strong> Two quick steps and your free Wild Stone sample is yours.
          </p>
        )}
        <PhaseTracker checkedIn={!!participant.checked_in_at} phase2Done={phase === "claimed"} />
        {content}
      </div>
    </div>
  );
}
