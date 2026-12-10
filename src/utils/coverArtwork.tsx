import React from 'react';
import { CATEGORY_MAP } from '../data/categories';
import { InterestCategory } from '../types/launchpad';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates a deterministic, unique multi-stop gradient per opportunity ID
 * blended with its category signature palette.
 */
export function getOpportunityCoverGradient(id: string, category: InterestCategory): string {
  const cat = CATEGORY_MAP[category];
  const hash = hashString(id);
  const angle = 110 + (hash % 65);
  const shiftHue = (hash % 32) - 16;
  const thirdHue = (hash % 360);
  return `linear-gradient(${angle}deg, ${cat.gradientFrom} 0%, ${cat.gradientTo} 58%, hsl(${thirdHue}deg 72% ${52 + (shiftHue % 8)}%) 100%)`;
}

/**
 * Per-category bespoke SVG cover illustration overlay.
 */
export const CategoryCoverIllustration: React.FC<{
  category: InterestCategory;
  seedId: string;
}> = ({ category, seedId }) => {
  const hash = hashString(seedId);
  const offsetX = (hash % 40) - 20;

  switch (category) {
    case 'Tech':
    case 'Gaming':
      return (
        <svg
          className="absolute inset-0 h-full w-full opacity-25 mix-blend-overlay"
          viewBox="0 0 360 150"
          fill="none"
          aria-hidden="true"
        >
          <path
            d={`M${40 + offsetX} 130 L110 70 L185 70 L245 25 L330 25`}
            stroke="white"
            strokeWidth="1.8"
          />
          <circle cx={110} cy={70} r="4.5" fill="white" />
          <circle cx={245} cy={25} r="5.5" fill="white" />
          <rect x="260" y="70" width="68" height="44" rx="10" stroke="white" strokeWidth="1.4" strokeDasharray="4 4" />
        </svg>
      );
    case 'Design':
    case 'Art':
    case 'Photography':
      return (
        <svg
          className="absolute inset-0 h-full w-full opacity-28 mix-blend-overlay"
          viewBox="0 0 360 150"
          fill="none"
          aria-hidden="true"
        >
          <circle cx={275 + offsetX} cy={38} r="56" stroke="white" strokeWidth="1.5" />
          <circle cx={245 + offsetX} cy={62} r="36" stroke="white" strokeWidth="1.2" strokeDasharray="5 4" />
          <path d="M-10 120 C 80 35, 190 135, 350 40" stroke="white" strokeWidth="1.6" />
        </svg>
      );
    case 'Music':
      return (
        <svg
          className="absolute inset-0 h-full w-full opacity-28 mix-blend-overlay"
          viewBox="0 0 360 150"
          fill="none"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const h = 24 + ((hash + i * 19) % 58);
            return (
              <rect
                key={i}
                x={205 + i * 18}
                y={85 - h / 2}
                width="8"
                height={h}
                rx="4"
                fill="white"
              />
            );
          })}
          <path d="M10 105 Q 95 45 185 95" stroke="white" strokeWidth="1.5" />
        </svg>
      );
    case 'Science':
      return (
        <svg
          className="absolute inset-0 h-full w-full opacity-25 mix-blend-overlay"
          viewBox="0 0 360 150"
          fill="none"
          aria-hidden="true"
        >
          <ellipse cx="268" cy="56" rx="74" ry="26" transform="rotate(-24 268 56)" stroke="white" strokeWidth="1.4" />
          <ellipse cx="268" cy="56" rx="74" ry="26" transform="rotate(28 268 56)" stroke="white" strokeWidth="1.4" />
          <circle cx="268" cy="56" r="7" fill="white" />
        </svg>
      );
    default:
      return (
        <svg
          className="absolute inset-0 h-full w-full opacity-25 mix-blend-overlay"
          viewBox="0 0 360 150"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="280" cy="30" r="72" stroke="white" strokeWidth="1.5" />
          <circle cx="280" cy="30" r="44" stroke="white" strokeWidth="1" strokeDasharray="4 4" />
          <path d="M-20 120 Q 100 42 230 112 T 370 55" stroke="white" strokeWidth="1.5" />
        </svg>
      );
  }
};
