import React, { useEffect, useState } from 'react';
import { useSettings } from '../context/SettingsContext';

interface TrailSpark {
  id: number;
  x: number;
  y: number;
  size: number;
  hueShift: number;
}

export const RocketCursorTrail: React.FC = () => {
  const { settings } = useSettings();
  const [pos, setPos] = useState<{ x: number; y: number; angle: number } | null>(null);
  const [sparks, setSparks] = useState<TrailSpark[]>([]);

  const enabled =
    settings.appearance.rocketCursorTrail &&
    settings.animations.motionLevel === 'full' &&
    !settings.accessibility.reducedMotion;

  useEffect(() => {
    if (!enabled) {
      setPos(null);
      setSparks([]);
      return;
    }

    let lastX = 0;
    let lastY = 0;
    let lastTime = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const angle = Math.atan2(dy, dx) * (180 / Math.PI) + 45;
      lastX = e.clientX;
      lastY = e.clientY;
      setPos({ x: e.clientX, y: e.clientY, angle });

      if (now - lastTime > 36) {
        lastTime = now;
        const id = now + Math.random();
        setSparks((prev) => [
          ...prev.slice(-10),
          {
            id,
            x: e.clientX + (Math.random() * 8 - 4),
            y: e.clientY + (Math.random() * 8 - 4),
            size: 4 + Math.random() * 4,
            hueShift: Math.random() * 40,
          },
        ]);
        window.setTimeout(() => {
          setSparks((prev) => prev.filter((s) => s.id !== id));
        }, 380);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [enabled]);

  if (!enabled || !pos) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[65] hidden md:block overflow-hidden">
      {sparks.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full opacity-75 animate-ping"
          style={{
            left: s.x,
            top: s.y,
            width: s.size,
            height: s.size,
            background: 'var(--lp-accent)',
          }}
        />
      ))}
      <div
        className="fixed -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
        style={{
          left: pos.x + 14,
          top: pos.y + 14,
          transform: `rotate(${pos.angle}deg)`,
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M14 2C14 2 9.5 3 6.5 6L4 8.5L2 12L6 13.5L10.5 18L12 22L15.5 20L18 17.5C21 14.5 22 10 22 10C20 7.5 16.5 4 14 2Z"
            fill="var(--lp-accent)"
            stroke="white"
            strokeWidth="1.2"
          />
          <circle cx="14" cy="10" r="2" fill="#FACC15" />
        </svg>
      </div>
    </div>
  );
};
