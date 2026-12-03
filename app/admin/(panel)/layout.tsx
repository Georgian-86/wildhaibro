import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return (
    <>
      <AdminNav staffName={session.name} />
      <main className="max-w-7xl mx-auto px-4 py-6 pb-24 md:pb-10">{children}</main>
    </>
  );
}
