import type { SpotTrip } from "@/types";

function formatDistance(meters: number) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

export function EtaRow({ trip, color }: { trip: SpotTrip; color: string }) {
  return (
    <div className="eta-row">
      <span className="mini-avatar" style={{ background: color }} aria-hidden="true">
        {trip.name.slice(0, 1).toUpperCase()}
      </span>
      <span>{trip.name}: {trip.etaMinutes} min · {formatDistance(trip.distanceMeters)}</span>
      <span className="traffic-dot estimated" aria-hidden="true" />
      <span>{trip.trafficLabel}</span>
    </div>
  );
}
