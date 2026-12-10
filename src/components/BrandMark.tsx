import React from 'react';

export type BrandMarkVariant = 'badge' | 'icon' | 'monochrome' | 'animated';

interface BrandMarkProps {
  size?: number;
  showWordmark?: boolean;
  variant?: BrandMarkVariant;
  className?: string;
  subtitle?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 32,
  showWordmark = true,
  variant = 'badge',
  className = '',
  subtitle,
}) => {
  const isMonochrome = variant === 'monochrome';
  const isAnimated = variant === 'animated';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${isAnimated ? 'group' : ''}`}
      >
        <defs>
          {/* Badge Background Gradient */}
          <linearGradient id="lp3-bg-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="45%" stopColor="#7C3AED" />
            <stop offset="80%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>

          {/* Border Glow Gradient */}
          <linearGradient id="lp3-border-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.4" />
          </linearGradient>

          {/* Rocket Fuselage Gradient */}
          <linearGradient id="lp3-rocket-body" x1="22" y1="12" x2="36" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>

          {/* Flame Trail L Gradient */}
          <linearGradient id="lp3-flame-L" x1="16" y1="26" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="25%" stopColor="#F97316" />
            <stop offset="70%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>

          {/* Flame Core Inner Gradient */}
          <linearGradient id="lp3-flame-core" x1="17" y1="28" x2="33" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>

        {/* 1. Rounded Gradient Badge */}
        {variant !== 'icon' && (
          <>
            <rect
              width="48"
              height="48"
              rx="13"
              fill={isMonochrome ? 'currentColor' : 'url(#lp3-bg-grad)'}
              fillOpacity={isMonochrome ? 0.15 : 1}
            />
            <rect
              x="0.75"
              y="0.75"
              width="46.5"
              height="46.5"
              rx="12.25"
              stroke={isMonochrome ? 'currentColor' : 'url(#lp3-border-grad)'}
              strokeWidth="1.5"
              strokeOpacity={isMonochrome ? 0.3 : 0.6}
            />
          </>
        )}

        {/* 2. Flame Trail forming the bold letter 'L' */}
        {/* The flame starts at the rocket thruster (19, 25), sweeps straight DOWN to (19, 37.5), curves, and extends RIGHT to (35, 37.5) */}
        <path
          d="M 19 25 
             L 19 35 
             C 19 37.5 21 38.5 23.5 38.5 
             L 34.5 38.5 
             C 36 38.5 36.5 37 35.5 36 
             L 25 36 
             C 22.5 36 21.5 34.5 21.5 32 
             L 21.5 25 
             Z"
          fill={isMonochrome ? 'currentColor' : 'url(#lp3-flame-L)'}
          className={isAnimated ? 'animate-pulse' : ''}
        />
        {/* Core highlight inside the 'L' trail */}
        <path
          d="M 19.5 26.5 
             L 19.5 35 
             C 19.5 36.5 20.8 37.5 22.5 37.5 
             L 33 37.5 
             C 33.8 37.5 33.8 36.8 33 36.8 
             L 23 36.8 
             C 21.2 36.8 20.5 35.5 20.5 33.5 
             L 20.5 26.5 
             Z"
          fill={isMonochrome ? 'currentColor' : 'url(#lp3-flame-core)'}
          opacity={isMonochrome ? 0.5 : 0.9}
        />

        {/* Flickering booster spark */}
        <circle
          cx="19.5"
          cy="26"
          r="2.2"
          fill={isMonochrome ? 'currentColor' : '#FEF08A'}
          className={isAnimated ? 'animate-ping' : ''}
          style={{ animationDuration: '1.2s' }}
        />

        {/* 3. Rocket Body angled ascending at ~45° towards top right */}
        {/* Left Fin */}
        <path
          d="M 17 26 L 14 30 C 13.5 30.8 14.5 31.5 15.2 31 L 20 28 Z"
          fill={isMonochrome ? 'currentColor' : '#F43F5E'}
          opacity={isMonochrome ? 0.7 : 1}
        />
        {/* Right Fin */}
        <path
          d="M 27 17 L 31 14 C 31.8 13.5 32.5 14.5 32 15.2 L 29 20 Z"
          fill={isMonochrome ? 'currentColor' : '#0284C7'}
          opacity={isMonochrome ? 0.7 : 1}
        />

        {/* Main Fuselage */}
        <path
          d="M 36.5 11.5 
             C 36.5 11.5 31 12 25.5 17.5 
             C 23.5 19.5 21.8 22 20.5 24.5 
             L 23.5 27.5 
             C 26 26.2 28.5 24.5 30.5 22.5 
             C 36 17 36.5 11.5 36.5 11.5 Z"
          fill={isMonochrome ? 'currentColor' : 'url(#lp3-rocket-body)'}
        />

        {/* Nose Cone Tip Highlight */}
        <path
          d="M 36.5 11.5 C 36.5 11.5 34.5 12 32.5 14 L 34 15.5 C 36 13.5 36.5 11.5 36.5 11.5 Z"
          fill={isMonochrome ? 'currentColor' : '#38BDF8'}
        />

        {/* Porthole Window */}
        <circle cx="28.5" cy="19.5" r="3" fill="#0F172A" />
        <circle cx="28.5" cy="19.5" r="2" fill={isMonochrome ? 'currentColor' : '#38BDF8'} />
        <circle cx="27.8" cy="18.8" r="0.7" fill="#FFFFFF" />

        {/* Distant sparkle stars */}
        <path
          d="M 38 27 L 38.6 28.4 L 40 29 L 38.6 29.6 L 38 31 L 37.4 29.6 L 36 29 L 37.4 28.4 Z"
          fill={isMonochrome ? 'currentColor' : '#FEF08A'}
          opacity="0.85"
        />
        <path
          d="M 12 15 L 12.5 16.2 L 13.7 16.7 L 12.5 17.2 L 12 18.4 L 11.5 17.2 L 10.3 16.7 L 11.5 16.2 Z"
          fill={isMonochrome ? 'currentColor' : '#67E8F9'}
          opacity="0.75"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Launchpad
            </span>
            <span className="aurora-cta-bg rounded-md px-1.5 py-0.2 text-[10px] font-mono-tabular font-extrabold text-white uppercase tracking-wider">
              3.0
            </span>
          </div>
          {subtitle && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium tracking-tight">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </span>
  );
};
