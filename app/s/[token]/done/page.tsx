import { redirect } from "next/navigation";

// The old "done" screen is now a state of the Phase 2 page.
export default async function DonePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  redirect(`/s/${encodeURIComponent(token)}`);
}
