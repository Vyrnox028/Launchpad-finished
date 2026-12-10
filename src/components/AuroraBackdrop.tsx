import React, { useEffect, useState } from 'react';
import { useSettings } from '../context/SettingsContext';

const STAR_COORDS = [
  { top: '8%', left: '14%', size: 2, delay: '0s' },
  { top: '12%', left: '42%', size: 2.5, delay: '0.7s' },
  { top: '18%', left: '78%', size: 2, delay: '1.2s' },
  { top: '26%', left: '24%', size: 1.5, delay: '1.8s' },
  { top: '31%', left: '63%', size: 2.5, delay: '0.4s' },
  { top: '38%', left: '88%', size: 2, delay: '2.1s' },
  { top: '46%', left: '10%', size: 2, delay: '1.4s' },
  { top: '54%', left: '49%', size: 1.5, delay: '0.9s' },
  { top: '62%', left: '72%', size: 2.5, delay: '2.6s' },
  { top: '71%', left: '19%', size: 2, delay: '1.1s' },
  { top: '79%', left: '84%', size: 2, delay: '0.3s' },
  { top: '86%', left: '36%', size: 1.5, delay: '2.2s' },
];

export const AuroraBackdrop: React.FC = () => {
  const { settings, resolvedTheme, themeDef } = useSettings();
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const { showStars, showAurora, showGrain, showParallax } = settings.appearance;
  const allowMotion = settings.animations.motionLevel === 'full' && !settings.accessibility.reducedMotion;

  useEffect(() => {
    if (!showParallax || !allowMotion) {
      setParallax({ x: 0, y: 0 });
      return;
    }
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 18;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 14;
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [showParallax, allowMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-300"
      style={{
        background: `linear-gradient(180deg, ${themeDef.canvasBg} 0%, ${themeDef.canvasTo} 100%)`,
      }}
    >
      {/* Grain / coordinate overlay */}
      {showGrain && (
        <div
          className="absolute inset-0 noise-overlay opacity-45 dark:opacity-55"
          style={{
            maskImage: 'radial-gradient(ellipse 90% 70% at 50% 15%, black 30%, transparent 92%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 90% 70% at 50% 15%, black 30%, transparent 92%)',
          }}
        />
      )}

      {/* Neon Grid subtle scanlines */}
      {themeDef.scanlines && <div className="neon-scanlines absolute inset-0 opacity-75" />}

      {/* Twinkling starfield + occasional shooting star */}
      {showStars && themeDef.isDark && (
        <div className="absolute inset-0">
          {STAR_COORDS.map((s, idx) => (
            <span
              key={idx}
              className="animate-star-twinkle absolute rounded-full bg-white"
              style={{
                top: s.top,
                left: s.left,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: s.delay,
              }}
            />
          ))}
          {allowMotion && (
            <span
              className="animate-shooting-star absolute top-[14%] left-[12%] h-[1.5px] w-24 rounded-full"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9), transparent)',
              }}
            />
          )}
        </div>
      )}

      {/* Drifting Aurora Mesh Orbs with optional Parallax */}
      {showAurora && (
        <div
          className="absolute inset-0 transition-transform duration-300 ease-out"
          style={{
            transform: showParallax
              ? `translate3d(${parallax.x}px, ${parallax.y}px, 0)`
              : undefined,
          }}
        >
          <div
            className="animate-orb-a absolute -top-40 left-[6%] h-[440px] w-[620px] rounded-full blur-[130px] opacity-65"
            style={{
              background: `radial-gradient(ellipse at center, var(--lp-glow-a) 0%, transparent 72%)`,
            }}
          />
          <div
            className="animate-orb-b absolute -top-24 right-[4%] h-[400px] w-[540px] rounded-full blur-[130px] opacity-60"
            style={{
              background: `radial-gradient(ellipse at center, var(--lp-glow-b) 0%, transparent 72%)`,
            }}
          />
          <div
            className="animate-orb-a absolute -bottom-36 left-[30%] h-[360px] w-[520px] rounded-full blur-[130px] opacity-55"
            style={{
              background: `radial-gradient(ellipse at center, var(--lp-glow-c) 0%, transparent 72%)`,
            }}
          />
        </div>
      )}

      {/* Top horizon specular line in dark themes */}
      {themeDef.isDark && resolvedTheme !== 'neon-grid' && (
        <div
          className="absolute top-0 left-0 right-0 h-px opacity-50"
          style={{
            background:
              'linear-gradient(90deg, transparent 5%, var(--lp-accent) 35%, var(--lp-accent-2) 65%, transparent 95%)',
          }}
        />
      )}
    </div>
  );
};
