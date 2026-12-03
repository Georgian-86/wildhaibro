import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual, createHash } from "crypto";
import { rateLimit } from "@/lib/rate-limit";
import { ADMIN_COOKIE, SESSION_TTL_MS, signSession } from "@/lib/admin-session";
import { adminSecret } from "@/lib/admin-auth";

function safeEqual(a: string, b: string) {
  // Hash first so lengths match and timing doesn't leak the password length.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function POST(req: NextRequest) {
  if (!rateLimit(req, "admin-login", 10)) {
    return NextResponse.json({ error: "Too many attempts. Wait 10 minutes." }, { status: 429 });
  }
  const expected = process.env.ADMIN_PASSWORD || "";
  const secret = adminSecret();
  if (!expected || secret.length < 16) {
    return NextResponse.json({ error: "Admin access isn't configured on the server (ADMIN_PASSWORD / ADMIN_SESSION_SECRET)." }, { status: 500 });
  }
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 40);
  const password = String(body.password || "");
  if (!name) return NextResponse.json({ error: "Enter your name so scans are logged under you." }, { status: 400 });
  if (!safeEqual(password, expected)) return NextResponse.json({ error: "Wrong password." }, { status: 401 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, await signSession(name, secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return res;
}
