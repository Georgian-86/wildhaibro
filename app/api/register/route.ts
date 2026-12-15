import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "crypto";
import { getAdminClient } from "@/lib/supabase-admin";
import { rateLimit } from "@/lib/rate-limit";
import { registrationSchema, OTHER_COLLEGE } from "@/components/forms/shared/schema";
import { sendPassEmail } from "@/lib/email";
import { getCollege } from "@/lib/colleges";

const PHONE_TAKEN =
  "This mobile number is already registered. Use the email you signed up with to get your pass back, or use a different number.";

function generateToken() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let token = "wld_";
  for (let i = 0; i < 16; i++) {
    token += chars.charAt(randomInt(chars.length));
  }
  return token;
}

function generatePassCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "WILD-";
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(randomInt(chars.length));
  }
  return code;
}

export async function POST(req: NextRequest) {
  if (!rateLimit(req, "register", 8)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }
  try {
    const supabase = getAdminClient();
    const body = await req.json();

    // Validate request body
    const parsed = registrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    // "Other": the student's college isn't on the tour list. They walk in at any stop;
    // check-in assigns them to that stop so Phase 2 timing works.
    const isOther = data.collegeId === OTHER_COLLEGE;
    let collegeIdVal: string | null = null;
    const collegeOtherVal = isOther ? (data.collegeOther || "").replace(/\s+/g, " ").trim() : null;
    if (!isOther) {
      const college = await getCollege(data.collegeId);
      if (!college || !college.isActive) {
        return NextResponse.json({ error: "Please pick your college from the list." }, { status: 400 });
      }
      collegeIdVal = college.id;
    }

    // Check for existing participant with same email and college
    const existingQuery = supabase.from("participants").select("pass_token, pass_code").eq("email", data.email);
    const { data: existing } = await (collegeIdVal ? existingQuery.eq("college_id", collegeIdVal) : existingQuery.is("college_id", null))
      .limit(1)
      .maybeSingle();

    if (existing) {
      // Return existing pass so user can access it
      return NextResponse.json({
        success: true,
        alreadyRegistered: true,
        participant: {
          passToken: existing.pass_token,
          passCode: existing.pass_code,
        },
      });
    }

    // One registration per mobile number, across all colleges.
    const { data: phoneOwner } = await supabase
      .from("participants")
      .select("email, pass_token, pass_code")
      .eq("phone", data.phone)
      .limit(1)
      .maybeSingle();

    if (phoneOwner) {
      if (phoneOwner.email?.toLowerCase() === data.email) {
        // Same person coming back: hand them their existing pass.
        return NextResponse.json({
          success: true,
          alreadyRegistered: true,
          participant: { passToken: phoneOwner.pass_token, passCode: phoneOwner.pass_code },
        });
      }
      return NextResponse.json({ error: PHONE_TAKEN }, { status: 409 });
    }

    const passToken = generateToken();
    const passCode = generatePassCode();

    const insertPayload = {
      pass_token: passToken,
      pass_code: passCode,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone,
      college_id: collegeIdVal,
      college_other: collegeOtherVal,
      year_of_study: data.yearOfStudy,
      instagram_handle: data.instagramHandle,
      goat_rapper: data.goatRapper || null,
      generated_rap_name: body.generatedRapName || body.rapName || "MC HYDRA",
      fragrance_preference: body.fragrancePick || body.fragrancePreference || "Hydra Energy",
      coupon_code: "WILD15",
      consent_terms: data.consentTerms,
      consent_marketing: data.consentMarketing ?? false,
    };

    const { data: inserted, error: insertError } = await supabase
      .from("participants")
      .insert(insertPayload)
      .select()
      .single();

    if (insertError) {
      // Unique index on phone: two sign-ups with the same number raced each other.
      if (insertError.code === "23505" && /phone/i.test(insertError.message + (insertError.details ?? ""))) {
        return NextResponse.json({ error: PHONE_TAKEN }, { status: 409 });
      }
      console.error("Supabase insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to register. Please try again." },
        { status: 500 }
      );
    }

    // Dispatch pass confirmation email via Resend (non-blocking)
    let emailSent = false;
    let emailId: string | null = null;
    try {
      const emailRes = await sendPassEmail({
        toEmail: inserted.email,
        fullName: inserted.full_name,
        passCode: inserted.pass_code,
        passToken: inserted.pass_token,
        collegeId: inserted.college_id,
        collegeOther: inserted.college_other,
        rapName: inserted.generated_rap_name || "MC HYDRA",
      });
      emailSent = emailRes.success;
      if (emailRes.id) emailId = emailRes.id;
    } catch (e) {
      console.error("Resend pass email failed:", e);
    }

    return NextResponse.json({
      success: true,
      emailSent,
      participant: {
        passToken: inserted.pass_token,
        passCode: inserted.pass_code,
      },
    });
  } catch (err: any) {
    console.error("Server API error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
