import type { Metadata } from "next";
import Link from "next/link";
import { FindPassForm } from "./FindPassForm";

export const metadata: Metadata = { title: "Find my pass · Wild Hai Bro", robots: { index: false } };

export default function FindPassPage() {
  return (
    <main className="min-h-screen bg-ink text-bone px-4 py-10">
      <div className="max-w-md mx-auto">
        <Link href="/" className="text-xs font-[family-name:var(--font-label)] text-wild-orange hover:underline font-bold">
          ← BACK TO MICROSITE
        </Link>
        <span className="block mt-8 font-[family-name:var(--font-label)] text-xs text-wild-orange uppercase tracking-[0.3em] font-bold">
          Already registered?
        </span>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-bone mt-1">FIND MY PASS</h1>
        <p className="font-[family-name:var(--font-body)] text-sm text-bone/70 mt-2">
          Enter the mobile number and email you signed up with. Your pass opens right here, with Phase 2 and your free gift.
        </p>
        <FindPassForm />
      </div>
    </main>
  );
}
