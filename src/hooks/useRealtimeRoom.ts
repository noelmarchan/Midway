import { useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Participant, Room, SpotResult } from "@/types";

export type RoomLoadState = "loading" | "ready" | "full" | "expired" | "error";

export function useRealtimeRoom(lookup: string) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [results, setResults] = useState<SpotResult[]>([]);
  const [ownParticipant, setOwnParticipant] = useState<Participant | null>(null);
  const [loadState, setLoadState] = useState<RoomLoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadRoom = useCallback(async () => {
    try {
    const { data: rooms, error } = await supabase.rpc("lookup_room", { p_lookup: lookup });
    if (error) {
      setLoadError("We couldn't connect to this room. Check your connection and try again.");
      setLoadState("error");
      return;
    }
    if (!rooms?.length) {
      setLoadError(null);
      setLoadState("expired");
      return;
    }

    const found = rooms[0] as Room;

    const { data: members, error: membersError } = await supabase
      .from("participants")
      .select("*")
      .eq("room_id", found.id)
      .order("joined_at", { ascending: true });

    if (membersError) {
      setLoadError("We couldn't load the people in this room. Check your connection and try again.");
      setLoadState("error");
      return;
    }

    setParticipants((members ?? []) as Participant[]);
    const localParticipantId = localStorage.getItem(`midway-participant-${found.id}`);
    const localParticipant = (members ?? []).find((member) => member.id === localParticipantId) as Participant | undefined;
    setOwnParticipant(localParticipant ?? null);

    const { data: roomResults, error: resultsError } = await supabase.from("results").select("*").eq("room_id", found.id).order("rank", { ascending: true });
    if (resultsError && localParticipant) {
      setLoadError("We couldn't load the meet-up spots. Check your connection and try again.");
      setLoadState("error");
      return;
    }
    setResults((roomResults ?? []) as SpotResult[]);

    const { data: roomDetails, error: roomDetailsError } = await supabase.from("rooms").select("chosen_place").eq("id", found.id).maybeSingle();
    if (roomDetailsError && localParticipant) {
      setLoadError("We couldn't load this room's latest update. Check your connection and try again.");
      setLoadState("error");
      return;
    }
    setRoom({ ...found, chosen_place: (roomDetails?.chosen_place as SpotResult | null | undefined) ?? null });

    setLoadError(null);
    setLoadState(found.status === "expired" || found.expires_at <= new Date().toISOString() ? "expired" : "ready");
    } catch {
      setLoadError("We couldn't reach the room service. Check your connection and try again.");
      setLoadState("error");
    }
  }, [lookup, supabase]);

  async function joinRoom(
    firstName: string,
    location?: { latitude: number; longitude: number; source: "gps" | "address" },
  ): Promise<Participant | null> {
    if (!room) return null;

    const { data: authData } = await supabase.auth.getSession();
    let userId = authData.session?.user.id;

    if (!userId) {
      const { data: anonymous, error: signInError } = await supabase.auth.signInAnonymously();
      if (signInError) throw signInError;
      userId = anonymous.user?.id;
    }

    if (!userId) throw new Error("Could not create an anonymous participant.");

    const { data: existing } = await supabase
      .from("participants")
      .select("*")
      .eq("room_id", room.id)
      .eq("auth_user_id", userId)
      .maybeSingle();

    if (existing) {
      let participant = existing as Participant;
      if (location) participant = await updateLocation(location.latitude, location.longitude, location.source, participant);
      localStorage.setItem(`midway-participant-${room.id}`, participant.id);
      setOwnParticipant(participant);
      return participant;
    }

    if (participants.length >= 10) {
      setLoadState("full");
      return null;
    }

    const colors = ["#14B8A6", "#F97316", "#A78BFA", "#F472B6", "#38BDF8", "#FACC15", "#4ADE80", "#FB7185", "#60A5FA", "#E879F9"];
    const color = colors[participants.length % colors.length];

    const { data: inserted, error } = await supabase
      .from("participants")
      .insert({
        room_id: room.id,
        first_name: firstName.trim(),
        color,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        location_source: location?.source ?? null,
        status: location ? "location_shared" : "joined",
        auth_user_id: userId,
      })
      .select("*")
      .single();

    if (error || !inserted) throw error ?? new Error("Could not join the room.");

    const participant = inserted as Participant;
    localStorage.setItem(`midway-participant-${room.id}`, participant.id);
    setOwnParticipant(participant);
    return participant;
  }

  async function findSpots() {
    if (!room) throw new Error("Room is not ready.");
    const { data: authData } = await supabase.auth.getSession();
    const accessToken = authData.session?.access_token;
    if (!accessToken) throw new Error("Please join the room again.");

    const response = await fetch("/api/find-spots", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ roomId: room.id }),
    });
    const data = await response.json() as { error?: string; warning?: string };
    if (!response.ok) throw new Error(data.error ?? "Could not find meet-up spots.");
    await loadRoom();
    return data;
  }

  async function chooseSpot(resultId: string) {
    if (!room) throw new Error("Room is not ready.");
    const { data: authData } = await supabase.auth.getSession();
    const accessToken = authData.session?.access_token;
    if (!accessToken) throw new Error("Please join the room again.");

    const response = await fetch("/api/choose-spot", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ roomId: room.id, resultId }),
    });
    const data = await response.json() as { error?: string };
    if (!response.ok) throw new Error(data.error ?? "Could not choose this spot.");
    await loadRoom();
  }

  async function retryLoadRoom() {
    setLoadError(null);
    setLoadState("loading");
    await loadRoom();
  }

  async function updateLocation(latitude: number, longitude: number, source: "gps" | "address" | "pin", participantOverride?: Participant): Promise<Participant> {
    const participant = participantOverride ?? ownParticipant;
    if (!participant) throw new Error("Join the room before sharing your location.");

    const { data, error } = await supabase
      .from("participants")
      .update({ latitude, longitude, location_source: source, status: "location_shared" })
      .eq("id", participant.id)
      .select("*")
      .single();

    if (error || !data) throw error ?? new Error("Could not save your location.");
    const updatedParticipant = data as Participant;
    setOwnParticipant(updatedParticipant);
    return updatedParticipant;
  }

  useEffect(() => {
    queueMicrotask(() => void loadRoom());

    if (!lookup) return;

    const channel = supabase
      .channel(`room-preview-${lookup}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "participants" }, () => {
        void loadRoom();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms" }, () => {
        void loadRoom();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "results" }, () => {
        void loadRoom();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [lookup, loadRoom, supabase]);

  return { room, participants, results, ownParticipant, loadState, loadError, retryLoadRoom, joinRoom, updateLocation, findSpots, chooseSpot };
}
