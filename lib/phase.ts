export type PhaseState = "phase1" | "story" | "pick" | "claimed" | "closed";

export type PhaseInput = {
  checkedInAt: string | null;
  hasSubmission: boolean;
  submissionRejected: boolean;
  hasClaim: boolean;
};

export type PhaseWindow = { endsAt: string; graceMinutes: number };

export function phase2ClosesAt(college: PhaseWindow): Date {
  return new Date(new Date(college.endsAt).getTime() + (college.graceMinutes || 0) * 60_000);
}

/** Where a participant is in the two-phase flow. A claim stays visible after Phase 2 closes. */
export function getPhaseState(p: PhaseInput, college: PhaseWindow | null, now: Date = new Date()): PhaseState {
  if (!p.checkedInAt) return "phase1";
  if (p.hasClaim) return "claimed";
  if (!college || now > phase2ClosesAt(college)) return "closed";
  if (!p.hasSubmission || p.submissionRejected) return "story";
  return "pick";
}
