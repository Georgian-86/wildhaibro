import { describe, it, expect } from "vitest";
import { signSession, verifySession } from "@/lib/admin-session";

const secret = "test-secret-123";
describe("admin session", () => {
  it("round trips", async () => {
    const c = await signSession("Riya", secret, 1000);
    expect(await verifySession(c, secret, 2000)).toEqual({ name: "Riya" });
  });
  it("rejects tampering", async () => {
    const c = await signSession("Riya", secret, 1000);
    const [p, s] = c.split(".");
    const forged = Buffer.from(JSON.stringify({ name: "Evil", exp: 9e15 })).toString("base64url");
    expect(await verifySession(`${forged}.${s}`, secret, 2000)).toBeNull();
    expect(await verifySession(`${p}.${s}x`, secret, 2000)).toBeNull();
    expect(await verifySession(c, "other", 2000)).toBeNull();
  });
  it("rejects expired and missing", async () => {
    const c = await signSession("Riya", secret, 0);
    expect(await verifySession(c, secret, 13 * 3600 * 1000)).toBeNull();
    expect(await verifySession(undefined, secret)).toBeNull();
    expect(await verifySession("junk", secret)).toBeNull();
  });
});
