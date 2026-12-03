import { NextRequest, NextResponse, after } from "next/server";
import { sendGiftEmail } from "@/lib/phase-emails";
import { getAdminClient } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { eventConfig } from "@/config/event";
import { generateClaimCode } from "@/lib/codes";
import { loadParticipantState } from "@/lib/participant-state";

const VARIANTS = new Set<string>(eventConfig.products.map((p) => p.id));

/** Phase 2, step 2: student picks their favourite variant and receives a single-use gift code. */
export async function POST(req: NextRequest) {
  if (!rateLimit(req, "claim", 20)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  }
  let body: { passToken?: string; variant?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const variant = String(body.variant || "");
  if (!VARIANTS.has(variant)) {
    return NextResponse.json({ error: "Pick one of the Wild Stone variants." }, { status: 400 });
  }

  const state = await loadParticipantState(String(body.passToken || ""));
  if (!state) return NextResponse.json({ error: "Pass not found." }, { status: 404 });

  // Idempotent: a second tap returns the existing claim.
  if (state.claim) return NextResponse.json({ claim: state.claim, existing: true });
  if (state.phase !== "pick") {
    const msg =
      state.phase === "phase1" ? "Phase 2 unlocks after you're checked in at the event."
      : state.phase === "closed" ? "Phase 2 has closed for your campus."
      : "Submit your story first.";
    return NextResponse.json({ error: msg }, { status: 403 });
  }

  const db = getAdminClient();
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await db
      .from("gift_claims")
      .insert({ participant_id: state.participant.id, claim_code: generateClaimCode(), variant })
      .select("id, claim_code, variant, created_at, redeemed_at, voided_at")
      .single();
    if (!error) {
      await db.from("submissions").update({ product_preference: variant }).eq("participant_id", state.participant.id);
      const participantId = state.participant.id;
      after(() => sendGiftEmail(participantId));
      return NextResponse.json({ claim: data });
    }
    if (error.code !== "23505") break;
    // Unique violation: either a parallel request already created this participant's claim, or a code collision.
    const { data: existing } = await db
      .from("gift_claims")
      .select("id, claim_code, variant, created_at, redeemed_at, voided_at")
      .eq("participant_id", state.participant.id)
      .maybeSingle();
    if (existing) return NextResponse.json({ claim: existing, existing: true });
  }
  return NextResponse.json({ error: "Couldn't create your gift code. Please try again." }, { status: 500 });
}
