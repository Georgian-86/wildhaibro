import Link from "next/link";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-ink text-bone py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="text-xs font-[family-name:var(--font-label)] text-wild-orange hover:underline font-bold">
          ← BACK TO WILD HAI BRO
        </Link>
        <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl mt-6 mb-1">{title}</h1>
        <p className="text-xs text-bone/50 mb-8 font-[family-name:var(--font-label)]">Last updated: {updated}</p>
        <div className="space-y-6 text-sm leading-relaxed text-bone/80 font-[family-name:var(--font-body)] [&_h2]:font-[family-name:var(--font-label)] [&_h2]:text-bone [&_h2]:text-base [&_h2]:mb-2 [&_h2]:uppercase [&_h2]:tracking-wider [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-wild-orange [&_a]:underline">
          {children}
        </div>
      </div>
    </main>
  );
}
