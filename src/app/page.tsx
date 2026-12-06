"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { MapPin, Users, X } from "lucide-react";

export default function Home() {
  const router = useRouter();
  const [showJoin, setShowJoin] = useState(false);
  const [roomCode, setRoomCode] = useState("");

  function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = roomCode.trim().toUpperCase().replace(/\s+/g, "-");

    if (code) {
      router.push(`/room/${encodeURIComponent(code)}`);
    }
  }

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
            <button
              className="secondary-button"
              type="button"
              onClick={() => setShowJoin(true)}
            >
              Have a code? Join
            </button>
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

      {showJoin && (
        <div className="join-modal-backdrop" role="presentation">
          <form className="join-modal glass-card" onSubmit={joinRoom} role="dialog" aria-modal="true" aria-labelledby="join-title">
            <button
              className="icon-button modal-close"
              type="button"
              aria-label="Close"
              onClick={() => setShowJoin(false)}
            >
              <X size={18} />
            </button>
            <p className="eyebrow">Have a code?</p>
            <h2 id="join-title">Join a meet-up</h2>
            <label htmlFor="room-code">Room code</label>
            <input
              id="room-code"
              value={roomCode}
              onChange={(event) => setRoomCode(event.target.value)}
              placeholder="MID-4821"
              autoComplete="off"
              autoFocus
            />
            <button className="primary-button full-button" type="submit" disabled={!roomCode.trim()}>
              Join room
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
