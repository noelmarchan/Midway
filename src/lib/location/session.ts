export type SessionLocation = {
  latitude: number;
  longitude: number;
  capturedAt: number;
};

const LOCATION_KEY = "midway-session-location";
const CHOICE_KEY = "midway-location-choice";
const MAX_AGE_MS = 30 * 60 * 1000;

export function saveSessionLocation(latitude: number, longitude: number) {
  const location: SessionLocation = { latitude, longitude, capturedAt: Date.now() };
  try {
    sessionStorage.setItem(LOCATION_KEY, JSON.stringify(location));
    sessionStorage.setItem(CHOICE_KEY, "allowed");
    return true;
  } catch {
    return false;
  }
}

export function getSessionLocation(): SessionLocation | null {
  try {
    const raw = sessionStorage.getItem(LOCATION_KEY);
    if (!raw) return null;
    const location = JSON.parse(raw) as SessionLocation;
    if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)
      || !Number.isFinite(location.capturedAt) || Date.now() - location.capturedAt > MAX_AGE_MS) {
      sessionStorage.removeItem(LOCATION_KEY);
      return null;
    }
    return location;
  } catch {
    return null;
  }
}

export function getLocationChoice(): "allowed" | "skipped" | null {
  try {
    const choice = sessionStorage.getItem(CHOICE_KEY);
    if (choice === "allowed" && !getSessionLocation()) {
      sessionStorage.removeItem(CHOICE_KEY);
      return null;
    }
    return choice === "allowed" || choice === "skipped" ? choice : null;
  } catch {
    return null;
  }
}

export function skipSessionLocation() {
  try {
    sessionStorage.removeItem(LOCATION_KEY);
    sessionStorage.setItem(CHOICE_KEY, "skipped");
  } catch {
    // Continue without GPS even when browser storage is unavailable.
  }
}
