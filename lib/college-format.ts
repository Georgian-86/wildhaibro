/** Client-safe college type + formatters (no server imports). */
export type College = {
  id: string;
  name: string;
  city: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  graceMinutes: number;
  isActive: boolean;
  sortOrder: number;
};

const TZ = "Asia/Kolkata";

export function formatCollegeDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
}

export function formatDateTime(iso: string): string {
  return `${formatCollegeDay(iso)}, ${formatTime(iso)}`;
}

/** e.g. "Fri, 15 Jan • 10:00 AM – 6:00 PM" */
export function formatCollegeDate(c: Pick<College, "startsAt" | "endsAt">): string {
  return `${formatCollegeDay(c.startsAt)} • ${formatTime(c.startsAt)} – ${formatTime(c.endsAt)}`;
}

export function getEventStatus(c: Pick<College, "startsAt" | "endsAt">, now = new Date()): "upcoming" | "live" | "done" {
  if (now < new Date(c.startsAt)) return "upcoming";
  if (now <= new Date(c.endsAt)) return "live";
  return "done";
}
