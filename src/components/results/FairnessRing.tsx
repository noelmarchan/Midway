"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { scoreRingSeconds } from "@/components/motion/motion-settings";

const radius = 25;
const circumference = 2 * Math.PI * radius;

export function FairnessRing({ score }: { score: number }) {
  const reducedMotion = useReducedMotion();
  const progress = useMotionValue(0);
  const strokeOffset = useTransform(progress, (value) => circumference * (1 - value / 100));
  const displayedScore = useTransform(progress, (value) => Math.round(value));

  useEffect(() => {
    if (reducedMotion === null) return;
    if (reducedMotion) {
      progress.set(score);
      return;
    }

    const controls = animate(progress, score, { duration: scoreRingSeconds, ease: "easeOut" });
    return controls.stop;
  }, [progress, reducedMotion, score]);

  return (
    <div className="fairness-ring" aria-label={`Fairness score ${score} out of 100`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle className="fairness-ring-track" cx="32" cy="32" r={radius} />
        <motion.circle
          className="fairness-ring-progress"
          cx="32"
          cy="32"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={strokeOffset}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <motion.strong>{displayedScore}</motion.strong>
      <span>FAIR</span>
    </div>
  );
}
