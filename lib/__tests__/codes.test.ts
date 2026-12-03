import { describe, it, expect } from "vitest";
import { generateClaimCode } from "@/lib/codes";

describe("generateClaimCode", () => {
  it("uses GIFT- prefix and unambiguous alphabet", () => {
    for (let i = 0; i < 200; i++) expect(generateClaimCode()).toMatch(/^GIFT-[A-HJ-NP-Z2-9]{6}$/);
  });
  it("is effectively unique", () => {
    const s = new Set(Array.from({ length: 500 }, generateClaimCode));
    expect(s.size).toBe(500);
  });
});
