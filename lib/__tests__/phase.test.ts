import { describe, it, expect } from "vitest";
import { getPhaseState, phase2ClosesAt } from "@/lib/phase";

const college = { endsAt: "2027-01-15T18:00:00+05:30", graceMinutes: 60 };
const during = new Date("2027-01-15T15:00:00+05:30");
const base = { checkedInAt: null as string | null, hasSubmission: false, submissionRejected: false, hasClaim: false };
const inP = { ...base, checkedInAt: "2027-01-15T11:00:00+05:30" };

describe("getPhaseState", () => {
  it("not checked in -> phase1", () => expect(getPhaseState(base, college, during)).toBe("phase1"));
  it("checked in -> story", () => expect(getPhaseState(inP, college, during)).toBe("story"));
  it("rejected submission -> story", () => expect(getPhaseState({ ...inP, hasSubmission: true, submissionRejected: true }, college, during)).toBe("story"));
  it("submission -> pick", () => expect(getPhaseState({ ...inP, hasSubmission: true }, college, during)).toBe("pick"));
  it("claim -> claimed, even after close", () =>
    expect(getPhaseState({ ...inP, hasSubmission: true, hasClaim: true }, college, new Date("2027-02-01T00:00:00Z"))).toBe("claimed"));
  it("within grace -> still open", () => expect(getPhaseState(inP, college, new Date("2027-01-15T18:30:00+05:30"))).toBe("story"));
  it("after grace -> closed", () => expect(getPhaseState({ ...inP, hasSubmission: true }, college, new Date("2027-01-15T19:01:00+05:30"))).toBe("closed"));
  it("no college once checked in -> closed", () => expect(getPhaseState(inP, null, during)).toBe("closed"));
  it("closesAt", () => expect(phase2ClosesAt(college).toISOString()).toBe("2027-01-15T13:30:00.000Z"));
});
