"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Copy, MapPin, Share2, Users } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { createInviteToken, createShortCode } from "@/lib/room/token";

type CreatedRoom = {
  id: string;
  name: string;
  inviteToken: string;
  shortCode: string;
};

export default function CreateRoomPage() {
  const [roomName, setRoomName] = useState("");
  const [room, setRoom] = useState<CreatedRoom | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const inviteUrl = room && typeof window !== "undefined"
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
      const { data: authData, error: authError } = await supabase.auth.signInAnonymously();
      if (authError || !authData.user) {
        throw authError ?? new Error("Anonymous sign-in failed.");
      }

      const inviteToken = createInviteToken();
      const shortCode = createShortCode();

      const { data: createdRoom, error: roomError } = await supabase
        .from("rooms")
        .insert({ name, invite_token: inviteToken, short_code: shortCode, status: "open" })
        .select("id,name,invite_token,short_code")
        .single();

      if (roomError || !createdRoom) {
        throw roomError ?? new Error("Could not create the room.");
      }

      const { data: participant, error: participantError } = await supabase
        .from("participants")
        .insert({
          room_id: createdRoom.id,
          first_name: "Host",
          color: "#14B8A6",
          status: "joined",
          auth_user_id: authData.user.id,
        })
        .select("id")
        .single();

      if (participantError || !participant) {
        throw participantError ?? new Error("Could not add the host.");
      }

      const { error: hostError } = await supabase
        .from("rooms")
        .update({ host_participant_id: participant.id })
        .eq("id", createdRoom.id);

      if (hostError) {
        throw hostError;
      }

      localStorage.setItem(`midway-participant-${createdRoom.id}`, participant.id);
      setRoom({
        id: createdRoom.id,
        name: createdRoom.name,
        inviteToken: createdRoom.invite_token,
        shortCode: createdRoom.short_code,
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not create the room.");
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
        <div className="brand-mark compact" aria-hidden="true"><MapPin size={16} /></div>
        <span>Midway</span>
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

          {error && <p className="error-message" role="alert">{error}</p>}

          {!room ? (
            <button className="primary-button full-button create-button" onClick={createRoom} disabled={isCreating || !roomName.trim()}>
              {isCreating ? "Creating room..." : "Create room"}
            </button>
          ) : (
            <div className="invite-block">
              <span>Invite link</span>
              <div className="invite-link">
                <code>{inviteUrl}</code>
                <button className="icon-button" aria-label="Copy invite link" onClick={copyInvite}>
                  <Copy size={18} />
                </button>
              </div>
              {copied && <p className="copy-status" role="status">Invite link copied</p>}
              <div className="short-code"><span>Short code</span><strong>{room.shortCode}</strong></div>
              <button className="secondary-button full-button" onClick={shareInvite}><Share2 size={18} /> Share invite</button>
              <Link className="primary-button full-button" href={`/room/${room.inviteToken}`}>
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
            <span className="count-badge"><Users size={15} /> {room ? 1 : 0} / 10</span>
          </div>
          {room ? (
            <div className="participant-list">
              <div className="participant-row">
                <div className="avatar" style={{ background: "var(--participant-1)" }}>HO</div>
                <div><strong>Host</strong><span>Joined</span></div>
                <span className="status-chip">Joined</span>
              </div>
            </div>
          ) : (
            <div className="empty-state"><Users size={28} /><p>Create the room to see joined people.</p></div>
          )}
        </aside>
      </section>
    </main>
  );
}
