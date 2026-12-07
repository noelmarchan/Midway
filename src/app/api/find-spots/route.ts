import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { findPlaceCandidates } from "@/lib/openstreetmap/places";
import { getRouteEstimates } from "@/lib/openstreetmap/routes";
import { MapProviderError } from "@/lib/openstreetmap/provider-error";
import { calculateFairnessScore, rankCandidates } from "@/lib/fairness/score";
import {
  calculateLeaveBy,
  getEstimatedTrafficLabel,
  getLongTripWarning,
} from "@/lib/fairness/traffic";

export const maxDuration = 60;

function distanceInMeters(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number,
) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = radians(latitudeB - latitudeA);
  const deltaLongitude = radians(longitudeB - longitudeA);
  const haversine =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(radians(latitudeA)) *
      Math.cos(radians(latitudeB)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return (
    6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

export async function POST(request: NextRequest) {
  let restoreRoomStatus: (() => Promise<void>) | null = null;

  async function restoreStatus() {
    if (!restoreRoomStatus) return;
    const restore = restoreRoomStatus;
    restoreRoomStatus = null;
    await restore();
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      roomId?: string;
    };
    const roomId = body.roomId;
    if (!roomId)
      return NextResponse.json(
        { error: "Room ID is required." },
        { status: 400 },
      );

    const accessToken = request.headers
      .get("authorization")
      ?.replace(/^Bearer\s+/i, "");
    if (!accessToken)
      return NextResponse.json(
        { error: "No bearer access token was provided." },
        { status: 401 },
      );

    const supabase = createSupabaseServerClient(accessToken);
    const { data: authData, error: authError } =
      await supabase.auth.getUser(accessToken);
    if (authError || !authData.user) {
      const authUnavailable = authError?.name === "AuthRetryableFetchError";
      return NextResponse.json(
        {
          error: authUnavailable
            ? "Could not reach Supabase Auth from the server."
            : "Unauthorized.",
          reason:
            authError?.message ??
            "Supabase did not return a user for this token.",
          code: authError?.code ?? null,
        },
        { status: authUnavailable ? 503 : 401 },
      );
    }

    const { data: room, error: roomError } = await supabase
      .from("rooms")
      .select("id,name,status,host_participant_id")
      .eq("id", roomId)
      .maybeSingle();
    if (roomError || !room)
      return NextResponse.json({ error: "Room not found." }, { status: 404 });

    const { data: host, error: hostError } = await supabase
      .from("participants")
      .select("id,auth_user_id")
      .eq("id", room.host_participant_id)
      .maybeSingle();
    if (hostError || host?.auth_user_id !== authData.user.id) {
      return NextResponse.json(
        { error: "Only the host can find meet-up spots." },
        { status: 403 },
      );
    }

    const { data: existingResults } = await supabase
      .from("results")
      .select("*")
      .eq("room_id", roomId)
      .order("rank", { ascending: true });
    if (existingResults?.length === 3 && room.status === "results") {
      return NextResponse.json({ results: existingResults, cached: true });
    }

    const { data: participants, error: participantsError } = await supabase
      .from("participants")
      .select("id,first_name,latitude,longitude")
      .eq("room_id", roomId)
      .not("latitude", "is", null)
      .not("longitude", "is", null);
    if (participantsError)
      return NextResponse.json(
        { error: "Could not load participants." },
        { status: 500 },
      );

    const located = (participants ?? []).filter(
      (participant) =>
        participant.latitude !== null && participant.longitude !== null,
    );
    if (located.length < 2)
      return NextResponse.json(
        { error: "At least two participants need a shared location." },
        { status: 400 },
      );

    const previousStatus = room.status === "searching" ? "open" : room.status;
    const { error: searchingError } = await supabase
      .from("rooms")
      .update({ status: "searching" })
      .eq("id", roomId);
    if (searchingError)
      return NextResponse.json(
        { error: "Could not start the meet-up search." },
        { status: 500 },
      );
    restoreRoomStatus = async () => {
      await supabase
        .from("rooms")
        .update({ status: previousStatus })
        .eq("id", roomId);
    };

    const latitude =
      located.reduce((sum, participant) => sum + participant.latitude!, 0) /
      located.length;
    const longitude =
      located.reduce((sum, participant) => sum + participant.longitude!, 0) /
      located.length;

    const furthestParticipantFromCenter = Math.max(
      ...located.map((participant) =>
        distanceInMeters(
          latitude,
          longitude,
          participant.latitude!,
          participant.longitude!,
        ),
      ),
    );
    const maxSearchRadiusMeters = Math.min(
      30_000,
      Math.max(12_000, Math.ceil(furthestParticipantFromCenter / 1000) * 1000),
    );
    const searchRadii = [...new Set([3000, 6000, maxSearchRadiusMeters])];

    let candidates = [] as Awaited<ReturnType<typeof findPlaceCandidates>>;
    for (const radiusMeters of searchRadii) {
      candidates = await findPlaceCandidates(latitude, longitude, radiusMeters);
      if (candidates.length >= 10) break;
    }
    if (candidates.length < 3) {
      await restoreStatus();
      return NextResponse.json(
        {
          error: "No spots found.",
          warning: "No suitable spots were found near this location.",
        },
        { status: 404 },
      );
    }

    const routePoints = located.map((participant) => ({
      id: participant.id,
      latitude: participant.latitude!,
      longitude: participant.longitude!,
    }));
    const estimates = await getRouteEstimates(routePoints, candidates);

    const scored = candidates
      .map((candidate) => {
        const trips = estimates
          .filter((estimate) => estimate.placeId === candidate.placeId)
          .map((estimate) => ({
            participantId: estimate.participantId,
            minutes: estimate.minutes,
            distanceMeters: estimate.distanceMeters,
          }));
        return { ...candidate, trips, score: calculateFairnessScore(trips) };
      })
      .filter((candidate) => candidate.trips.length === located.length);

    const top = rankCandidates(scored).slice(0, 3);
    if (top.length !== 3) {
      await restoreStatus();
      return NextResponse.json(
        { error: "No complete route results were found." },
        { status: 404 },
      );
    }

    const namesByParticipantId = new Map(
      located.map((participant) => [participant.id, participant.first_name]),
    );
    const warning = getLongTripWarning(namesByParticipantId, top);

    const { error: deleteError } = await supabase
      .from("results")
      .delete()
      .eq("room_id", roomId);
    if (deleteError) {
      await restoreStatus();
      return NextResponse.json(
        { error: "Could not replace saved results." },
        { status: 500 },
      );
    }
    const rows = top.map((candidate, index) => {
      const perPerson = candidate.trips.map((trip) => ({
        participantId: trip.participantId,
        name: namesByParticipantId.get(trip.participantId),
        etaMinutes: trip.minutes,
        distanceMeters: trip.distanceMeters,
        leaveBy: calculateLeaveBy(trip.minutes),
        trafficLabel: getEstimatedTrafficLabel(),
      }));

      return {
        room_id: roomId,
        rank: index + 1,
        place_id: candidate.placeId,
        name: candidate.name,
        address: candidate.address,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        fairness_score: candidate.score,
        per_person: perPerson,
        traffic_level: "Estimated",
      };
    });

    const { error: insertError } = await supabase.from("results").insert(rows);
    if (insertError) {
      await restoreStatus();
      return NextResponse.json(
        { error: "Could not save the results." },
        { status: 500 },
      );
    }

    const { error: resultsStatusError } = await supabase
      .from("rooms")
      .update({ status: "results" })
      .eq("id", roomId);
    if (resultsStatusError) {
      await restoreStatus();
      return NextResponse.json(
        { error: "Could not publish the meet-up results." },
        { status: 500 },
      );
    }
    restoreRoomStatus = null;

    const { data: savedResults } = await supabase
      .from("results")
      .select("*")
      .eq("room_id", roomId)
      .order("rank", { ascending: true });

    return NextResponse.json({
      results: savedResults ?? rows,
      warning,
      cached: false,
    });
  } catch (error) {
    try {
      await restoreStatus();
    } catch {
      // Keep the failed search response useful even if the rollback request also fails.
    }
    return NextResponse.json(
      {
        error:
          error instanceof MapProviderError
            ? error.message
            : "The meet-up search failed unexpectedly. Please try again.",
      },
      { status: 502 },
    );
  }
}
