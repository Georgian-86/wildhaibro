import type { AdminParticipant } from "@/lib/admin-data";
import { eventConfig } from "@/config/event";

export const VARIANT_NAME: Record<string, string> = Object.fromEntries(eventConfig.products.map((p) => [p.id, p.name]));

export function statusOf(p: AdminParticipant): { label: string; cls: string } {
  if (p.claim?.voidedAt) return { label: "Gift voided", cls: "bg-logo-red/20 text-logo-red" };
  if (p.claim?.redeemedAt) return { label: "Sample given", cls: "bg-green-500/20 text-green-400" };
  if (p.claim) return { label: "Gift code issued", cls: "bg-emerald-400/15 text-emerald-300" };
  if (p.submission?.status === "rejected") return { label: "Story rejected", cls: "bg-logo-red/20 text-logo-red" };
  if (p.submission) return { label: "Story submitted", cls: "bg-sky-400/15 text-sky-300" };
  if (p.checkedInAt) return { label: "Checked in", cls: "bg-wild-orange/20 text-wild-orange" };
  return { label: "Registered", cls: "bg-bone/10 text-bone/70" };
}

export function fmt(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

