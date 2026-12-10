import React from 'react';
import { Palette, Rocket, ShieldCheck, Sparkles, Volume2, X } from 'lucide-react';
import { useSound } from '../hooks/useSound';

interface WhatsNewModalProps {
  open: boolean;
  onDismiss: () => void;
  onOpenSettings: () => void;
}

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  open,
  onDismiss,
  onOpenSettings,
}) => {
  const { play } = useSound();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="What's New in Launchpad 2.0"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-900/15 bg-[#F8FAFC] shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14]">
        <div className="aurora-cta-bg p-6 text-white flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
              <Sparkles className="w-3 h-3" /> Aurora Launch 2.0
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold">What’s New in Launchpad 2.0</h2>
            <p className="mt-1 text-xs text-white/90">
              Everything you loved, supercharged with custom Aurora themes, procedural Web Audio, and 12 new workspaces.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              play('modalClose');
              onDismiss();
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200/80 p-3.5 dark:border-white/10">
              <Palette className="w-5 h-5 text-[#EC4899] mb-1.5" />
              <div className="font-bold text-sm">6 Aurora Themes & Accents</div>
              <p className="mt-1 opacity-75">
                Switch between Aurora Night, Solar Flare, Ocean Drift, Sakura Dusk, Neon Grid, and Daybreak with circular reveal transitions.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 p-3.5 dark:border-white/10">
              <Volume2 className="w-5 h-5 text-[#22D3EE] mb-1.5" />
              <div className="font-bold text-sm">Pentatonic Audio & Sound Lab</div>
              <p className="mt-1 opacity-75">
                Enjoy musical combo feedback, 7 instrument packs, and a playable 15-key synth right inside Settings. Press M anytime to mute.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 p-3.5 dark:border-white/10">
              <Rocket className="w-5 h-5 text-[#2DD4BF] mb-1.5" />
              <div className="font-bold text-sm">Calendar, Boards, Inbox & Quests</div>
              <p className="mt-1 opacity-75">
                Drag reminders on Calendar, collect QR passes in My Events, message organisers in Inbox, and climb the Leaderboard.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 p-3.5 dark:border-white/10">
              <ShieldCheck className="w-5 h-5 text-[#FACC15] mb-1.5" />
              <div className="font-bold text-sm">Full Privacy & Cmd+K Palette</div>
              <p className="mt-1 opacity-75">
                Use Ctrl/Cmd + K to jump anywhere, compare up to 4 events side-by-side, and export/reset local data anytime.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                play('tap');
                onDismiss();
                onOpenSettings();
              }}
              className="min-h-[42px] rounded-xl border border-slate-900/15 px-4 font-semibold dark:border-white/15"
            >
              Customize Theme & Sound
            </button>
            <button
              type="button"
              onClick={() => {
                play('register');
                onDismiss();
              }}
              className="aurora-cta-bg min-h-[42px] rounded-xl px-5 font-semibold text-white"
            >
              Start Exploring 2.0
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
