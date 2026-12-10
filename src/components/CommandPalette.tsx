import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Palette,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { SOUND_PACKS, THEME_DEFINITIONS } from '../data/themes';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { ActivePage, OpportunityMatch, ResolvedThemeId, ThemeId } from '../types/launchpad';

interface CommandPaletteProps {
  open: boolean;
  matches: OpportunityMatch[];
  onClose: () => void;
  onNavigate: (page: ActivePage) => void;
  onSelectOpportunity: (id: string) => void;
  onOpenCopilot: () => void;
}

const PAGE_COMMANDS: { page: ActivePage; label: string; group: string }[] = [
  { page: 'home', label: 'Go to Home Mission Control', group: 'Pages' },
  { page: 'explore', label: 'Go to Explore Opportunities & Map', group: 'Pages' },
  { page: 'calendar', label: 'Go to Calendar & Reminders', group: 'Pages' },
  { page: 'my-events', label: 'Go to My Events & QR Passes', group: 'Pages' },
  { page: 'collections', label: 'Go to Collection Boards', group: 'Pages' },
  { page: 'saved', label: 'Go to Saved Offline Vault', group: 'Pages' },
  { page: 'wallet', label: 'Go to Launchpad Wallet & Earnings', group: 'Pages' },
  { page: 'rewards', label: 'Go to Rewards Store', group: 'Pages' },
  { page: 'ambassador', label: 'Go to Ambassador Program', group: 'Pages' },
  { page: 'communities', label: 'Go to Communities', group: 'Pages' },
  { page: 'organisers', label: 'Go to Organisers Directory', group: 'Pages' },
  { page: 'leaderboard', label: 'Go to Leaderboard & Quests', group: 'Pages' },
  { page: 'inbox', label: 'Go to Organiser Inbox', group: 'Pages' },
  { page: 'compare', label: 'Go to Compare (Side-by-Side)', group: 'Pages' },
  { page: 'resources', label: 'Go to Skill Resources / Learn', group: 'Pages' },
  { page: 'portfolio', label: 'Go to Public Shareable Portfolio', group: 'Pages' },
  { page: 'profile', label: 'Go to Profile & Privacy Vault', group: 'Pages' },
  { page: 'organiser', label: 'Go to Organiser Studio & Pricing', group: 'Pages' },
  { page: 'settings', label: 'Go to Settings & Sound Lab', group: 'Pages' },
  { page: 'help', label: 'Go to Help Center', group: 'Pages' },
  { page: 'feedback', label: 'Send Feedback', group: 'Pages' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  matches,
  onClose,
  onNavigate,
  onSelectOpportunity,
  onOpenCopilot,
}) => {
  const { setThemeWithReveal, updateSound, settings } = useSettings();
  const { play, toggleMute } = useSound();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: { id: string; label: string; badge: string; run: () => void }[] = [];

    list.push({
      id: 'act-copilot',
      label: 'Ask NOVA AI Navigator',
      badge: 'Action',
      run: () => {
        onClose();
        onOpenCopilot();
      },
    });
    list.push({
      id: 'act-mute',
      label: settings.sound.muted ? 'Unmute Sound Engine' : 'Mute Sound Engine',
      badge: 'Audio',
      run: () => {
        toggleMute();
        onClose();
      },
    });

    PAGE_COMMANDS.forEach((p) => {
      list.push({
        id: `page-${p.page}`,
        label: p.label,
        badge: p.group,
        run: () => {
          onNavigate(p.page);
          onClose();
        },
      });
    });

    (Object.keys(THEME_DEFINITIONS) as ResolvedThemeId[]).forEach((tid) => {
      list.push({
        id: `theme-${tid}`,
        label: `Switch Theme: ${THEME_DEFINITIONS[tid].name}`,
        badge: 'Theme',
        run: () => {
          setThemeWithReveal(tid);
          onClose();
        },
      });
    });

    SOUND_PACKS.forEach((pk) => {
      list.push({
        id: `sound-${pk.id}`,
        label: `Switch Sound Pack: ${pk.name}`,
        badge: 'Sound Pack',
        run: () => {
          updateSound({ pack: pk.id, muted: pk.id === 'silent' });
          onClose();
        },
      });
    });

    matches.slice(0, 14).forEach((m) => {
      list.push({
        id: `opp-${m.opportunity.id}`,
        label: `${m.opportunity.title} (${m.opportunity.city} · ${m.score}%)`,
        badge: 'Opportunity',
        run: () => {
          onSelectOpportunity(m.opportunity.id);
          onClose();
        },
      });
    });

    if (!q) return list.slice(0, 12);
    return list.filter(
      (item) => item.label.toLowerCase().includes(q) || item.badge.toLowerCase().includes(q)
    );
  }, [query, matches, settings.sound.muted, onClose, onOpenCopilot, toggleMute, onNavigate, setThemeWithReveal, updateSound, onSelectOpportunity]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-16 sm:pt-24 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-900/15 bg-[#F8FAFC] shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14]"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200/80 px-4 py-3 dark:border-white/10">
          <Search className="w-4 h-4 text-[#22D3EE]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any page, opportunity, theme, or sound pack..."
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-slate-900/10 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <p className="py-8 text-center text-xs opacity-65">No matching commands found</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  play('tap');
                  item.run();
                }}
                className="w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-900/5 dark:hover:bg-white/10"
              >
                <span className="flex items-center gap-2 truncate">
                  {item.badge === 'Theme' ? (
                    <Palette className="w-3.5 h-3.5 text-[#EC4899]" />
                  ) : item.badge === 'Sound Pack' || item.badge === 'Audio' ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#22D3EE]" />
                  ) : item.badge === 'Action' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                  ) : (
                    <Compass className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  )}
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="shrink-0 rounded-md bg-slate-900/5 px-2 py-0.5 text-[10px] opacity-70 dark:bg-white/10">
                  {item.badge}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
