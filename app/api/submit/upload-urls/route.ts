import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { loadParticipantState } from "@/lib/participant-state";
import { STORY_BUCKET, MAX_STORY_FILES, ensureStoryBucket } from "@/lib/story-upload";

/**
 * Phase 2 upload, step 1: hand out one-time signed upload URLs so the browser uploads
 * screenshots straight to Supabase Storage (no Vercel request-size limit in the way).
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(req, "upload-urls", 20)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const count = Number(body.count);
  if (!Number.isInteger(count) || count < 1 || count > MAX_STORY_FILES) {
    return NextResponse.json({ error: `Upload between 1 and ${MAX_STORY_FILES} screenshots.` }, { status: 400 });
  }
  const state = await loadParticipantState(String(body.passToken || ""));
  if (!state) return NextResponse.json({ error: "We couldn't find your pass. Please use the link from your email." }, { status: 404 });
  if (state.phase === "phase1") return NextResponse.json({ error: "Phase 2 unlocks after you're checked in at the event." }, { status: 403 });
  if (state.phase === "closed") return NextResponse.json({ error: "Phase 2 has closed for your campus." }, { status: 403 });
  if (state.phase !== "story") return NextResponse.json({ error: "You've already submitted your story." }, { status: 409 });

  const supabase = getAdminClient();
  await ensureStoryBucket(supabase);
  const stamp = Date.now();
  const uploads: { path: string; token: string }[] = [];
  for (let i = 0; i < count; i++) {
    const path = `${state.participant.id}/${stamp}_${i}.jpg`;
    const { data, error } = await supabase.storage.from(STORY_BUCKET).createSignedUploadUrl(path);
    if (error || !data) {
      console.error("createSignedUploadUrl error:", error);
      return NextResponse.json({ error: "Couldn't start the upload. Please try again." }, { status: 500 });
    }
    uploads.push({ path, token: data.token });
  }
  return NextResponse.json({ bucket: STORY_BUCKET, uploads });
}
