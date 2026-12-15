import { getAdminClient } from "@/lib/supabase-admin";
import { parseScan } from "@/lib/scan-payload";
import { getCollege, getColleges } from "@/lib/colleges";
import { getEventStatus } from "@/lib/college-format";
import { logEvent } from "@/lib/admin-auth";

export type ScanResult = {
  result: "ok" | "already" | "not_found" | "void" | "wrong_mode" | "unknown";
  message: string;
  participant?: { id: string; name: string; college: string; collegeId: string | null; passCode: string };
  at?: string | null;
  by?: string | null;
  variant?: string;
  claimCode?: string;
  collegeMismatch?: boolean;
};

const P_COLS = "id, full_name, pass_code, pass_token, college_id, college_other, checked_in_at, checked_in_by";

/* eslint-disable @typescript-eslint/no-explicit-any */
async function describe(p: any): Promise<ScanResult["participant"]> {
  const c = await getCollege(p.college_id).catch(() => null);
  return { id: p.id, name: p.full_name, college: c?.name || p.college_other || "Unassigned", collegeId: p.college_id, passCode: p.pass_code };
}

async function findParticipantFromScan(raw: string) {
  const parsed = parseScan(raw);
  const db = getAdminClient();
  if (parsed.kind === "pass-token") {
    return { parsed, p: (await db.from("participants").select(P_COLS).eq("pass_token", parsed.token).maybeSingle()).data };
  }
  if (parsed.kind === "pass-code") {
    // Pass codes are short; if ever duplicated, refuse rather than guess.
    const { data } = await db.from("participants").select(P_COLS).eq("pass_code", parsed.code).limit(2);
    return { parsed, p: data && data.length === 1 ? data[0] : null, ambiguous: (data?.length ?? 0) > 1 };
  }
  return { parsed, p: null };
}

/** Attendance scan. Conditional update makes concurrent scans safe. */
export async function checkIn(raw: string, actor: string, lockCollegeId?: string | null): Promise<ScanResult> {
  const { parsed, p, ambiguous } = await findParticipantFromScan(raw);
  if (parsed.kind === "gift") return { result: "wrong_mode", message: "That's a gift code. Switch to Gift mode to redeem it." };
  if (parsed.kind === "unknown") return { result: "unknown", message: "Not a Wild Hai Bro pass." };
  if (ambiguous) return { result: "not_found", message: "Pass code matches more than one student. Scan the QR instead." };
  if (!p) return { result: "not_found", message: "No pass found for this code." };

  const db = getAdminClient();
  // "Other" students (no tour college) are attached to the stop they walk in at, so their
  // Phase 2 window follows that event. Staff's locked college wins; else the one live now.
  let assignCollegeId: string | null = null;
  if (!p.college_id && !p.checked_in_at) {
    if (lockCollegeId) assignCollegeId = lockCollegeId;
    else {
      const live = (await getColleges({ fresh: true })).filter((c) => c.isActive && getEventStatus(c) === "live");
      if (live.length === 1) assignCollegeId = live[0].id;
    }
    if (!assignCollegeId) {
      return {
        result: "not_found",
        message: "This student picked “Other” college. Lock the scanner to today's college, then scan again.",
        participant: await describe(p),
      };
    }
  }
  const participant = await describe(assignCollegeId ? { ...p, college_id: assignCollegeId } : p);
  const collegeMismatch = !assignCollegeId && !!lockCollegeId && p.college_id !== lockCollegeId;
  const { data: updated } = await db
    .from("participants")
    .update({ checked_in_at: new Date().toISOString(), checked_in_by: actor, ...(assignCollegeId ? { college_id: assignCollegeId } : {}) })
    .eq("id", p.id)
    .is("checked_in_at", null)
    .select("checked_in_at")
    .maybeSingle();

  if (!updated) {
    const { data: cur } = await db.from("participants").select("checked_in_at, checked_in_by").eq("id", p.id).single();
    return { result: "already", message: "Already checked in.", participant, at: cur?.checked_in_at, by: cur?.checked_in_by, collegeMismatch };
  }
  await logEvent("check_in", actor, p.id, { collegeMismatch, ...(assignCollegeId ? { walkIn: p.college_other } : {}) });
  return { result: "ok", message: "Checked in. Phase 2 unlocked.", participant, at: updated.checked_in_at, by: actor, collegeMismatch };
}

export async function undoCheckIn(participantId: string, actor: string) {
  const db = getAdminClient();
  const { data: claim } = await db.from("gift_claims").select("id").eq("participant_id", participantId).maybeSingle();
  if (claim) return { ok: false, error: "This student already has a gift code; check-in can't be undone." };
  const { data } = await db
    .from("participants")
    .update({ checked_in_at: null, checked_in_by: null })
    .eq("id", participantId)
    .not("checked_in_at", "is", null)
    .select("id")
    .maybeSingle();
  if (!data) return { ok: false, error: "Student isn't checked in." };
  await logEvent("undo_check_in", actor, participantId);
  return { ok: true };
}

