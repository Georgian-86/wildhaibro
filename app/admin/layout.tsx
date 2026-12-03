import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin | Wild Hai Bro", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-ink text-bone">{children}</div>;
}
