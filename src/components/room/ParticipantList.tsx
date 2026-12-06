import type { Participant } from "@/types";

export function ParticipantList({ participants }: { participants: Participant[] }) {
  if (participants.length === 0) {
    return <div className="empty-state"><p>No people have joined yet.</p></div>;
  }

  return (
    <div className="participant-list">
      {participants.map((participant) => (
        <div className="participant-row" key={participant.id}>
          <div className="avatar" style={{ background: participant.color }}>
            {participant.first_name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <strong>{participant.first_name}</strong>
            <span>{participant.status === "location_shared" ? "Location shared" : "Joined"}</span>
          </div>
          <span className="status-chip">{participant.status === "location_shared" ? "Shared" : "Joined"}</span>
        </div>
      ))}
    </div>
  );
}
