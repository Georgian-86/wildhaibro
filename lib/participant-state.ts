import { getAdminClient } from "@/lib/supabase-admin";
import { getCollege, type College } from "@/lib/colleges";
import { getPhaseState, type PhaseState } from "@/lib/phase";

export type ParticipantRow = {
  id: string;
  pass_token: string;
  pass_code: string;
  full_name: string;
  college_id: string | null;
  college_other: string | null;
  generated_rap_name: string | null;
  fragrance_preference: string | null;
  checked_in_at: string | null;
};
export type SubmissionRow = { id: string; status: string; product_preference: string | null; created_at: string };
export type ClaimRow = {
  id: string;
  claim_code: string;
  variant: string;
  created_at: string;
  redeemed_at: string | null;
  voided_at: string | null;
};

export type ParticipantState = {
  participant: ParticipantRow;
  college: College | null;
  submission: SubmissionRow | null;
  claim: ClaimRow | null;
  phase: PhaseState;
};

/** Everything the student-facing pages and APIs need to decide what a pass holder may do. */
export async function loadParticipantState(token: string): Promise<ParticipantState | null> {
  if (!token || token.length > 64) return null;
  const db = getAdminClient();
  const { data: participant } = await db
    .from("participants")
    .select("id, pass_token, pass_code, full_name, college_id, college_other, generated_rap_name, fragrance_preference, checked_in_at")
    .eq("pass_token", token)
    .maybeSingle();
  if (!participant) return null;

  const [college, sub, claim] = await Promise.all([
    getCollege(participant.college_id).catch(() => null),
    db.from("submissions").select("id, status, product_preference, created_at").eq("participant_id", participant.id).maybeSingle(),
    db
      .from("gift_claims")
      .select("id, claim_code, variant, created_at, redeemed_at, voided_at")
      .eq("participant_id", participant.id)
      .maybeSingle(),
  ]);

  // Fail loudly: treating a failed lookup as "no story / no claim" would let a student redo steps.
  if (sub.error) {
    console.error("loadParticipantState submissions error:", sub.error);
    throw new Error("Couldn't load submission");
  }
  if (claim.error) {
    console.error("loadParticipantState gift_claims error:", claim.error);
    throw new Error("Couldn't load gift claim");
  }
  const submission = (sub.data as SubmissionRow | null) ?? null;
  const claimRow = (claim.data as ClaimRow | null) ?? null;
  const phase = getPhaseState(
    {
      checkedInAt: participant.checked_in_at,
      hasSubmission: !!submission,
      submissionRejected: submission?.status === "rejected",
      // A voided claim still counts (student sees "voided, see staff"). Rejecting a story
      // deletes its unredeemed claim instead, so the student can redo Phase 2.
      hasClaim: !!claimRow,
    },
    college,
  );
  return { participant: participant as ParticipantRow, college, submission, claim: claimRow, phase };
}
