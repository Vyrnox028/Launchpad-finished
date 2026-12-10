import React from 'react';
import { motion } from 'motion/react';

interface MatchRingProps {
  score: number;
  size?: number;
  reducedMotion?: boolean;
}

export const MatchRing: React.FC<MatchRingProps> = ({ score, size = 48, reducedMotion = false }) => {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const strokeColor =
    score >= 82 ? '#2DD4BF' : score >= 65 ? '#22D3EE' : '#FACC15';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${score}% profile match`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-900/10 dark:text-white/10"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={reducedMotion ? { strokeDashoffset: offset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: reducedMotion ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span className="absolute font-mono-tabular text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
        {score}%
      </span>
    </div>
  );
};
