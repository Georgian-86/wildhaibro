"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { savePassToken } from "@/lib/saved-pass";

export function FindPassForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/find-pass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.passToken) throw new Error(data.error || "Couldn't find your pass.");
      savePassToken(data.passToken);
      router.push(`/pass/${data.passToken}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't find your pass.");
      setBusy(false);
    }
  };

  const input =
    "w-full bg-ink-2 border border-bone/25 px-3 py-3 text-base text-bone font-[family-name:var(--font-body)] focus:outline-none focus:border-wild-orange rounded-xs";
  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block">
        <span className="block font-[family-name:var(--font-label)] text-xs uppercase tracking-wider font-bold mb-1">Mobile number</span>
        <input className={input} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98XXXXXXXX" />
      </label>
      <label className="block">
        <span className="block font-[family-name:var(--font-label)] text-xs uppercase tracking-wider font-bold mb-1">Email</span>
        <input className={input} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
      </label>
      {error && (
        <p role="alert" className="text-sm text-logo-red font-[family-name:var(--font-body)]">
          {error} {/^No pass/.test(error) && <a href="/#register" className="underline text-wild-orange">Register</a>}
        </p>
      )}
      <button
        disabled={busy}
        className="w-full bg-wild-orange text-ink font-[family-name:var(--font-label)] font-bold text-sm uppercase tracking-wider py-3.5 clip-chamfer disabled:opacity-60"
      >
        {busy ? "Finding…" : "Open my pass ↗"}
      </button>
    </form>
  );
}
