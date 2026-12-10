import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { ComboEventDetail, soundManager } from '../audio/SoundManager';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';

interface ActiveBurst extends ComboEventDetail {
  id: number;
}

export const ComboAndSparkleOverlay: React.FC = () => {
  const { settings } = useSettings();
  const { muted, toggleMute, play } = useSound();
  const [bursts, setBursts] = useState<ActiveBurst[]>([]);

  useEffect(() => {
    return soundManager.subscribeCombo((detail) => {
      if (settings.animations.motionLevel === 'off') return;
      const id = Date.now() + Math.random();
      setBursts((prev) => [...prev.slice(-4), { ...detail, id }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 850);
    });
  }, [settings.animations.motionLevel]);

  return (
    <>
      {/* Cursor / tap combo & golden sparkle bursts */}
      <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
        <AnimatePresence>
          {bursts.map((b) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, scale: 0.7, y: 0 }}
              animate={{ opacity: 1, scale: 1.05, y: -26 }}
              exit={{ opacity: 0, scale: 0.9, y: -42 }}
              transition={{ duration: 0.45 }}
              style={{
                left: Math.min(window.innerWidth - 90, Math.max(16, b.x - 18)),
                top: Math.max(16, b.y - 28),
              }}
              className={`fixed inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-tabular text-xs font-bold shadow-lg ${
                b.golden
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 ring-2 ring-yellow-200'
                  : 'aurora-cta-bg text-white'
              }`}
            >
              {b.golden ? '✦ Golden Sparkle!' : `×${b.count}`}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Floating global Mute button (bottom-left on desktop, above nav on mobile) */}
      <button
        type="button"
        onClick={() => {
          toggleMute();
          if (muted) {
            window.setTimeout(() => play('toggleOn'), 20);
          }
        }}
        title={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        className="fixed bottom-20 left-3 z-40 md:bottom-5 md:left-[272px] inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-full border border-slate-300/60 bg-white/85 px-2.5 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur-md transition hover:scale-105 dark:border-white/15 dark:bg-slate-900/85 dark:text-slate-100"
      >
        {muted ? (
          <VolumeX className="w-4 h-4 text-rose-500" />
        ) : (
          <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
        )}
        <span className="hidden sm:inline font-mono-tabular">
          {muted ? 'Muted' : `${Math.round(settings.sound.masterVolume * 100)}%`}
        </span>
      </button>
    </>
  );
};
