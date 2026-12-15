"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, AlertTriangle, XCircle, Camera, CameraOff, Undo2, Keyboard } from "lucide-react";
import type { College } from "@/lib/college-format";
import type { ScanResult } from "@/lib/admin-data";
import { eventConfig } from "@/config/event";

// Camera code only runs in the browser.
const Scanner = dynamic(() => import("@yudiel/react-qr-scanner").then((m) => m.Scanner), { ssr: false });

type Mode = "attendance" | "gift";
type Logged = ScanResult & { id: number; mode: Mode; time: string; undone?: boolean };

const VARIANT_NAME = Object.fromEntries(eventConfig.products.map((p) => [p.id, p.name]));
const LOCK_KEY = "whb_scan_college";

function fmtTime(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
}

let audioCtx: AudioContext | null = null;
function feedback(ok: boolean) {
  try {
    navigator.vibrate?.(ok ? 80 : [120, 80, 120]);
    audioCtx ??= new AudioContext();
    const tones = ok ? [880] : [220, 180];
    tones.forEach((f, i) => {
      const o = audioCtx!.createOscillator();
      const g = audioCtx!.createGain();
      o.frequency.value = f;
      o.type = ok ? "sine" : "square";
      g.gain.value = 0.08;
      o.connect(g).connect(audioCtx!.destination);
      const t = audioCtx!.currentTime + i * 0.18;
      o.start(t);
      o.stop(t + 0.14);
    });
  } catch {
    /* audio/vibration unsupported */
  }
}

