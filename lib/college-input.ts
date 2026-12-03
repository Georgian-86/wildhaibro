import { z } from "zod";

/** Admin college form → DB row. Times are entered in IST. */
export const collegeInputSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    city: z.string().trim().min(1).max(60).default("Kolkata"),
    venue: z.string().trim().max(120).default(""),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Start time"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "End time"),
    graceMinutes: z.coerce.number().int().min(0).max(7 * 24 * 60).default(60),
    isActive: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
  })
  .refine((v) => v.endTime > v.startTime, { message: "End time must be after start time", path: ["endTime"] });

export type CollegeInput = z.infer<typeof collegeInputSchema>;

export function collegeInputToRow(v: CollegeInput) {
  return {
    name: v.name,
    city: v.city,
    venue: v.venue,
    starts_at: new Date(`${v.date}T${v.startTime}:00+05:30`).toISOString(),
    ends_at: new Date(`${v.date}T${v.endTime}:00+05:30`).toISOString(),
    phase2_grace_minutes: v.graceMinutes,
    is_active: v.isActive,
    sort_order: v.sortOrder,
    updated_at: new Date().toISOString(),
  };
}

export function slugify(name: string) {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "college";
}
