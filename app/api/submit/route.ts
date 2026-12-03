import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { loadParticipantState } from "@/lib/participant-state";
import { STORY_BUCKET, MAX_STORY_FILES, isOwnStoryPath } from "@/lib/story-upload";

export const runtime = "nodejs";

/**
 * Phase 2 upload, step 2: the browser has already uploaded the screenshots to Storage via
 * signed URLs (see /api/submit/upload-urls). Here we check the paths belong to this student
 * and actually exist, then save the submission.
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(req, "submit", 10)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const passToken = String(body.passToken || "");
    const tagConfirmed = body.tagConfirmed === true;
    const paths: string[] = Array.isArray(body.paths) ? body.paths.map(String) : [];

    if (!tagConfirmed) {
      return NextResponse.json({ error: "Please confirm your story tagged @wildhaibro." }, { status: 400 });
    }
    if (paths.length < 1 || paths.length > MAX_STORY_FILES || new Set(paths).size !== paths.length) {
      return NextResponse.json({ error: `Upload between 1 and ${MAX_STORY_FILES} screenshots.` }, { status: 400 });
    }

    const state = await loadParticipantState(passToken);
    if (!state) {
      return NextResponse.json({ error: "We couldn't find your pass. Please use the link from your email." }, { status: 404 });
    }
    if (state.phase === "phase1") {
      return NextResponse.json({ error: "Phase 2 unlocks after you're checked in at the event." }, { status: 403 });
    }
    if (state.phase === "closed") {
      return NextResponse.json({ error: "Phase 2 has closed for your campus." }, { status: 403 });
    }
    if (state.phase !== "story") {
      return NextResponse.json({ error: "You've already submitted your story." }, { status: 409 });
    }
    const participant = state.participant;
    if (!paths.every((p) => isOwnStoryPath(p, participant.id))) {
      return NextResponse.json({ error: "Upload didn't match your pass. Please try again." }, { status: 400 });
    }

    const supabase = getAdminClient();
    // Every claimed file must really be in storage.
    const { data: listed, error: listError } = await supabase.storage.from(STORY_BUCKET).list(participant.id, { limit: 100 });
    if (listError) {
      console.error("Storage list error:", listError);
      return NextResponse.json({ error: "Couldn't verify your upload. Please try again." }, { status: 500 });
    }
    const present = new Set((listed ?? []).map((f) => `${participant.id}/${f.name}`));
    if (!paths.every((p) => present.has(p))) {
      return NextResponse.json({ error: "Some screenshots didn't finish uploading. Please try again." }, { status: 400 });
    }

    // A rejected story can be redone: clear the old row (unique per participant).
    if (state.submission?.status === "rejected") {
      await supabase.from("submissions").delete().eq("id", state.submission.id);
    }

    const { data: inserted, error: insertError } = await supabase
      .from("submissions")
      .insert({
        participant_id: participant.id,
        product_preference: null, // set when the student picks a variant
        tag_confirmed: true,
        story_screenshot_urls: paths,
        status: "pending",
      })
      .select("id, status")
      .single();

    if (insertError?.code === "23505") {
      return NextResponse.json({ error: "You've already submitted your story." }, { status: 409 });
    }
    if (insertError) {
      console.error("Submission insert error:", insertError);
      return NextResponse.json({ error: "Failed to save submission" }, { status: 500 });
    }
    return NextResponse.json({ success: true, submission: inserted });
  } catch (err) {
    console.error("Submit error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
