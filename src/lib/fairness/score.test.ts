import { describe, expect, it } from "vitest";
import { calculateFairnessScore, rankCandidates, type Trip } from "./score";

const trip = (participantId: string, minutes: number): Trip => ({
  participantId,
  minutes,
  distanceMeters: minutes * 500,
});

describe("fairness score", () => {
  it("returns 100 for an equal trip", () => {
    expect(calculateFairnessScore([trip("a", 20), trip("b", 20)])).toBe(100);
  });

  it("returns 75 for 15 and 20 minute trips", () => {
    expect(calculateFairnessScore([trip("a", 15), trip("b", 20)])).toBe(75);
  });

  it("returns 0 for empty trips", () => {
    expect(calculateFairnessScore([])).toBe(0);
  });
});

describe("rankCandidates", () => {
  it("ranks by longest trip, then gap, then total", () => {
    const ranked = rankCandidates([
      { name: "Highest total", trips: [trip("a", 25), trip("b", 35)] },
      { name: "Smallest", trips: [trip("a", 20), trip("b", 28)] },
      { name: "More uneven", trips: [trip("a", 10), trip("b", 28)] },
    ]);

    expect(ranked.map((candidate) => candidate.name)).toEqual([
      "Smallest",
      "More uneven",
      "Highest total",
    ]);
  });
});
