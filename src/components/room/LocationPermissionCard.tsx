import { MapPin, Navigation } from "lucide-react";

export function LocationPermissionCard({
  onAllow,
  onAddress,
  isLoading,
}: {
  onAllow: () => void;
  onAddress: () => void;
  isLoading: boolean;
}) {
  return (
    <>
      <div className="location-card">
        <div className="location-icon"><MapPin size={22} /></div>
        <div><strong>Share your location</strong><p>We only use it for this room.</p></div>
      </div>
      <button className="primary-button full-button" onClick={onAllow} disabled={isLoading}>
        <Navigation size={18} /> {isLoading ? "Getting location..." : "Allow location"}
      </button>
      <button className="text-button" onClick={onAddress}>Enter an address instead</button>
    </>
  );
}
