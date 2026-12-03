import { unstable_cache } from "next/cache";
import { getAdminClient } from "@/lib/supabase-admin";
import type { College } from "@/lib/college-format";

export type { College } from "@/lib/college-format";
export * from "@/lib/college-format";

export const COLLEGES_TAG = "colleges";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapCollege(r: any): College {
  return {
    id: r.id,
    name: r.name,
    city: r.city,
    venue: r.venue,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    graceMinutes: r.phase2_grace_minutes ?? 60,
    isActive: r.is_active,
    sortOrder: r.sort_order ?? 0,
  };
}

async function fetchAll(): Promise<College[]> {
  const { data, error } = await getAdminClient()
    .from("colleges")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("starts_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapCollege);
}

const cachedAll = unstable_cache(fetchAll, ["colleges-all"], { tags: [COLLEGES_TAG], revalidate: 300 });

export async function getColleges(opts: { includeInactive?: boolean; fresh?: boolean } = {}): Promise<College[]> {
  const all = opts.fresh ? await fetchAll() : await cachedAll();
  return opts.includeInactive ? all : all.filter((c) => c.isActive);
}

export async function getCollege(id: string | null | undefined): Promise<College | null> {
  if (!id) return null;
  return (await getColleges({ includeInactive: true })).find((c) => c.id === id) ?? null;
}

