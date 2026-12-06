import Link from "next/link";
import { MapPin, Users } from "lucide-react";

export default function Home() {
  return (
    <main className="home-shell">
      <header className="brand-bar" aria-label="Midway">
        <div className="brand-mark" aria-hidden="true">
          <MapPin size={18} strokeWidth={2.5} />
        </div>
        <span>Midway</span>
      </header>

      <section className="home-content">
        <div className="home-copy">
          <p className="eyebrow">A fair place for everyone</p>
          <h1>Meet fair,<br />not far.</h1>
          <p className="home-subtitle">
            Share one link. Add your people. Find the place that gives everyone the shortest fair trip.
          </p>
          <div className="home-actions">
            <Link className="primary-button" href="/create">
              <Users size={18} />
              Start a meet-up
            </Link>
            <Link className="secondary-button" href="/room/demo">
              Have a code? Join
            </Link>
          </div>
        </div>

        <div className="map-preview" aria-label="Illustrated map preview">
          <div className="map-grid" />
          <div className="route route-a" />
          <div className="route route-b" />
          <div className="route route-c" />
          <div className="person-pin pin-a"><span>AM</span></div>
          <div className="person-pin pin-b"><span>BL</span></div>
          <div className="person-pin pin-c"><span>CY</span></div>
          <div className="spot-marker">1</div>
          <div className="fairness-note">
            <span>Fairest</span>
            <strong>92</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
