import { describe, it, expect } from "vitest";
import { registrationSchema, OTHER_COLLEGE } from "@/components/forms/shared/schema";

const base = { fullName: "Test Student", email: "a@b.co", phone: "9876543210", instagramHandle: "x_y", consentTerms: true as const };

describe("registration: Other college", () => {
  it("requires a typed name when Other is picked", () => {
    expect(registrationSchema.safeParse({ ...base, collegeId: OTHER_COLLEGE }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, collegeId: OTHER_COLLEGE, collegeOther: "IEM Kolkata" }).success).toBe(true);
  });
  it("rejects markup in the typed name", () => {
    expect(registrationSchema.safeParse({ ...base, collegeId: OTHER_COLLEGE, collegeOther: "<script>" }).success).toBe(false);
  });
  it("still accepts a listed college without a typed name", () => {
    expect(registrationSchema.safeParse({ ...base, collegeId: "jad-univ" }).success).toBe(true);
  });
});
