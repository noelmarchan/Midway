"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Share2, Users } from "lucide-react";
import { useRealtimeRoom } from "@/hooks/useRealtimeRoom";
import { useGeolocation } from "@/hooks/useGeolocation";
import { ParticipantList } from "@/components/room/ParticipantList";
import { LocationPermissionCard } from "@/components/room/LocationPermissionCard";
import { AddressFallback } from "@/components/room/AddressFallback";
import { MapView } from "@/components/map/MapView";

export default function RoomClient({ token }: { token: string }) {
  const { room, participants, ownParticipant, loadState, joinRoom, updateLocation, findSpots } = useRealtimeRoom(token);
  const { state: locationState, requestLocation } = useGeolocation();
  const [firstName, setFirstName] = useState("");
  const [showAddress, setShowAddress] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [findError, setFindError] = useState("");
  const [isFinding, setIsFinding] = useState(false);

  async function join() {
    if (!firstName.trim()) {
      setJoinError("Enter your first name.");
      return;
    }
    setJoinError("");
    try {
      await joinRoom(firstName);
    } catch (error) {
      setJoinError(error instanceof Error ? error.message : "Could not join the room.");
    }
  }

  async function handleFindSpots() {
    setIsFinding(true);
    setFindError("");
    try {
      await findSpots();
    } catch (error) {
      setFindError(error instanceof Error ? error.message : "Could not find meet-up spots.");
    } finally {
      setIsFinding(false);
    }
  }

  async function shareRoom() {
    if (!room) return;
    const url = `${window.location.origin}/room/${room.invite_token}`;
    if (navigator.share) await navigator.share({ title: room.name, text: `Join ${room.name}`, url });
    else await navigator.clipboard.writeText(url);
  }

  if (loadState === "loading") return <RoomLoadingState />;
  if (loadState === "expired") return <ExpiredState />;
  if (loadState === "full") return <RoomFullState />;
  if (!room) return <ExpiredState />;

  return (
    <main className="room-shell">
      <header className="room-header">
        <Link className="icon-button" href="/" aria-label="Back home"><ArrowLeft size={20} /></Link>
        <div><span className="eyebrow">{room.name}</span><strong>{room.short_code}</strong></div>
        <button className="icon-button" aria-label="Share room" onClick={shareRoom}><Share2 size={18} /></button>
      </header>

      {!ownParticipant ? (
        <section className="room-layout join-layout">
          <aside className="room-panel glass-card">
            <p className="eyebrow">{room.name}</p>
            <h1>Join the room</h1>
            <label htmlFor="first-name">First name</label>
            <input id="first-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Your first name" />
            {joinError && <p className="error-message" role="alert">{joinError}</p>}
            {firstName.trim() ? (
              !showAddress ? (
                <LocationPermissionCard
                  onAllow={() => requestLocation(async (latitude, longitude) => {
                    const participant = await joinRoom(firstName);
                    if (participant) await updateLocation(latitude, longitude, "gps", participant);
                  })}
                  onAddress={() => setShowAddress(true)}
                  isLoading={locationState === "loading"}
                />
              ) : (
                <AddressFallback
                  onSubmit={async (latitude, longitude) => {
                    const participant = await joinRoom(firstName);
                    if (participant) await updateLocation(latitude, longitude, "address", participant);
                    setShowAddress(false);
                  }}
                  onCancel={() => setShowAddress(false)}
                />
              )
            ) : <button className="primary-button full-button create-button" onClick={join}>Continue</button>}
            {locationState === "denied" && <LocationMessage title="Location access denied" action={() => setShowAddress(true)} />}
            {locationState === "unavailable" && <LocationMessage title="Location unavailable" action={() => setShowAddress(true)} />}
          </aside>
          <MapView participants={participants} />
        </section>
      ) : (
        <section className="room-layout">
          <aside className="room-panel glass-card live-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">Live room</p><h1>People</h1></div>
              <span className="count-badge"><Users size={15} /> {participants.length} / 10</span>
            </div>
            <ParticipantList participants={participants} />
            {room.host_participant_id === ownParticipant.id ? (
              <>
                <button className="primary-button full-button find-spots-button" type="button" onClick={handleFindSpots} disabled={isFinding}>
                  {isFinding ? "Finding fairest spots..." : "Find meet-up spots"}
                </button>
                {findError && <p className="error-message" role="alert">{findError}</p>}
              </>
            ) : (
              <p className="waiting-message">Waiting for the host...</p>
            )}
          </aside>
          <MapView participants={participants} />
        </section>
      )}
    </main>
  );
}

function RoomLoadingState() { return <main className="screen-shell"><section className="feedback-state glass-card" role="status"><div className="radar-loader" /><h1>Opening room...</h1></section></main>; }
function ExpiredState() { return <main className="screen-shell"><section className="feedback-state glass-card"><p className="eyebrow">Room unavailable</p><h1>This room expired or was deleted</h1><Link className="primary-button full-button" href="/">Go home</Link></section></main>; }
function RoomFullState() { return <main className="screen-shell"><section className="feedback-state glass-card"><p className="eyebrow">Room is full</p><h1>10 people have already joined</h1><Link className="primary-button full-button" href="/">Go home</Link></section></main>; }
function LocationMessage({ title, action }: { title: string; action: () => void }) { return <div className="location-denied" role="alert"><strong>{title}</strong><p>Enter an address or try location again.</p><button className="text-button" onClick={action}>Enter an address</button></div>; }
