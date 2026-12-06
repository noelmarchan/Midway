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
import { SpotCard } from "@/components/results/SpotCard";
import { ConfirmView } from "@/components/results/ConfirmView";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ErrorState } from "@/components/feedback/ErrorState";
import { getSessionLocation } from "@/lib/location/session";

export default function RoomClient({ token }: { token: string }) {
  const { room, participants, results, ownParticipant, loadState, loadError, retryLoadRoom, joinRoom, findSpots, chooseSpot } = useRealtimeRoom(token);
  const { state: locationState, requestLocation } = useGeolocation();
  const [firstName, setFirstName] = useState("");
  const [showAddress, setShowAddress] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const [findError, setFindError] = useState("");
  const [isFinding, setIsFinding] = useState(false);
  const [selectedSpotId, setSelectedSpotId] = useState<string | undefined>();
  const activeSpotId = selectedSpotId ?? results[0]?.id;
  const [chooseError, setChooseError] = useState("");
  const [choosingSpotId, setChoosingSpotId] = useState<string | null>(null);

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

  async function handleChooseSpot(resultId: string) {
    setChoosingSpotId(resultId);
    setChooseError("");
    try {
      await chooseSpot(resultId);
    } catch (error) {
      setChooseError(error instanceof Error ? error.message : "Could not choose this spot.");
    } finally {
      setChoosingSpotId(null);
    }
  }

  async function shareRoom() {
    if (!room) return;
    const url = `${window.location.origin}/room/${room.invite_token}`;
    if (navigator.share) await navigator.share({ title: room.name, text: `Join ${room.name}`, url });
    else await navigator.clipboard.writeText(url);
  }

  if (loadState === "loading") return <RoomLoadingState />;
  if (loadState === "error") {
    return <main className="screen-shell"><ErrorState title="Couldn't open this room" message={loadError ?? "Check your connection and try again."} onRetry={() => void retryLoadRoom()} /></main>;
  }
  if (loadState === "expired") return <ExpiredState />;
  if (loadState === "full") return <RoomFullState />;
  if (!room) return <ExpiredState />;

  return (
    <main className="room-shell">
      <header className="room-header">
        <Link className="icon-button" href="/" aria-label="Back home"><ArrowLeft size={20} /></Link>
        <div><span className="eyebrow">{room.name}</span><strong>{room.short_code}</strong></div>
        <button className="icon-button" aria-label="Share room" onClick={shareRoom}><Share2 size={18} /></button>
        <ThemeToggle />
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
                  onAllow={() => {
                    const cached = getSessionLocation();
                    const shareLocation = async (latitude: number, longitude: number) => {
                      setIsSharingLocation(true);
                      setJoinError("");
                      try {
                        await joinRoom(firstName, { latitude, longitude, source: "gps" });
                      } catch (error) {
                        setJoinError(getErrorMessage(error, "Could not share your location."));
                        throw error;
                      } finally {
                        setIsSharingLocation(false);
                      }
                    };
                    if (cached) void shareLocation(cached.latitude, cached.longitude).catch(() => {});
                    else requestLocation(shareLocation);
                  }}
                  onAddress={() => setShowAddress(true)}
                  isLoading={locationState === "loading" || isSharingLocation}
                />
              ) : (
                <AddressFallback
                  onSubmit={async (latitude, longitude) => {
                    await joinRoom(firstName, { latitude, longitude, source: "address" });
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
          {room.status === "confirmed" && room.chosen_place ? (
            <ConfirmView spot={room.chosen_place} participants={participants} />
          ) : room.status === "confirmed" ? (
            <ErrorState inline title="Couldn't load the confirmation" message="The room is confirmed, but its selected spot hasn't loaded yet." onRetry={() => void retryLoadRoom()} retryLabel="Reload confirmation" />
          ) : room.status === "results" && results.length !== 3 ? (
            <ErrorState
              inline
              title="Couldn't load the three spots"
              message="The saved results are incomplete or unavailable. Reload them or run the search again."
              onRetry={() => room.host_participant_id === ownParticipant.id ? void handleFindSpots() : void retryLoadRoom()}
              retryLabel={room.host_participant_id === ownParticipant.id ? "Find spots again" : "Reload spots"}
            />
          ) : room.status === "results" && results.length === 3 ? (
            <aside className="room-panel glass-card results-panel">
              <div className="panel-heading">
                <div><p className="eyebrow">Top 3 spots</p><h1>Fairest meet-ups</h1></div>
              </div>
              <div className="spot-list">
                {results.map((spot, index) => (
                  <SpotCard
                    key={spot.id}
                    spot={spot}
                    participants={participants}
                    selected={activeSpotId === spot.id}
                    onSelect={() => setSelectedSpotId(spot.id)}
                    canChoose={room.host_participant_id === ownParticipant.id && room.status === "results"}
                    isChosen={room.chosen_place?.id === spot.id || choosingSpotId === spot.id}
                    onChoose={() => void handleChooseSpot(spot.id)}
                    index={index}
                  />
                ))}
              </div>
              {chooseError && <p className="error-message" role="alert">{chooseError}</p>}
              <p className="map-line-note">Dashed lines are straight-line map guides, not road routes. ETAs are estimated road times.</p>
            </aside>
          ) : <aside className="room-panel glass-card live-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">Live room</p><h1>People</h1></div>
              <span className="count-badge"><Users size={15} /> {participants.length} / 10</span>
            </div>
            <ParticipantList participants={participants} />
            {room.status === "searching" || isFinding ? (
              <p className="waiting-message" role="status">Finding the fairest spots...</p>
            ) : room.host_participant_id === ownParticipant.id ? (
              <>
                <button className="primary-button full-button find-spots-button" type="button" onClick={handleFindSpots} disabled={isFinding}>
                  {isFinding ? "Finding fairest spots..." : "Find meet-up spots"}
                </button>
                {findError && <p className="error-message" role="alert">{findError}</p>}
              </>
            ) : (
              <p className="waiting-message">Waiting for the host...</p>
            )}
          </aside>}
          <MapView
            participants={participants}
            spots={room.status === "confirmed" && room.chosen_place ? [room.chosen_place] : results}
            selectedSpotId={room.status === "confirmed" ? room.chosen_place?.id : activeSpotId}
            onSpotSelect={setSelectedSpotId}
            isSearching={room.status === "searching" || isFinding}
          />
        </section>
      )}
    </main>
  );
}

function RoomLoadingState() { return <main className="screen-shell"><section className="feedback-state glass-card" role="status"><div className="radar-loader" /><h1>Opening room...</h1></section></main>; }
function ExpiredState() { return <main className="screen-shell"><section className="feedback-state glass-card"><p className="eyebrow">Room unavailable</p><h1>This room expired or was deleted</h1><Link className="primary-button full-button" href="/">Go home</Link></section></main>; }
function RoomFullState() { return <main className="screen-shell"><section className="feedback-state glass-card"><p className="eyebrow">Room is full</p><h1>10 people have already joined</h1><Link className="primary-button full-button" href="/">Go home</Link></section></main>; }
function LocationMessage({ title, action }: { title: string; action: () => void }) { return <div className="location-denied" role="alert"><strong>{title}</strong><p>Enter an address or try location again.</p><button className="text-button" onClick={action}>Enter an address</button></div>; }
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") return error.message;
  return fallback;
}
