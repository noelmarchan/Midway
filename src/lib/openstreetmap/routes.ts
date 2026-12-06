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

  const endpoint = process.env.OSRM_API_URL ?? "https://router.project-osrm.org";
  const estimates: RouteEstimate[] = [];

  for (const place of places) {
    const coordinates = [
      ...participants.map((participant) => `${participant.longitude},${participant.latitude}`),
      `${place.longitude},${place.latitude}`,
    ].join(";");

    const url = new URL(`/table/v1/driving/${coordinates}`, endpoint);
    url.searchParams.set("sources", participants.map((_, index) => index).join(";"));
    url.searchParams.set("destinations", String(participants.length));
    url.searchParams.set("annotations", "duration,distance");

    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("OSRM route estimation is unavailable.");

    const data = await response.json() as {
      code?: string;
      durations?: Array<Array<number | null>>;
      distances?: Array<Array<number | null>>;
    };

    if (data.code !== "Ok" || !data.durations) throw new Error("OSRM route estimation failed.");

    participants.forEach((participant, participantIndex) => {
      const seconds = data.durations?.[participantIndex]?.[0];
      const meters = data.distances?.[participantIndex]?.[0];
      if (seconds !== null && seconds !== undefined) {
        estimates.push({
          participantId: participant.id,
          placeId: place.placeId,
          minutes: Math.max(1, Math.round(seconds / 60)),
          distanceMeters: meters ?? 0,
        });
      }
    });
  }

  return estimates;
}
