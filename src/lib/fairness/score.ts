export interface Trip {
  participantId: string;
  minutes: number;
  distanceMeters: number;
}

export function calculateFairnessScore(trips: Trip[]) {
  if (trips.length === 0) return 0;

  const times = trips.map((trip) => trip.minutes);
  const longest = Math.max(...times);
  const shortest = Math.min(...times);

  if (longest <= 0) return 100;
  return Math.round(100 * (1 - (longest - shortest) / longest));
}

export function rankCandidates<T extends { trips: Trip[] }>(candidates: T[]) {
  return [...candidates].sort((left, right) => {
    const leftTimes = left.trips.map((trip) => trip.minutes);
    const rightTimes = right.trips.map((trip) => trip.minutes);

    const leftLongest = Math.max(...leftTimes);
    const rightLongest = Math.max(...rightTimes);
    if (leftLongest !== rightLongest) return leftLongest - rightLongest;

    const leftGap = leftLongest - Math.min(...leftTimes);
    const rightGap = rightLongest - Math.min(...rightTimes);
    if (leftGap !== rightGap) return leftGap - rightGap;

    const leftTotal = leftTimes.reduce((sum, time) => sum + time, 0);
    const rightTotal = rightTimes.reduce((sum, time) => sum + time, 0);
    return leftTotal - rightTotal;
  });
}
