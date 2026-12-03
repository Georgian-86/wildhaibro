/**
 * Public base URL for links and QR codes (server only).
 * Preview deploys link to themselves so test passes don't open the live site.
 */
export function appBaseUrl(): string {
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) {
    return `https://${process.env.VERCEL_BRANCH_URL}`;
  }
  return (process.env.NEXT_PUBLIC_APP_URL || "https://wildhaibro.vigorspace.co").replace(/\/$/, "");
}
