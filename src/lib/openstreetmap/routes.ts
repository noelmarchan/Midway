export interface RouteEstimate {
  participantId: string;
  placeId: string;
  minutes: number;
  distanceMeters: number;
}

export async function getRouteEstimates(
  participants: Array<{ id: string; latitude: number; longitude: number }>,
  places: Array<{ placeId: string; latitude: number; longitude: number }>,
): Promise<RouteEstimate[]> {
  if (participants.length === 0 || places.length === 0) return [];

  const endpoint =
    process.env.OSRM_API_URL ?? "https://router.project-osrm.org";
  const estimates: RouteEstimate[] = [];
  const coordinates = [
    ...participants.map(
      (participant) => `${participant.longitude},${participant.latitude}`,
    ),
    ...places.map((place) => `${place.longitude},${place.latitude}`),
  ].join(";");

  const url = new URL(`/table/v1/driving/${coordinates}`, endpoint);
  url.searchParams.set(
    "sources",
    participants.map((_, index) => index).join(";"),
  );
  url.searchParams.set(
    "destinations",
    places.map((_, index) => participants.length + index).join(";"),
  );
  url.searchParams.set("annotations", "duration,distance");

  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error("OSRM route estimation is unavailable.");

  const data = (await response.json()) as {
    code?: string;
    durations?: Array<Array<number | null>>;
    distances?: Array<Array<number | null>>;
  };

  if (data.code !== "Ok" || !data.durations)
    throw new Error("OSRM route estimation failed.");

  participants.forEach((participant, participantIndex) => {
    places.forEach((place, placeIndex) => {
      const seconds = data.durations?.[participantIndex]?.[placeIndex];
      const meters = data.distances?.[participantIndex]?.[placeIndex];
      if (seconds !== null && seconds !== undefined) {
        estimates.push({
          participantId: participant.id,
          placeId: place.placeId,
          minutes: Math.max(1, Math.round(seconds / 60)),
          distanceMeters: meters ?? 0,
        });
      }
    });
  });

  return estimates;
}
