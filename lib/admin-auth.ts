import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, verifySession } from "@/lib/admin-session";
import { getAdminClient } from "@/lib/supabase-admin";

export type AdminAction =
  | "check_in"
  | "undo_check_in"
  | "redeem_gift"
  | "void_gift"
  | "college_create"
  | "college_update"
  | "submission_status"
  | "participant_update"
  | "resend_pass";

export function adminSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "";
}

/** Current admin from the signed cookie, or null. Use in server components and route handlers. */
export async function getAdminSession(): Promise<{ name: string } | null> {
  const jar = await cookies();
  return verifySession(jar.get(ADMIN_COOKIE)?.value, adminSecret());
}

/** For /api/admin/* handlers: returns the admin, or a 401 response to return as-is. */
export async function requireAdmin(): Promise<{ name: string } | NextResponse> {
  const s = await getAdminSession();
  return s ?? NextResponse.json({ error: "Not signed in" }, { status: 401 });
}

export async function logEvent(action: AdminAction, actor: string, participantId: string | null = null, detail: Record<string, unknown> = {}) {
  const { error } = await getAdminClient().from("admin_events").insert({ action, actor, participant_id: participantId, detail });
  if (error) console.error("admin_events insert failed:", error);
}
