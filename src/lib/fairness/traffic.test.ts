import { describe, expect, it } from "vitest";
import { calculateLeaveBy, getEstimatedTrafficLabel, getLongTripWarning } from "./traffic";

describe("fairness travel labels", () => {
  it("uses an estimated label without claiming live traffic", () => {
    expect(getEstimatedTrafficLabel()).toBe("Estimated");
  });

  it("calculates leave time with 10 minutes of buffer", () => {
    const meetTime = new Date("2026-12-06T19:20:00");
    expect(calculateLeaveBy(18, meetTime)).toMatch(/7:12 PM|7:12 PM/);
  });

  it("warns when one person is at least 15 minutes longer everywhere", () => {
    const names = new Map([["a", "Amara"]]);
    const warning = getLongTripWarning(names, [
      { trips: [{ participantId: "a", minutes: 35 }, { participantId: "b", minutes: 20 }] },
      { trips: [{ participantId: "a", minutes: 40 }, { participantId: "b", minutes: 20 }] },
    ]);
    expect(warning).toContain("Amara");
  });
});
