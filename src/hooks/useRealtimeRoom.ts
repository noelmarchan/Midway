import { useCallback, useEffect, useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Participant, Room, SpotResult } from "@/types";

export type RoomLoadState = "loading" | "ready" | "full" | "expired" | "error";

export function useRealtimeRoom(lookup: string) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [results, setResults] = useState<SpotResult[]>([]);
  const [ownParticipant, setOwnParticipant] = useState<Participant | null>(
    null,
  );
  const [loadState, setLoadState] = useState<RoomLoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadRoom = useCallback(async () => {
    try {
      const { data: rooms, error } = await supabase.rpc("lookup_room", {
        p_lookup: lookup,
      });
      if (error) {
        setLoadError(
          "We couldn't connect to this room. Check your connection and try again.",
        );
        setLoadState("error");
        return;
      }
      if (!rooms?.length) {
        setLoadError(null);
        setRoom(null);
        setParticipants([]);
        setResults([]);
        setOwnParticipant(null);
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
        setLoadError(
          "We couldn't load the people in this room. Check your connection and try again.",
        );
        setLoadState("error");
        return;
      }

      setParticipants((members ?? []) as Participant[]);
      const localParticipantId = localStorage.getItem(
        `midway-participant-${found.id}`,
      );
      const localParticipant = (members ?? []).find(
        (member) => member.id === localParticipantId,
      ) as Participant | undefined;
      setOwnParticipant(localParticipant ?? null);

      const { data: roomResults, error: resultsError } = await supabase
        .from("results")
        .select("*")
        .eq("room_id", found.id)
        .order("rank", { ascending: true });
      if (resultsError && localParticipant) {
        setLoadError(
          "We couldn't load the meet-up spots. Check your connection and try again.",
        );
        setLoadState("error");
        return;
      }
      setResults((roomResults ?? []) as SpotResult[]);

      const { data: roomDetails, error: roomDetailsError } = await supabase
        .from("rooms")
        .select("chosen_place")
        .eq("id", found.id)
        .maybeSingle();
      if (roomDetailsError && localParticipant) {
        setLoadError(
          "We couldn't load this room's latest update. Check your connection and try again.",
        );
        setLoadState("error");
        return;
      }
      setRoom({
        ...found,
        chosen_place:
          (roomDetails?.chosen_place as SpotResult | null | undefined) ?? null,
      });

      setLoadError(null);
      setLoadState(
        found.status === "expired" ||
          found.expires_at <= new Date().toISOString()
          ? "expired"
          : "ready",
      );
    } catch {
      setLoadError(
        "We couldn't reach the room service. Check your connection and try again.",
      );
      setLoadState("error");
    }
  }, [lookup, supabase]);

  const activeRoomId = room?.id;
  const activeParticipantId = ownParticipant?.id;
  useEffect(() => {
    if (!activeRoomId || !activeParticipantId) return;

    const touchActivity = async () => {
      try {
        await supabase.rpc("touch_room_activity", {
          p_room_id: activeRoomId,
        });
      } catch {
        // Activity updates are best-effort while the user is online.
      }
    };
    touchActivity();
    const heartbeat = window.setInterval(touchActivity, 5 * 60 * 1000);

    return () => window.clearInterval(heartbeat);
  }, [activeParticipantId, activeRoomId, supabase]);

  async function joinRoom(
    firstName: string,
    location?: {
      latitude: number;
      longitude: number;
      source: "gps" | "address";
    },
  ): Promise<Participant | null> {
    if (!room) return null;

    const { data: authData } = await supabase.auth.getSession();
    let userId = authData.session?.user.id;

    if (!userId) {
      const { data: anonymous, error: signInError } =
        await supabase.auth.signInAnonymously();
      if (signInError) throw signInError;
      userId = anonymous.user?.id;
    }

    if (!userId) throw new Error("Could not create an anonymous participant.");

    const colors = [
      "#14B8A6",
      "#F97316",
      "#A78BFA",
      "#F472B6",
      "#38BDF8",
      "#FACC15",
      "#4ADE80",
      "#FB7185",
      "#60A5FA",
      "#E879F9",
    ];
    const color = colors[participants.length % colors.length];

    const { data: joined, error } = await supabase.rpc("join_room", {
      p_room_id: room.id,
      p_first_name: firstName.trim(),
      p_color: color,
      p_latitude: location?.latitude ?? null,
      p_longitude: location?.longitude ?? null,
      p_location_source: location?.source ?? null,
    });

    if (error) {
      if (error.code === "54000") setLoadState("full");
      throw error;
    }

    const participant = (
      Array.isArray(joined) ? joined[0] : joined
    ) as Participant | null;
    if (!participant) throw new Error("Could not join the room.");

    localStorage.setItem(`midway-participant-${room.id}`, participant.id);
    setOwnParticipant(participant);
    // The initial room preview can be loaded before this guest is a room member,
    // so RLS hides the roster. Reload after the join RPC grants membership.
    await loadRoom();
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
    let data: { error?: string; warning?: string };
    try {
      data = (await response.json()) as { error?: string; warning?: string };
    } catch {
      throw new Error(
        response.ok
          ? "The meet-up search returned an incomplete response. Please try again."
          : `The meet-up search failed (HTTP ${response.status}). Please try again.`,
      );
    }
    if (!response.ok)
      throw new Error(data.error ?? "Could not find meet-up spots.");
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
    const data = (await response.json()) as { error?: string };
    if (!response.ok)
      throw new Error(data.error ?? "Could not choose this spot.");
    await loadRoom();
  }

  async function retryLoadRoom() {
    setLoadError(null);
    setLoadState("loading");
    await loadRoom();
  }

  useEffect(() => {
    if (!lookup) return;

    queueMicrotask(() => void loadRoom());

    const channel = supabase
      .channel(`room-preview-${lookup}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "participants" },
        () => {
          void loadRoom();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rooms" },
        () => {
          void loadRoom();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "results" },
        () => {
          void loadRoom();
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void loadRoom();
      });

    // Keep the roster current if a realtime event is missed or the socket drops.
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadRoom();
    }, 15_000);

    return () => {
      window.clearInterval(refreshInterval);
      void supabase.removeChannel(channel);
    };
  }, [lookup, loadRoom, supabase]);

  return {
    room,
    participants,
    results,
    ownParticipant,
    loadState,
    loadError,
    retryLoadRoom,
    joinRoom,
    findSpots,
    chooseSpot,
  };
}
