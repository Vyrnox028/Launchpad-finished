import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Rocket, Sparkles } from 'lucide-react';
import { useSound } from '../hooks/useSound';

interface AnimatedSplashProps {
  onComplete: () => void;
  forceShow?: boolean;
}

export const AnimatedSplash: React.FC<AnimatedSplashProps> = ({ onComplete, forceShow = false }) => {
  const { play } = useSound();
  const [phase, setPhase] = useState<'drawing' | 'launching' | 'revealed'>('drawing');

  useEffect(() => {
    // If not forced and already seen this session, skip immediately
    if (!forceShow) {
      const seen = sessionStorage.getItem('lp3_splash_seen');
      if (seen === 'true') {
        onComplete();
        return;
      }
    }

    sessionStorage.setItem('lp3_splash_seen', 'true');
    play('whoosh');

    // Progression of animation phases
    const t1 = window.setTimeout(() => {
      setPhase('launching');
      play('rocketLaunch');
    }, 900);

    const t2 = window.setTimeout(() => {
      setPhase('revealed');
      play('levelUp');
    }, 1900);

    const t3 = window.setTimeout(() => {
      onComplete();
    }, 2850);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [forceShow, onComplete, play]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070B14] text-white overflow-hidden select-none"
        role="dialog"
        aria-modal="true"
        aria-label="Launchpad 3.0 Liftoff"
      >
        {/* Background Aurora and Starfield Ambience */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-[#4F46E5]/30 via-[#0EA5E9]/25 to-[#14B8A6]/20 blur-[90px] animate-pulse" />
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[340px] h-[180px] bg-[#F97316]/20 blur-[80px]" />
        </div>

        {/* Central Logo Container */}
        <div className="relative flex flex-col items-center justify-center z-10 px-6">
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
            {/* SVG Logo with Stroke-Draw and Rocket Lift-Off Animation */}
            <svg
              viewBox="0 0 100 100"
              className="w-full h-full overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="splash-badge-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="50%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#0EA5E9" />
                </linearGradient>
                <linearGradient id="splash-flame-L" x1="30" y1="50" x2="80" y2="85" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FDE047" />
                  <stop offset="35%" stopColor="#F97316" />
                  <stop offset="75%" stopColor="#EC4899" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>

              {/* 1. Badge Base (fades & scales in) */}
              <motion.rect
                x="8"
                y="8"
                width="84"
                height="84"
                rx="24"
                fill="url(#splash-badge-bg)"
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              />

              {/* 2. Badge Border (draws itself) */}
              <motion.rect
                x="8"
                y="8"
                width="84"
                height="84"
                rx="24"
                stroke="#38BDF8"
                strokeWidth="2.5"
                fill="none"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.9 }}
                transition={{ duration: 0.9, ease: 'easeInOut' }}
              />

              {/* 3. Flame Trail forming the bold letter 'L' */}
              <motion.path
                d="M 40 48 L 40 73 C 40 78 44 80 49 80 L 73 80 C 76 80 77 77 75 75 L 53 75 C 48 75 46 72 46 67 L 46 48 Z"
                fill="url(#splash-flame-L)"
                initial={{ pathLength: 0, opacity: 0, scaleY: 0 }}
                animate={{ pathLength: 1, opacity: 1, scaleY: 1 }}
                transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
                style={{ transformOrigin: '40px 48px' }}
              />

              {/* 4. Ascending Rocket Group */}
              <motion.g
                initial={{ x: 0, y: 0 }}
                animate={
                  phase === 'launching'
                    ? { x: [0, -1, 1, -1, 12], y: [0, 1, -1, 1, -40], opacity: [1, 1, 1, 1, 0.9] }
                    : phase === 'revealed'
                    ? { x: 0, y: 0, opacity: 1 }
                    : { x: 0, y: 0 }
                }
                transition={{ duration: phase === 'launching' ? 0.9 : 0.5, ease: 'easeInOut' }}
              >
                {/* Rocket Body */}
                <path
                  d="M 75 25 C 75 25 63 26 52 37 C 48 41 45 46 42 51 L 49 57 C 54 55 59 52 63 48 C 74 37 75 25 75 25 Z"
                  fill="#FFFFFF"
                />
                {/* Nose Cone Tip */}
                <path d="M 75 25 C 75 25 70 26 67 29 L 71 33 C 74 30 75 25 75 25 Z" fill="#38BDF8" />
                {/* Left Fin */}
                <path d="M 37 53 L 30 60 C 29 61 31 63 32 62 L 42 57 Z" fill="#F43F5E" />
                {/* Right Fin */}
                <path d="M 55 35 L 62 28 C 63 27 65 29 64 30 L 59 40 Z" fill="#0284C7" />
                {/* Porthole */}
                <circle cx="60" cy="40" r="5" fill="#070B14" />
                <circle cx="60" cy="40" r="3.5" fill="#38BDF8" />
                <circle cx="58.5" cy="38.5" r="1.2" fill="#FFFFFF" />
              </motion.g>
            </svg>
          </div>

          {/* Wordmark and Tagline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="mt-6 text-center space-y-1.5"
          >
            <div className="flex items-center justify-center gap-2">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Launchpad
              </h1>
              <span className="aurora-cta-bg rounded-lg px-2 py-0.5 text-xs font-mono-tabular font-bold tracking-wider text-white uppercase shadow-lg shadow-[#0EA5E9]/30">
                3.0
              </span>
            </div>
            <p className="font-display text-xs sm:text-sm tracking-wide text-[#38BDF8] font-semibold">
              Discover. Connect. Build. Launch.
            </p>
          </motion.div>
        </div>

        {/* Skip button for rapid interaction */}
        <button
          type="button"
          onClick={() => {
            play('tap');
            onComplete();
          }}
          className="absolute bottom-8 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition backdrop-blur-md"
        >
          <span>Skip</span>
          <Sparkles className="w-3.5 h-3.5 text-[#22D3EE]" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
};
