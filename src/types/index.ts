export type RoomStatus = "open" | "searching" | "results" | "confirmed" | "expired";

export type ParticipantStatus = "joined" | "location_shared" | "waiting";

export interface Room {
  id: string;
  name: string;
  host_participant_id: string | null;
  invite_token: string;
  short_code: string;
  status: RoomStatus;
  chosen_place: SpotResult | null;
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

export interface SpotTrip {
  participantId: string;
  name: string;
  etaMinutes: number;
  distanceMeters: number;
  leaveBy: string;
  trafficLabel: string;
}

export interface SpotResult {
  id: string;
  room_id: string;
  rank: number;
  place_id: string | null;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  fairness_score: number;
  per_person: SpotTrip[];
  traffic_level: string | null;
}