/** Gift counter scan. Only one concurrent request can flip redeemed_at from null. */
export async function redeemGift(raw: string, actor: string, lockCollegeId?: string | null): Promise<ScanResult> {
  // One QR per student: the counter scans the same pass QR used at the gate.
  // A typed gift code still works as a fallback.
  const { parsed, p: holder, ambiguous } = await findParticipantFromScan(raw);
  if (parsed.kind === "unknown") return { result: "unknown", message: "Not a Wild Hai Bro pass." };
  if (ambiguous) return { result: "not_found", message: "Pass code matches more than one student. Scan the QR instead." };

  const db = getAdminClient();
  const CLAIM_COLS = "id, participant_id, claim_code, variant, redeemed_at, redeemed_by, voided_at";
  let claim;
  if (parsed.kind === "gift") {
    claim = (await db.from("gift_claims").select(CLAIM_COLS).eq("claim_code", parsed.code).maybeSingle()).data;
    if (!claim) return { result: "not_found", message: "No gift code found." };
  } else {
    if (!holder) return { result: "not_found", message: "No pass found for this code." };
    claim = (await db.from("gift_claims").select(CLAIM_COLS).eq("participant_id", holder.id).maybeSingle()).data;
    if (!claim) {
      const participant = await describe(holder);
      const msg = holder.checked_in_at
        ? "No free sample unlocked yet. They need to finish Phase 2 (story + pick a variant) on their phone."
        : "Not checked in yet. Scan them in Attendance mode first.";
      return { result: "not_found", message: msg, participant };
    }
  }

  const { data: p } = await db.from("participants").select(P_COLS).eq("id", claim.participant_id).single();
  const participant = await describe(p);
  const collegeMismatch = !!lockCollegeId && p?.college_id !== lockCollegeId;
  const base = { participant, variant: claim.variant, claimCode: claim.claim_code, collegeMismatch };

  if (claim.voided_at) return { ...base, result: "void", message: "This gift code was voided. Do not hand out a sample." };

  const { data: updated } = await db
    .from("gift_claims")
    .update({ redeemed_at: new Date().toISOString(), redeemed_by: actor })
    .eq("id", claim.id)
    .is("redeemed_at", null)
    .is("voided_at", null)
    .select("redeemed_at")
    .maybeSingle();

  if (!updated) {
    const { data: cur } = await db.from("gift_claims").select("redeemed_at, redeemed_by, voided_at").eq("id", claim.id).single();
    if (cur?.voided_at) return { ...base, result: "void", message: "This gift code was voided. Do not hand out a sample." };
    return { ...base, result: "already", message: "Already collected. Do not hand out another sample.", at: cur?.redeemed_at, by: cur?.redeemed_by };
  }
  await logEvent("redeem_gift", actor, claim.participant_id, { claimCode: claim.claim_code, variant: claim.variant });
  return { ...base, result: "ok", message: "Valid. Hand over 1 sample.", at: updated.redeemed_at, by: actor };
}

/* ---------- Students list ---------- */

export const STATUS_FILTERS = ["registered", "checked_in", "story", "claimed", "redeemed"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export type ParticipantFilters = {
  college?: string; // college id, or "unassigned"
  status?: StatusFilter;
  variant?: string;
  q?: string;
  from?: string; // registered on/after (ISO date)
  to?: string; // registered on/before (ISO date)
  page?: number;
  pageSize?: number;
};

export type AdminParticipant = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  collegeId: string | null;
  collegeOther: string | null;
  year: string | null;
  instagram: string | null;
  passCode: string;
  passToken: string;
  registeredAt: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
  submission: { id: string; status: string; createdAt: string; screenshots: string[] } | null;
  claim: {
    id: string;
    code: string;
    variant: string;
    createdAt: string;
    redeemedAt: string | null;
    redeemedBy: string | null;
    voidedAt: string | null;
    voidReason: string | null;
  } | null;
};

const one = (x: any) => (Array.isArray(x) ? x[0] ?? null : x ?? null);

function mapRow(r: any): AdminParticipant {
  const s = one(r.submissions);
  const g = one(r.gift_claims);
  return {
    id: r.id,
    fullName: r.full_name,
    email: r.email,
    phone: r.phone,
    collegeId: r.college_id,
    collegeOther: r.college_other,
    year: r.year_of_study,
    instagram: r.instagram_handle,
    passCode: r.pass_code,
    passToken: r.pass_token,
    registeredAt: r.created_at,
    checkedInAt: r.checked_in_at,
    checkedInBy: r.checked_in_by,
    submission: s ? { id: s.id, status: s.status, createdAt: s.created_at, screenshots: s.story_screenshot_urls ?? [] } : null,
    claim: g
      ? {
          id: g.id,
          code: g.claim_code,
          variant: g.variant,
          createdAt: g.created_at,
          redeemedAt: g.redeemed_at,
          redeemedBy: g.redeemed_by,
          voidedAt: g.voided_at,
          voidReason: g.void_reason,
        }
      : null,
  };
}

