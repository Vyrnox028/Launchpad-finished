import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { useSound } from '../hooks/useSound';

const SHORTCUTS = [
  { keys: 'Ctrl / Cmd + K', desc: 'Open Command Palette (search pages, themes, events)' },
  { keys: 'M', desc: 'Toggle Sound Engine mute / unmute' },
  { keys: '/', desc: 'Jump to Explore & focus opportunity search' },
  { keys: '?', desc: 'Open this Keyboard Shortcuts cheat sheet' },
  { keys: 'G then H', desc: 'Go to Home Mission Control' },
  { keys: 'G then E', desc: 'Go to Explore Opportunities' },
  { keys: 'G then C', desc: 'Go to Calendar & Reminders' },
  { keys: 'G then I', desc: 'Go to Organiser Inbox' },
  { keys: 'G then P', desc: 'Go to Profile & Privacy Vault' },
  { keys: 'G then S', desc: 'Go to Settings & Sound Lab' },
  { keys: 'Esc', desc: 'Close active modal, drawer, or palette' },
];

export const ShortcutsModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { play } = useSound();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-slate-900/15 bg-[#F8FAFC] p-6 shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14] space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-[#22D3EE]" />
            <span>Keyboard Shortcuts</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              play('modalClose');
              onClose();
            }}
            className="rounded-full p-1.5 hover:bg-slate-900/10 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-200/80 dark:divide-white/10 text-xs">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between gap-3 py-2.5">
              <span className="opacity-85">{s.desc}</span>
              <kbd className="shrink-0 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-tabular text-[11px] font-bold dark:border-white/20 dark:bg-white/10">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
