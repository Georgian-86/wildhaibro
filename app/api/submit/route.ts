import { NextRequest, NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { eventConfig } from "@/config/event";

export const runtime = "nodejs";

const BUCKET = "story-proofs";
const MAX_FILES = 5;
const MAX_FILE_BYTES = 2.5 * 1024 * 1024; // client compresses first; keeps request under Vercel's 4.5MB limit
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const PRODUCTS = new Set<string>([...eventConfig.products.map((p) => p.id), "cant-decide"]);

async function ensureBucket(supabase: ReturnType<typeof getAdminClient>) {
  const { data } = await supabase.storage.getBucket(BUCKET);
  if (data) return;
  await supabase.storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: 5 * 1024 * 1024,
    allowedMimeTypes: Array.from(ALLOWED),
  });
}

export async function POST(req: NextRequest) {
  if (!rateLimit(req, "submit", 10)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  try {
    const form = await req.formData();
    const passToken = String(form.get("passToken") || "");
    const productPreference = String(form.get("productPreference") || "");
    const tagConfirmed = form.get("tagConfirmed") === "true";
    const files = form.getAll("screenshots").filter((f): f is File => typeof f !== "string");

    if (!tagConfirmed) {
      return NextResponse.json({ error: "Please confirm your story tagged @wildhaibro." }, { status: 400 });
    }
    if (!productPreference || !PRODUCTS.has(productPreference)) {
      return NextResponse.json({ error: "Please pick a fragrance." }, { status: 400 });
    }
    if (files.length < 1 || files.length > MAX_FILES) {
      return NextResponse.json({ error: `Upload between 1 and ${MAX_FILES} screenshots.` }, { status: 400 });
    }
    for (const f of files) {
      if (!ALLOWED.has(f.type) || f.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: "Screenshots must be JPG, PNG or WebP images under 2.5 MB." }, { status: 400 });
      }
    }

    const supabase = getAdminClient();
    const { data: participant } = await supabase
      .from("participants")
      .select("id")
      .eq("pass_token", passToken)
      .maybeSingle();
    if (!participant) {
      return NextResponse.json({ error: "We couldn't find your pass. Please use the link from your email." }, { status: 404 });
    }

    const { data: existing } = await supabase
      .from("submissions")
      .select("id")
      .eq("participant_id", participant.id)
      .limit(1);
    if (existing && existing.length > 0) {
      return NextResponse.json({ error: "You've already submitted your story. Our team is reviewing it." }, { status: 409 });
    }

    await ensureBucket(supabase);
    const paths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
      const path = `${participant.id}/${Date.now()}_${i}.${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, Buffer.from(await f.arrayBuffer()), { contentType: f.type, upsert: false });
      if (error) {
        console.error("Upload error:", error);
        return NextResponse.json({ error: "Couldn't upload your screenshots. Please try again." }, { status: 500 });
      }
      paths.push(path);
    }

    const { data: inserted, error: insertError } = await supabase
      .from("submissions")
      .insert({
        participant_id: participant.id,
        product_preference: productPreference,
        tag_confirmed: true,
        story_screenshot_urls: paths,
        status: "pending",
      })
      .select("id, status")
      .single();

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