/** Strip characters that have meaning in PostgREST filter syntax. */
function cleanSearch(q: string) {
  return q.replace(/[,()*%\\:"']/g, " ").trim().slice(0, 60);
}

export async function listParticipants(f: ParticipantFilters): Promise<{ rows: AdminParticipant[]; total: number }> {
  const pageSize = Math.min(Math.max(f.pageSize ?? 50, 1), 1000);
  const page = Math.max(f.page ?? 1, 1);
  const q = f.q ? cleanSearch(f.q) : "";
  const giftSearch = /^GIFT-/i.test(q);

  const subInner = f.status === "story";
  const giftInner = f.status === "claimed" || f.status === "redeemed" || !!f.variant || giftSearch;
  const select =
    "id, full_name, email, phone, college_id, college_other, year_of_study, instagram_handle, pass_code, pass_token, created_at, checked_in_at, checked_in_by," +
    ` submissions${subInner ? "!inner" : ""}(id, status, created_at, story_screenshot_urls),` +
    ` gift_claims${giftInner ? "!inner" : ""}(id, claim_code, variant, created_at, redeemed_at, redeemed_by, voided_at, void_reason)`;

  let query = getAdminClient().from("participants").select(select, { count: "exact" });

  if (f.college === "unassigned") query = query.is("college_id", null);
  else if (f.college) query = query.eq("college_id", f.college);

  if (f.status === "registered") query = query.is("checked_in_at", null);
  if (f.status === "checked_in") query = query.not("checked_in_at", "is", null);
  if (f.status === "claimed") query = query.is("gift_claims.redeemed_at", null).is("gift_claims.voided_at", null);
  if (f.status === "redeemed") query = query.not("gift_claims.redeemed_at", "is", null);
  if (f.variant) query = query.eq("gift_claims.variant", f.variant);

  if (giftSearch) query = query.ilike("gift_claims.claim_code", `${q.toUpperCase()}%`);
  else if (q) {
    const like = `%${q}%`;
    query = query.or(`full_name.ilike.${like},email.ilike.${like},phone.ilike.${like},pass_code.ilike.${like},instagram_handle.ilike.${like}`);
  }
  if (f.from) query = query.gte("created_at", `${f.from}T00:00:00+05:30`);
  if (f.to) query = query.lte("created_at", `${f.to}T23:59:59+05:30`);

  const start = (page - 1) * pageSize;
  const { data, count, error } = await query.order("created_at", { ascending: false }).range(start, start + pageSize - 1);
  if (error) throw error;
  return { rows: (data ?? []).map(mapRow), total: count ?? 0 };
}

export async function getParticipant(id: string): Promise<AdminParticipant | null> {
  const { data } = await getAdminClient()
    .from("participants")
    .select(
      "id, full_name, email, phone, college_id, college_other, year_of_study, instagram_handle, pass_code, pass_token, created_at, checked_in_at, checked_in_by," +
        " submissions(id, status, created_at, story_screenshot_urls)," +
        " gift_claims(id, claim_code, variant, created_at, redeemed_at, redeemed_by, voided_at, void_reason)",
    )
    .eq("id", id)
    .maybeSingle();
  return data ? mapRow(data) : null;
}

export function parseFilters(sp: URLSearchParams): ParticipantFilters {
  const status = sp.get("status") as StatusFilter | null;
  return {
    college: sp.get("college") || undefined,
    status: status && (STATUS_FILTERS as readonly string[]).includes(status) ? status : undefined,
    variant: sp.get("variant") || undefined,
    q: sp.get("q") || undefined,
    from: /^\d{4}-\d{2}-\d{2}$/.test(sp.get("from") || "") ? sp.get("from")! : undefined,
    to: /^\d{4}-\d{2}-\d{2}$/.test(sp.get("to") || "") ? sp.get("to")! : undefined,
    page: Number(sp.get("page")) || 1,
  };
}

/* ---------- Stats ---------- */

export type CollegeStats = { registered: number; checked_in: number; stories: number; claims: number; redeemed: number };

export async function getStats() {
  const db = getAdminClient();
  const [byCollege, byVariant] = await Promise.all([db.from("admin_college_stats").select("*"), db.from("admin_variant_stats").select("*")]);
  const colleges: Record<string, CollegeStats> = {};
  const totals: CollegeStats = { registered: 0, checked_in: 0, stories: 0, claims: 0, redeemed: 0 };
  for (const r of byCollege.data ?? []) {
    const s = { registered: +r.registered, checked_in: +r.checked_in, stories: +r.stories, claims: +r.claims, redeemed: +r.redeemed };
    colleges[r.college_id ?? "unassigned"] = s;
    (Object.keys(totals) as (keyof CollegeStats)[]).forEach((k) => (totals[k] += s[k]));
  }
  const variants = (byVariant.data ?? []).map((v: any) => ({ variant: v.variant as string, claims: +v.claims, redeemed: +v.redeemed }));
  return { colleges, totals, variants };
}
