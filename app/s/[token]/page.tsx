import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmissionForm } from "@/components/forms/SubmissionForm";
import { StepTrack } from "@/components/brand/StepTrack";
import { getAdminClient } from "@/lib/supabase-admin";
import { kolkataColleges } from "@/config/event";


export default async function SubmissionRoute({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let participant: any = null;
  if (token && token.length <= 64) {
    const { data } = await getAdminClient()
      .from("participants")
      .select("full_name, pass_code, college_id, college_other, generated_rap_name, fragrance_preference")
      .eq("pass_token", token)
      .maybeSingle();
    participant = data;
  }
  if (!participant) notFound();

  const matchingCollege = participant?.college_id 
    ? kolkataColleges.find((c) => c.id === participant.college_id) 
    : null;

  const collegeName = matchingCollege?.collegeName || participant?.college_other || "Jadavpur University";
  const fullName = participant.full_name;
  const rapName = participant?.generated_rap_name || "MC HYDRA";

  return (
    <div className="min-h-screen bg-ink text-bone py-10 px-4">
      {/* Top Header */}
      <div className="max-w-3xl mx-auto mb-6 flex justify-between items-center border-b border-bone/15 pb-4">
        <Link
          href="/"
          className="text-xs font-[family-name:var(--font-label)] text-wild-orange hover:underline font-bold"
        >
          ← BACK TO MICROSITE
        </Link>
        <span className="text-xs font-[family-name:var(--font-label)] text-bone/50 uppercase">
          STAGE 4-5 • SCAN &amp; SUBMISSION
        </span>
      </div>

      <div className="max-w-3xl mx-auto mb-6">
        {/* Step Track */}
        <div className="bg-ink-2/70 border border-bone/15 p-2 rounded-sm mb-6">
          <StepTrack currentStep={4} />
        </div>

        {/* Submission Form */}
        <SubmissionForm
          participantName={fullName}
          rapName={rapName}
          collegeName={collegeName}
          isDemo={false}
          token={token}
        />
      </div>
    </div>
  );
}
