// Web Crypto only, so it runs in middleware (edge) and route handlers alike.
export const ADMIN_COOKIE = "whb_admin";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function key(secret: string) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(name: string, secret: string, now: number = Date.now()): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ name, exp: now + SESSION_TTL_MS })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(payload)));
  return `${payload}.${b64url(sig)}`;
}

export async function verifySession(cookie: string | undefined, secret: string, now: number = Date.now()): Promise<{ name: string } | null> {
  if (!cookie || !secret) return null;
  const [payload, sig] = cookie.split(".");
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(secret), fromB64url(sig) as Uint8Array<ArrayBuffer>, enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    if (typeof data?.name !== "string" || typeof data?.exp !== "number" || data.exp < now) return null;
    return { name: data.name };
  } catch {
    return null;
  }
}
