import { useState } from "react";

export type LocationState = "idle" | "loading" | "shared" | "denied" | "unavailable";

export function useGeolocation() {
  const [state, setState] = useState<LocationState>("idle");

  function requestLocation(onLocation: (latitude: number, longitude: number) => Promise<void>) {
    if (!navigator.geolocation) {
      setState("unavailable");
      return;
    }

    setState("loading");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await onLocation(position.coords.latitude, position.coords.longitude);
          setState("shared");
        } catch {
          setState("unavailable");
        }
      },
      (error) => {
        setState(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  return { state, requestLocation };
}