export function ScannerPanel({ colleges, initialMode }: { colleges: College[]; initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [lock, setLock] = useState<string>("");
  const [cameraOn, setCameraOn] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState<Logged | null>(null);
  const [log, setLog] = useState<Logged[]>([]);
  const [manual, setManual] = useState("");
  const lastScan = useRef<{ value: string; at: number }>({ value: "", at: 0 });
  const seq = useRef(0);

  useEffect(() => {
    try {
      setLock(localStorage.getItem(LOCK_KEY) || "");
    } catch {}
  }, []);
  const changeLock = (v: string) => {
    setLock(v);
    try {
      localStorage.setItem(LOCK_KEY, v);
    } catch {}
  };

  const submit = useCallback(
    async (input: string) => {
      const value = input.trim();
      if (!value || busy) return;
      const now = Date.now();
      // Ignore the same code held in front of the camera.
      if (lastScan.current.value === value && now - lastScan.current.at < 4000) return;
      lastScan.current = { value, at: now };
      setBusy(true);
      try {
        const res = await fetch(mode === "attendance" ? "/api/admin/checkin" : "/api/admin/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: value, lockCollegeId: lock || null }),
        });
        if (res.status === 401) {
          window.location.href = "/admin/login?next=/admin/scan";
          return;
        }
        const data: ScanResult = await res.json();
        const entry: Logged = { ...data, id: ++seq.current, mode, time: new Date().toISOString() };
        setCurrent(entry);
        setLog((l) => [entry, ...l].slice(0, 15));
        feedback(data.result === "ok");
      } catch {
        const entry: Logged = { result: "unknown", message: "Network error. Check connection and scan again.", id: ++seq.current, mode, time: new Date().toISOString() };
        setCurrent(entry);
        feedback(false);
        lastScan.current = { value: "", at: 0 };
      } finally {
        setBusy(false);
      }
    },
    [busy, lock, mode],
  );

  const undo = async (entry: Logged) => {
    if (!entry.participant) return;
    const res = await fetch("/api/admin/checkin", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId: entry.participant.id }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return alert(data.error || "Couldn't undo");
    setLog((l) => l.map((x) => (x.id === entry.id ? { ...x, undone: true } : x)));
    if (current?.id === entry.id) setCurrent({ ...entry, undone: true });
    lastScan.current = { value: "", at: 0 };
  };

  const tone =
    current?.result === "ok" && !current.undone
      ? "border-green-500 bg-green-500/15"
      : current?.result === "already"
        ? mode === "attendance"
          ? "border-amber-400 bg-amber-400/15"
          : "border-logo-red bg-logo-red/15"
        : "border-logo-red bg-logo-red/15";

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
      <div className="space-y-4">
        {/* Mode + college lock */}
        <div className="flex flex-wrap gap-3 items-end">
          <div className="grid grid-cols-2 border border-bone/25 p-1" role="tablist" aria-label="Scan mode">
            {(["attendance", "gift"] as Mode[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setCurrent(null);
                  lastScan.current = { value: "", at: 0 };
                }}
                className={`px-4 py-2 text-xs font-[family-name:var(--font-label)] font-bold uppercase tracking-wide ${
                  mode === m ? (m === "attendance" ? "bg-wild-orange text-ink" : "bg-green-500 text-ink") : "text-bone/70"
                }`}
              >
                {m === "attendance" ? "Attendance" : "Gift counter"}
              </button>
            ))}
          </div>
          <label className="flex-1 min-w-[200px]">
            <span className="admin-label">Scanning at</span>
            <select className="admin-input" value={lock} onChange={(e) => changeLock(e.target.value)}>
              <option value="">Any college (no warning)</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className="admin-btn" onClick={() => setCameraOn((v) => !v)}>
            {cameraOn ? <CameraOff className="w-[16px] h-[16px]" /> : <Camera className="w-[16px] h-[16px]" />} {cameraOn ? "Stop camera" : "Start camera"}
          </button>
        </div>

        {/* Camera */}
        <div className="relative admin-card overflow-hidden aspect-square sm:aspect-video max-h-[60vh] bg-black">
          {cameraOn && !cameraError ? (
            <Scanner
              onScan={(codes) => codes[0]?.rawValue && submit(codes[0].rawValue)}
              onError={(e) => setCameraError(e instanceof Error ? e.message : "Camera unavailable")}
              paused={busy}
              formats={["qr_code"]}
              constraints={{ facingMode: "environment" }}
              components={{ finder: true, torch: true }}
              sound={false}
              scanDelay={300}
              styles={{ container: { width: "100%", height: "100%" }, video: { objectFit: "cover" } }}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-bone/60 text-sm gap-2">
              <CameraOff className="w-[32px] h-[32px]" />
              {cameraError ? (
                <>
                  <p>Camera unavailable: {cameraError}</p>
                  <p>Allow camera access in the browser, or type the code below.</p>
                  <button className="admin-btn mt-2" onClick={() => setCameraError(null)}>
                    Try again
                  </button>
                </>
              ) : (
                <p>Camera is off.</p>
              )}
            </div>
          )}
          <div className={`absolute top-2 left-2 px-2 py-1 text-[11px] font-bold uppercase ${mode === "attendance" ? "bg-wild-orange text-ink" : "bg-green-500 text-ink"}`}>
            {mode === "attendance" ? "Attendance mode" : "Gift mode"}
          </div>
          {busy && <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-bone font-bold">Checking…</div>}
        </div>

        {/* Manual entry */}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            lastScan.current = { value: "", at: 0 };
            submit(manual);
            setManual("");
          }}
        >
          <label className="flex-1">
            <span className="sr-only">Type a code</span>
            <div className="relative">
              <Keyboard className="w-[16px] h-[16px] absolute left-[12px] top-1/2 -translate-y-1/2 text-bone/40" />
              <input
                className="admin-input !pl-[38px] uppercase"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder={mode === "attendance" ? "Pass code, e.g. WILD-7K2M" : "Pass code (WILD-7K2M) or gift code"}
                autoCapitalize="characters"
                autoComplete="off"
              />
            </div>
          </label>
          <button className="admin-btn-primary" disabled={!manual.trim() || busy}>
            {mode === "attendance" ? "Check in" : "Redeem"}
          </button>
        </form>
      </div>

      {/* Result + recent */}
      <aside className="space-y-4">
        <div aria-live="assertive" className="min-h-[150px]">
          {current ? (
            <div className={`border-2 p-4 ${tone}`}>
              <div className="flex items-start gap-3">
                {current.result === "ok" && !current.undone ? (
                  <CheckCircle2 className="w-[32px] h-[32px] text-green-400 shrink-0" />
                ) : current.result === "already" && mode === "attendance" ? (
                  <AlertTriangle className="w-[32px] h-[32px] text-amber-400 shrink-0" />
                ) : (
                  <XCircle className="w-[32px] h-[32px] text-logo-red shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-[family-name:var(--font-display)] text-lg text-bone leading-tight">
                    {current.undone ? "Check-in undone" : current.message}
                  </p>
                  {current.participant && (
                    <p className="text-sm text-bone mt-1">
                      <strong>{current.participant.name}</strong> · {current.participant.college}
                    </p>
                  )}
                  {current.variant && current.mode === "gift" && (
                    <p className="mt-2 inline-block px-2 py-1 bg-ink border border-bone/30 text-sm font-bold">
                      {current.result === "ok" ? "Give: " : ""}Wild Stone {VARIANT_NAME[current.variant] || current.variant}
                    </p>
                  )}
                  {current.result === "already" && (
                    <p className="text-xs text-bone/70 mt-1">
                      at {fmtTime(current.at)} by {current.by || "unknown"}
                    </p>
                  )}
                  {current.collegeMismatch && (
                    <p className="text-xs text-amber-300 mt-2 font-bold">⚠ Registered for a different college than the one selected.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="admin-card p-4 text-sm text-bone/60">
              {mode === "attendance"
                ? "Scan the student's pass QR (or type their WILD- pass code). A successful scan unlocks Phase 2 on their phone."
                : "Scan the student's pass QR (the same one used at entry) or type their WILD- / GIFT- code. One sample per student."}
            </div>
          )}
        </div>

        <div className="admin-card">
          <h2 className="admin-label p-3 pb-1">Recent scans (this device)</h2>
          {log.length === 0 && <p className="px-3 pb-3 text-sm text-bone/50">Nothing yet.</p>}
          <ul className="divide-y divide-bone/10">
            {log.map((e) => (
              <li key={e.id} className="px-3 py-2 flex items-center gap-2 text-sm">
                <span
                  className={`w-[8px] h-[8px] rounded-full shrink-0 ${e.undone ? "bg-bone/30" : e.result === "ok" ? "bg-green-500" : e.result === "already" ? "bg-amber-400" : "bg-logo-red"}`}
                />
                <span className="min-w-0 flex-1 truncate">
                  {e.participant?.name || e.message}
                  <span className="text-bone/40 text-xs"> · {e.mode === "gift" ? "gift" : "entry"} · {fmtTime(e.time)}</span>
                </span>
                {e.mode === "attendance" && e.result === "ok" && !e.undone && (
                  <button className="text-xs text-bone/60 hover:text-bone flex items-center gap-1" onClick={() => undo(e)}>
                    <Undo2 className="w-3.5 h-3.5" /> Undo
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
