import { MapProviderError } from "@/lib/openstreetmap/provider-error";

export interface PlaceCandidate {
  placeId: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
}

export async function findPlaceCandidates(
  latitude: number,
  longitude: number,
  radiusMeters = 3000,
): Promise<PlaceCandidate[]> {
  const endpoint =
    process.env.OVERPASS_API_URL ??
    "https://overpass.private.coffee/api/interpreter";
  const query = `[out:json][timeout:10];(nwr["amenity"~"restaurant|cafe|cinema|fast_food|food_court"](around:${radiusMeters},${latitude},${longitude});nwr["shop"="mall"](around:${radiusMeters},${latitude},${longitude});nwr["leisure"~"park|plaza"](around:${radiusMeters},${latitude},${longitude}););out center tags;`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Midway/0.1 (+https://midway-alpha.vercel.app)",
      },
      body: new URLSearchParams({ data: query }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new MapProviderError(
      timedOut
        ? "OpenStreetMap place search timed out. Please try again shortly."
        : "OpenStreetMap place search is temporarily unavailable. Please try again.",
    );
  }

  if (!response.ok) {
    throw new MapProviderError(
      `OpenStreetMap place search returned HTTP ${response.status}. Please try again shortly.`,
    );
  }

  let data: {
    elements?: Array<{
      id: number;
      type: string;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    }>;
  };
  try {
    data = await response.json();
  } catch {
    throw new MapProviderError(
      "OpenStreetMap place search returned invalid data.",
    );
  }

  const candidates: Array<PlaceCandidate | null> = (data.elements ?? []).map(
    (element) => {
      const pointLatitude = element.lat ?? element.center?.lat;
      const pointLongitude = element.lon ?? element.center?.lon;
      if (pointLatitude === undefined || pointLongitude === undefined)
        return null;

      const tags = element.tags ?? {};
      const name = tags.name?.trim();
      if (!name) return null;

      return {
        placeId: `osm:${element.type}:${element.id}`,
        name,
        address:
          tags["addr:full"] ??
          tags["addr:housename"] ??
          tags["addr:street"] ??
          null,
        latitude: pointLatitude,
        longitude: pointLongitude,
      } satisfies PlaceCandidate;
    },
  );

  const unique = new Map<string, PlaceCandidate>();
  for (const candidate of candidates) {
    if (candidate) unique.set(candidate.placeId, candidate);
  }
  return [...unique.values()].slice(0, 15);
}
