"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import { Check } from "lucide-react";
import type { Participant, SpotResult } from "@/types";

export function ConfirmView({ spot, participants }: { spot: SpotResult; participants: Participant[] }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    confetti({ particleCount: 48, spread: 62, startVelocity: 34, origin: { y: 0.68 }, disableForReducedMotion: true });
    const firstFollowup = window.setTimeout(() => {
      confetti({ particleCount: 24, spread: 82, startVelocity: 28, origin: { x: 0.32, y: 0.7 }, disableForReducedMotion: true });
    }, 220);
    const secondFollowup = window.setTimeout(() => {
      confetti({ particleCount: 24, spread: 82, startVelocity: 28, origin: { x: 0.68, y: 0.7 }, disableForReducedMotion: true });
    }, 440);

    return () => {
      window.clearTimeout(firstFollowup);
      window.clearTimeout(secondFollowup);
    };
  }, []);

  const colors = new Map(participants.map((participant) => [participant.id, participant.color]));
  const mapsUrl = spot.latitude !== null && spot.longitude !== null
    ? `https://www.google.com/maps/search/?api=1&query=${spot.latitude},${spot.longitude}`
    : null;

  return (
    <aside className="room-panel glass-card confirmation-card">
      <div className="checkmark" aria-hidden="true"><span><Check size={28} strokeWidth={3} /></span></div>
      <p className="eyebrow">Meet-up confirmed</p>
      <h1>{spot.name}</h1>
      {spot.address && <p className="confirmation-address">{spot.address}</p>}
      <h2 className="leave-heading">Leave by</h2>
      <div className="leave-list">
        {spot.per_person.map((trip) => (
          <div className="leave-row" key={trip.participantId}>
            <span className="mini-avatar" style={{ background: colors.get(trip.participantId) ?? "var(--primary)" }} aria-hidden="true">
              {trip.name.slice(0, 1).toUpperCase()}
            </span>
            <strong>{trip.name}</strong>
            <span>{trip.leaveBy}</span>
          </div>
        ))}
      </div>
      {mapsUrl ? (
        <a className="primary-button full-button" href={mapsUrl} target="_blank" rel="noreferrer">
          Open in Maps
        </a>
      ) : <p className="error-message" role="alert">Map directions are unavailable for this spot.</p>}
    </aside>
  );
}
