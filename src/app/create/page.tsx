"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Copy, MapPin, Share2, Users } from "lucide-react";
import { useRealtimeRoom } from "@/hooks/useRealtimeRoom";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { createInviteToken, createShortCode } from "@/lib/room/token";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ParticipantList } from "@/components/room/ParticipantList";
import { getSessionLocation } from "@/lib/location/session";

type CreatedRoom = {
  id: string;
  name: string;
  inviteToken: string;
  shortCode: string;
  locationShared: boolean;
};

export default function CreateRoomPage() {
  const [roomName, setRoomName] = useState("");
  const [room, setRoom] = useState<CreatedRoom | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const liveRoom = useRealtimeRoom(room?.inviteToken ?? "");

  const inviteUrl =
    room && typeof window !== "undefined"
      ? `${window.location.origin}/room/${room.inviteToken}`
      : "";

  async function createRoom() {
    const name = roomName.trim();
    if (!name) {
      setError("Enter a meet-up name.");
      return;
    }

    setIsCreating(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { data: authData, error: authError } =
        await supabase.auth.signInAnonymously();
      if (authError || !authData.user) {
        throw authError ?? new Error("Anonymous sign-in failed.");
      }

      const inviteToken = createInviteToken();
      const shortCode = createShortCode();
      const roomId = crypto.randomUUID();
      const participantId = crypto.randomUUID();
      const sharedLocation = getSessionLocation();

      const { error: roomError } = await supabase.from("rooms").insert({
        id: roomId,
        name,
        host_participant_id: participantId,
        invite_token: inviteToken,
        short_code: shortCode,
        status: "open",
      });

      if (roomError) {
        throw roomError ?? new Error("Could not create the room.");
      }

      const { error: participantError } = await supabase
        .from("participants")
        .insert({
          id: participantId,
          room_id: roomId,
          first_name: "Host",
          color: "#14B8A6",
          status: sharedLocation ? "location_shared" : "joined",
          latitude: sharedLocation?.latitude ?? null,
          longitude: sharedLocation?.longitude ?? null,
          location_source: sharedLocation ? "gps" : null,
          auth_user_id: authData.user.id,
        });

      if (participantError) {
        throw participantError ?? new Error("Could not add the host.");
      }

      localStorage.setItem(`midway-participant-${roomId}`, participantId);
      setRoom({
        id: roomId,
        name,
        inviteToken,
        shortCode,
        locationShared: Boolean(sharedLocation),
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not create the room.",
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function copyInvite() {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function shareInvite() {
    if (!room) return;

    if (navigator.share) {
      await navigator.share({
        title: room.name,
        text: `Join ${room.name} with code ${room.shortCode}`,
        url: inviteUrl,
      });
      return;
    }

    await copyInvite();
  }

  return (
    <main className="screen-shell">
      <header className="screen-header">
        <Link className="icon-button" href="/" aria-label="Back home">
          <ArrowLeft size={20} />
        </Link>
        <div className="brand-mark compact" aria-hidden="true">
          <MapPin size={16} />
        </div>
        <span>Midway</span>
        <ThemeToggle />
      </header>

      <section className="create-layout">
        <div className="create-form glass-card">
          <p className="eyebrow">New meet-up</p>
          <h1>Create your room</h1>

          <label htmlFor="room-name">Meet-up name</label>
          <input
            id="room-name"
            value={roomName}
            onChange={(event) => setRoomName(event.target.value)}
            placeholder="Friday dinner"
            disabled={Boolean(room) || isCreating}
          />

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          {!room ? (
            <button
              className="primary-button full-button create-button"
              onClick={createRoom}
              disabled={isCreating || !roomName.trim()}
            >
              {isCreating ? "Creating room..." : "Create room"}
            </button>
          ) : (
            <div className="invite-block">
              <span>Invite link</span>
              <div className="invite-link">
                <code>{inviteUrl}</code>
                <button
                  className="icon-button"
                  aria-label="Copy invite link"
                  onClick={copyInvite}
                >
                  <Copy size={18} />
                </button>
              </div>
              {copied && (
                <p className="copy-status" role="status">
                  Invite link copied
                </p>
              )}
              <div className="short-code">
                <span>Short code</span>
                <strong>{room.shortCode}</strong>
              </div>
              <button
                className="secondary-button full-button"
                onClick={shareInvite}
              >
                <Share2 size={18} /> Share invite
              </button>
              <Link
                className="primary-button full-button"
                href={`/room/${room.inviteToken}`}
              >
                Open live room
              </Link>
            </div>
          )}
        </div>

        <aside className="joined-panel glass-card">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Live room</p>
              <h2>People joined</h2>
            </div>
            <span className="count-badge">
              <Users size={15} /> {room ? liveRoom.participants.length : 0} / 10
            </span>
          </div>
          {room ? (
            liveRoom.loadState === "expired" ? (
              <p className="error-message" role="status">
                This room closed after it was inactive.
              </p>
            ) : liveRoom.loadError ? (
              <p className="error-message" role="alert">
                {liveRoom.loadError}
              </p>
            ) : (
              <ParticipantList participants={liveRoom.participants} />
            )
          ) : (
            <div className="empty-state">
              <Users size={28} />
              <p>Create the room to see joined people.</p>
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}
