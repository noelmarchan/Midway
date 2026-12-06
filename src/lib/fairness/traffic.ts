export function getEstimatedTrafficLabel() {
  return "Estimated" as const;
}

export function calculateLeaveBy(minutes: number, meetTime = new Date()) {
  const leaveAt = new Date(meetTime.getTime() + 10 * 60 * 1000 - minutes * 60 * 1000);
  return leaveAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function getLongTripWarning(
  namesByParticipantId: Map<string, string>,
  tripsByCandidate: Array<{ trips: Array<{ participantId: string; minutes: number }> }>,
) {
  if (tripsByCandidate.length === 0) return null;

  const participantIds = tripsByCandidate[0].trips.map((trip) => trip.participantId);
  for (const participantId of participantIds) {
    const isMuchLongerEverywhere = tripsByCandidate.every((candidate) => {
      const target = candidate.trips.find((trip) => trip.participantId === participantId);
      const others = candidate.trips
        .filter((trip) => trip.participantId !== participantId)
        .map((trip) => trip.minutes);
      if (!target || others.length === 0) return false;
      return target.minutes - Math.max(...others) >= 15;
    });

    if (isMuchLongerEverywhere) {
      return `${namesByParticipantId.get(participantId) ?? "One person"}'s trip is much longer, try another spot`;
    }
  }

  return null;
}
