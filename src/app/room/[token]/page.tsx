"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, MapPin, Navigation, Share2 } from "lucide-react";

type View = "join" | "live" | "results" | "confirmed";

const people = [
  { name: "Amara", initials: "AM", color: "var(--participant-2)", eta: "18 min", traffic: "Light" },
  { name: "Ben", initials: "BE", color: "var(--participant-3)", eta: "24 min", traffic: "Moderate" },
  { name: "Cy", initials: "CY", color: "var(--participant-5)", eta: "21 min", traffic: "Light" },
];

export default function RoomPage() {
  const [view, setView] = useState<View>("join");

  return (
    <main className="room-shell">
      <header className="room-header">
        <Link className="icon-button" href="/" aria-label="Back home"><ArrowLeft size={20} /></Link>
        <div><span className="eyebrow">Friday dinner</span><strong>MID-4821</strong></div>
        <button className="icon-button" aria-label="Share room"><Share2 size={18} /></button>
      </header>

      {view === "join" && <JoinView onContinue={() => setView("live")} />}
      {view === "live" && <LiveView onFind={() => setView("results")} />}
      {view === "results" && <ResultsView onConfirm={() => setView("confirmed")} />}
      {view === "confirmed" && <ConfirmedView />}

      <nav className="design-switcher" aria-label="Design screen preview">
        {(["join", "live", "results", "confirmed"] as View[]).map((item) => (
          <button key={item} className={view === item ? "active" : ""} onClick={() => setView(item)}>
            {item}
          </button>
        ))}
      </nav>
    </main>
  );
}

function JoinView({ onContinue }: { onContinue: () => void }) {
  return (
    <section className="room-layout join-layout">
      <aside className="room-panel glass-card">
        <p className="eyebrow">Friday dinner</p>
        <h1>Join the room</h1>
        <label htmlFor="first-name">First name</label>
        <input id="first-name" defaultValue="You" />
        <div className="location-card">
          <div className="location-icon"><MapPin size={22} /></div>
          <div><strong>Share your location</strong><p>We only use it for this room.</p></div>
        </div>
        <button className="primary-button full-button" onClick={onContinue}><Navigation size={18} /> Allow location</button>
        <button className="text-button">Enter an address instead</button>
      </aside>
      <MapCanvas label="Choose a location" />
    </section>
  );
}

function LiveView({ onFind }: { onFind: () => void }) {
  return (
    <section className="room-layout">
      <aside className="room-panel glass-card live-panel">
        <div className="panel-heading"><div><p className="eyebrow">Live room</p><h1>People</h1></div><span className="count-badge">3 / 10</span></div>
        <div className="participant-list">
          {people.map((person) => (
            <div className="participant-row" key={person.name}>
              <div className="avatar" style={{ background: person.color }}>{person.initials}</div>
              <div><strong>{person.name}</strong><span>Location shared</span></div>
              <span className="status-chip good">Shared</span>
            </div>
          ))}
        </div>
        <button className="primary-button full-button" onClick={onFind}>Find meet-up spots</button>
      </aside>
      <MapCanvas label="Live participant locations" />
    </section>
  );
}

function ResultsView({ onConfirm }: { onConfirm: () => void }) {
  const spots = [
    { rank: 1, name: "North & Pine", type: "Cafe", score: 92, tag: "Fairest" },
    { rank: 2, name: "The Courtyard", type: "Restaurant", score: 88, tag: "Close" },
    { rank: 3, name: "Central Market", type: "Food hall", score: 81, tag: "Balanced" },
  ];

  return (
    <section className="room-layout results-layout">
      <aside className="room-panel results-panel">
        <div className="panel-heading"><div><p className="eyebrow">Top 3 spots</p><h1>Meet in the middle</h1></div></div>
        <div className="spot-list">
          {spots.map((spot) => (
            <article className={`spot-card glass-card ${spot.rank === 1 ? "selected" : ""}`} key={spot.name}>
              <div className="spot-main"><span className="spot-number">{spot.rank}</span><div><span className="spot-tag">{spot.tag}</span><h2>{spot.name}</h2><p>{spot.type}</p></div><div className="fairness-ring"><strong>{spot.score}</strong><span>/100</span></div></div>
              <div className="eta-list">
                {people.map((person) => (
                  <div className="eta-row" key={person.name}><span className="mini-avatar" style={{ background: person.color }}>{person.initials}</span><strong>{person.eta}</strong><span className={`traffic-dot ${person.traffic.toLowerCase()}`} /> <span>{person.traffic}</span></div>
                ))}
              </div>
              {spot.rank === 1 && <button className="primary-button full-button" onClick={onConfirm}>Choose this spot</button>}
            </article>
          ))}
        </div>
      </aside>
      <MapCanvas label="Ranked spot markers" numbered />
    </section>
  );
}

function ConfirmedView() {
  return (
    <section className="room-layout confirmation-layout">
      <aside className="room-panel glass-card confirmation-card">
        <div className="checkmark"><span>✓</span></div>
        <p className="eyebrow">Meet-up confirmed</p>
        <h1>North & Pine</h1>
        <p className="confirmation-copy">Everyone can leave now and arrive around 7:20 PM.</p>
        <div className="leave-list">
          {people.map((person) => (
            <div className="leave-row" key={person.name}><span className="mini-avatar" style={{ background: person.color }}>{person.initials}</span><strong>{person.name}</strong><span>Leave by 7:02 PM</span></div>
          ))}
        </div>
        <button className="primary-button full-button"><Navigation size={18} /> Open in Maps</button>
      </aside>
      <MapCanvas label="Confirmed meeting spot" numbered />
    </section>
  );
}

function MapCanvas({ label, numbered = false }: { label: string; numbered?: boolean }) {
  return (
    <div className="room-map" role="img" aria-label={label}>
      <div className="map-grid" />
      <div className="route route-a" /><div className="route route-b" /><div className="route route-c" />
      <div className="person-pin pin-a"><span>AM</span></div>
      <div className="person-pin pin-b"><span>BE</span></div>
      <div className="person-pin pin-c"><span>CY</span></div>
      {numbered ? <><span className="numbered-pin pin-1">1</span><span className="numbered-pin pin-2">2</span><span className="numbered-pin pin-3">3</span></> : <span className="spot-marker">1</span>}
    </div>
  );
}
