import { MapProviderError } from "@/lib/openstreetmap/provider-error";

export interface PlaceCandidate {
  placeId: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
}

function getRegionalFallbackEndpoint(
  latitude: number,
  longitude: number,
): string {
  let region = "api-as";

  if (longitude < -30) {
    if (latitude < -5) region = "api-sa";
    else if (latitude < 35 && longitude > -120) region = "api-ca";
    else region = "api-na";
  } else if (longitude >= -25 && longitude <= 55) {
    region = latitude < -35 ? "api-af" : "api";
    if (latitude < -35 && longitude > 110) region = "api-oc";
  } else if (latitude < -10 && longitude > 110) {
    region = "api-oc";
  }

  return `https://ovp.dresel.systems/${region}/interpreter`;
}

type OverpassElement = {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type OverpassData = { elements?: OverpassElement[] };

function distanceInMeters(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number,
) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = radians(latitudeB - latitudeA);
  const deltaLongitude = radians(longitudeB - longitudeA);
  const haversine =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(radians(latitudeA)) *
      Math.cos(radians(latitudeB)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return (
    6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

async function requestOverpass(
  endpoint: string,
  query: string,
): Promise<{ data: OverpassData | null; reason?: string }> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
      Referer: "https://midway-alpha.vercel.app/",
      "User-Agent": "Midway/0.1 (+https://midway-alpha.vercel.app)",
    },
    body: new URLSearchParams({ data: query }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    // Do not switch providers after an explicit rate limit or access denial.
    if ([401, 403, 406, 429].includes(response.status)) {
      throw new MapProviderError(
        `OpenStreetMap place search returned HTTP ${response.status}. Please try again shortly.`,
      );
    }
    return { data: null, reason: `HTTP ${response.status}` };
  }

  const text = await response.text();
  try {
    const data = JSON.parse(text.replace(/^\uFEFF/, "")) as OverpassData;
    if (data && Array.isArray(data.elements)) return { data };
  } catch {
    // Public Overpass instances can return an HTML proxy/error page.
  }

  const contentType =
    response.headers.get("content-type")?.split(";")[0] ??
    "unknown content type";
  return {
    data: null,
    reason:
      contentType === "text/html"
        ? `an HTML page from ${new URL(response.url || endpoint).host}`
        : `invalid ${contentType} (HTTP ${response.status})`,
  };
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

  let data: OverpassData | null = null;
  let primaryFailure = "an invalid response";
  try {
    const result = await requestOverpass(endpoint, query);
    data = result.data;
    primaryFailure = result.reason ?? primaryFailure;
  } catch (error) {
    if (error instanceof MapProviderError) throw error;
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    if (timedOut) {
      throw new MapProviderError(
        "OpenStreetMap place search timed out. Please try again shortly.",
      );
    }
    primaryFailure = "a network error";
  }

  if (!data) {
    try {
      const fallbackEndpoint = getRegionalFallbackEndpoint(latitude, longitude);
      const fallback = await requestOverpass(fallbackEndpoint, query);
      data = fallback.data;
      if (!data) {
        throw new MapProviderError(
          `OpenStreetMap place search received ${primaryFailure} from the configured endpoint and ${fallback.reason ?? "an invalid response"} from its regional fallback. Please try again shortly.`,
        );
      }
    } catch (error) {
      if (error instanceof MapProviderError) throw error;
      throw new MapProviderError(
        "OpenStreetMap place search is temporarily unavailable from the configured and regional public endpoints. Please try again.",
      );
    }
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
  return [...unique.values()]
    .sort(
      (placeA, placeB) =>
        distanceInMeters(
          latitude,
          longitude,
          placeA.latitude,
          placeA.longitude,
        ) -
        distanceInMeters(
          latitude,
          longitude,
          placeB.latitude,
          placeB.longitude,
        ),
    )
    .slice(0, 15);
}
