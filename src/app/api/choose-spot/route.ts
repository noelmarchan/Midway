import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as { roomId?: string; resultId?: string };
  if (!body.roomId || !body.resultId) {
    return NextResponse.json({ error: "Room ID and spot ID are required." }, { status: 400 });
  }

  const accessToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!accessToken) return NextResponse.json({ error: "No bearer access token was provided." }, { status: 401 });

  const supabase = createSupabaseServerClient(accessToken);
  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError || !authData.user) {
    const authUnavailable = authError?.name === "AuthRetryableFetchError";
    return NextResponse.json({
      error: authUnavailable ? "Could not reach Supabase Auth from the server." : "Unauthorized.",
      reason: authError?.message ?? "Supabase did not return a user for this token.",
      code: authError?.code ?? null,
    }, { status: authUnavailable ? 503 : 401 });
  }

  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id,status,host_participant_id")
    .eq("id", body.roomId)
    .maybeSingle();
  if (roomError || !room) return NextResponse.json({ error: "Room not found." }, { status: 404 });

  const { data: host, error: hostError } = await supabase
    .from("participants")
    .select("auth_user_id")
    .eq("id", room.host_participant_id)
    .maybeSingle();
  if (hostError || host?.auth_user_id !== authData.user.id) {
    return NextResponse.json({ error: "Only the host can choose a spot." }, { status: 403 });
  }

  if (room.status !== "results") {
    return NextResponse.json({ error: "This room has no results to choose from." }, { status: 409 });
  }

  const { data: result, error: resultError } = await supabase
    .from("results")
    .select("*")
    .eq("id", body.resultId)
    .eq("room_id", body.roomId)
    .maybeSingle();
  if (resultError || !result) return NextResponse.json({ error: "Spot not found in this room." }, { status: 404 });

  const { error: updateError } = await supabase
    .from("rooms")
    .update({ status: "confirmed", chosen_place: result })
    .eq("id", body.roomId);
  if (updateError) return NextResponse.json({ error: "Could not confirm this spot." }, { status: 500 });

  return NextResponse.json({ chosenPlace: result });
}
