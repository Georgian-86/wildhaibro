import { describe, it, expect } from "vitest";
import { parseScan } from "@/lib/scan-payload";

describe("parseScan", () => {
  it("legacy submission URL", () => expect(parseScan("https://wildhaibro.vigorspace.co/s/wld_abc123")).toEqual({ kind: "pass-token", token: "wld_abc123" }));
  it("pass URL", () => expect(parseScan("https://x.co/pass/wld_abc123?x=1")).toEqual({ kind: "pass-token", token: "wld_abc123" }));
  it("bare token", () => expect(parseScan("  wld_abc123 ")).toEqual({ kind: "pass-token", token: "wld_abc123" }));
  it("pass code, any case", () => expect(parseScan(" wild-ab12 ")).toEqual({ kind: "pass-code", code: "WILD-AB12" }));
  it("gift QR payload", () => expect(parseScan("WHB-GIFT:GIFT-ABC234")).toEqual({ kind: "gift", code: "GIFT-ABC234" }));
  it("typed gift code", () => expect(parseScan("gift-abc234")).toEqual({ kind: "gift", code: "GIFT-ABC234" }));
  it("garbage", () => {
    expect(parseScan("hello")).toEqual({ kind: "unknown" });
    expect(parseScan("https://instagram.com/foo")).toEqual({ kind: "unknown" });
    expect(parseScan("")).toEqual({ kind: "unknown" });
  });
});
