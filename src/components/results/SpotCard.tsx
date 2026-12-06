"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Participant, SpotResult } from "@/types";
import { cardSpring, cardStaggerSeconds } from "@/components/motion/motion-settings";
import { EtaRow } from "./EtaRow";
import { FairnessRing } from "./FairnessRing";

export function SpotCard({ spot, participants, selected, onSelect, canChoose, isChosen, onChoose, index }: {
  spot: SpotResult;
  participants: Participant[];
  selected: boolean;
  onSelect: () => void;
  canChoose: boolean;
  isChosen: boolean;
  onChoose: () => void;
  index: number;
}) {
  const reducedMotion = useReducedMotion();
  const colors = new Map(participants.map((participant) => [participant.id, participant.color]));

  return (
    <motion.article
      className={`spot-card glass-card${selected ? " selected" : ""}`}
      initial={reducedMotion === false ? { opacity: 0, y: 16 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={reducedMotion === false ? { type: "spring", ...cardSpring, delay: index * cardStaggerSeconds } : { duration: 0 }}
    >
      <div className="spot-main">
        <span className="spot-number" aria-label={`Rank ${spot.rank}`}>{spot.rank}</span>
        <div>
          {spot.rank === 1 && <span className="spot-tag">Fairest</span>}
          <h2>{spot.name}</h2>
          {spot.address && <p>{spot.address}</p>}
        </div>
        <FairnessRing score={spot.fairness_score} />
      </div>
      <div className="eta-list" aria-label={`Estimated trips to ${spot.name}`}>
        {spot.per_person.map((trip) => (
          <EtaRow key={trip.participantId} trip={trip} color={colors.get(trip.participantId) ?? "var(--primary)"} />
        ))}
      </div>
      <p className="estimated-label">Estimated road times · no live traffic</p>
      <button className="secondary-button spot-select-button" type="button" onClick={onSelect} aria-pressed={selected}>
        {selected ? "Showing map lines" : "Show on map"}
      </button>
      {canChoose && (
        <button className="primary-button full-button choose-spot-button" type="button" onClick={onChoose} disabled={isChosen}>
          {isChosen ? "Chosen spot" : "Choose this spot"}
        </button>
      )}
    </motion.article>
  );
}
