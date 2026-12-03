import type { SupabaseClient } from "@supabase/supabase-js";

export const STORY_BUCKET = "story-proofs";
export const MAX_STORY_FILES = 5;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ensureStoryBucket(supabase: SupabaseClient<any, any, any>) {
  const { data } = await supabase.storage.getBucket(STORY_BUCKET);
  if (data) return;
  await supabase.storage.createBucket(STORY_BUCKET, { public: false, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: ALLOWED });
}

/** Paths the upload-urls route hands out: "<participant uuid>/<timestamp>_<index>.jpg". */
export function isOwnStoryPath(path: string, participantId: string) {
  return new RegExp(`^${participantId}/\\d{10,15}_[0-4]\\.jpg$`).test(path);
}
