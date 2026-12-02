import { DigitalPass } from "@/components/pass/DigitalPass";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminClient } from "@/lib/supabase-admin";
import { kolkataColleges } from "@/config/event";


export default async function PassPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // Fetch participant from Supabase if token exists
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
  const venue = matchingCollege?.venue || "Main Auditorium Grounds";
  const dateStr = matchingCollege 
    ? "Fri, 15 Jan • 10:00 AM - 6:00 PM"
    : "Event Day • 10:00 AM";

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
            LIVE PASS TOKEN: {token}
          </span>
        </div>
      </div>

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
              Screenshot this ticket or keep this link saved. Staff scan the QR at the gate.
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
            startsAt={matchingCollege?.startsAt.toISOString()}
          />
        </div>

      </div>
    </div>
  );
}
