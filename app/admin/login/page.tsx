"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const sp = useSearchParams();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setName(localStorage.getItem("whb_staff_name") || "");
    } catch {}
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Login failed");
      setBusy(false);
      return;
    }
    try {
      localStorage.setItem("whb_staff_name", name.trim());
    } catch {}
    const next = sp.get("next");
    window.location.href = next && next.startsWith("/admin") ? next : "/admin";
  };

  return (
    <form onSubmit={submit} className="w-full max-w-sm bg-ink-2 border border-bone/20 p-6 clip-chamfer space-y-4">
      <div>
        <span className="font-[family-name:var(--font-label)] text-[10px] text-wild-orange uppercase tracking-[0.3em] font-bold">Staff only</span>
        <h1 className="font-[family-name:var(--font-display)] text-2xl text-bone">WILD HAI BRO ADMIN</h1>
      </div>
      <label className="block">
        <span className="admin-label">Your name</span>
        <input className="admin-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Riya (Gate 1)" autoComplete="nickname" required maxLength={40} />
        <span className="block text-[11px] text-bone/50 mt-1">Every scan is logged under this name.</span>
      </label>
      <label className="block">
        <span className="admin-label">Staff password</span>
        <input className="admin-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </label>
      {error && <p className="text-logo-red text-sm font-bold" role="alert">{error}</p>}
      <button disabled={busy} className="admin-btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export default function AdminLogin() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
