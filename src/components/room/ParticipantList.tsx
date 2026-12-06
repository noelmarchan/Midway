"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Participant } from "@/types";

export function ParticipantList({ participants }: { participants: Participant[] }) {
  const reducedMotion = useReducedMotion();
  if (participants.length === 0) {
    return <div className="empty-state"><p>No people have joined yet.</p></div>;
  }

  return (
    <div className="participant-list">
      {participants.map((participant, index) => (
        <motion.div
          className="participant-row"
          key={participant.id}
          initial={reducedMotion === false ? { opacity: 0, x: 16 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={reducedMotion === false ? { duration: 0.25, delay: index * 0.08 } : { duration: 0 }}
        >
          <div className="avatar" style={{ background: participant.color }}>
            {participant.first_name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <strong>{participant.first_name}</strong>
            <span>{participant.status === "location_shared" ? "Location shared" : "Joined"}</span>
          </div>
          <span className="status-chip">
            {participant.status === "location_shared" ? "Location shared" : participant.status === "waiting" ? "Waiting" : "Joined"}
          </span>
        </motion.div>
      ))}
    </div>
  );
}
