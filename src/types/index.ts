export type RoomStatus = "open" | "searching" | "results" | "confirmed" | "expired";

export type ParticipantStatus = "joined" | "location_shared" | "waiting";

export interface Room {
  id: string;
  name: string;
  host_participant_id: string | null;
  invite_token: string;
  short_code: string;
  status: RoomStatus;
  expires_at: string;
}

export interface Participant {
  id: string;
  room_id: string;
  first_name: string;
  color: string;
  latitude: number | null;
  longitude: number | null;
  location_source: "gps" | "address" | "pin" | null;
  status: ParticipantStatus;
  auth_user_id: string | null;
}
