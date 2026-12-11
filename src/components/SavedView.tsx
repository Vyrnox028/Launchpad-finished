import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  GitCompare,
  History,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { t } from '../i18n/translations';
import {
  CurrencyCode,
  DeadlineReminderLead,
  LanguageCode,
  OpportunityMatch,
  RegistrationRecord,
  SavedCollectionId,
} from '../types/launchpad';
import { downloadOpportunityICS } from '../utils/calendar';
import { OpportunityCard } from './OpportunityCard';

interface SavedViewProps {
  allMatches: OpportunityMatch[];
  savedIds: string[];
  savedCollections: Record<string, SavedCollectionId>;
  recentlyViewedIds: string[];
  compareIds: string[];
  registrations: RegistrationRecord[];
  deadlineReminders?: Record<string, DeadlineReminderLead>;
  language: LanguageCode;
  reducedMotion: boolean;
  currency?: CurrencyCode;
  onSelectOpportunity: (id: string) => void;
  onToggleSave: (id: string) => void;
  onAssignCollection: (id: string, collection: SavedCollectionId) => void;
  onToggleCompare: (id: string) => void;
  onSetDeadlineReminder?: (oppId: string, lead: DeadlineReminderLead) => void;
  onOpenCompareModal: () => void;
}

export const SavedView: React.FC<SavedViewProps> = ({
  allMatches,
  savedIds,
  savedCollections,
  recentlyViewedIds,
  compareIds,
  registrations,
  deadlineReminders = {},
  language,
  reducedMotion,
  currency = 'INR',
  onSelectOpportunity,
  onToggleSave,
  onAssignCollection,
  onToggleCompare,
  onSetDeadlineReminder,
  onOpenCompareModal,
}) => {
  const isOnline = useOnlineStatus();
  const [activeCollection, setActiveCollection] = useState<SavedCollectionId>('all');

  const matchById = useMemo(
    () => new Map(allMatches.map((m) => [m.opportunity.id, m])),
    [allMatches]
  );

  const regSet = useMemo(
    () => new Set(registrations.map((r) => r.opportunityId)),
    [registrations]
  );
  const cmpSet = useMemo(() => new Set(compareIds), [compareIds]);

  const savedMatches = useMemo(() => {
    return savedIds
      .map((id) => matchById.get(id))
      .filter((m): m is OpportunityMatch => Boolean(m))
      .filter((m) => {
        if (activeCollection === 'all') return true;
        return savedCollections[m.opportunity.id] === activeCollection;
      });
  }, [savedIds, matchById, activeCollection, savedCollections]);

  const recentMatches = useMemo(() => {
    return recentlyViewedIds
      .map((id) => matchById.get(id))
      .filter((m): m is OpportunityMatch => Boolean(m))
      .slice(0, 6);
  }, [recentlyViewedIds, matchById]);

  return (
    <div className="space-y-8 pb-8">
      {/* Header + Offline Fallback Notice + Compare trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Saved & Collections
          </h1>
          <p className="mt-1 text-sm text-slate-900/70 dark:text-[#94A3B8]">
            Saved in your local workspace so your bookmarked events stay organized across reloads.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-600 dark:text-amber-300">
              <WifiOff className="w-3.5 h-3.5" />
              Offline — changes will sync later
            </span>
          )}

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={onOpenCompareModal}
              className="aurora-cta-bg min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white shadow-md"
            >
              <GitCompare className="w-4 h-4" />
              <span>Compare ({compareIds.length}/3)</span>
            </button>
          )}
        </div>
      </div>

      {/* Collections Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All Saved (${savedIds.length})` },
            { id: 'weekend', label: 'Weekend Picks' },
            { id: 'skill-builders', label: 'Skill Builders' },
          ] as { id: SavedCollectionId; label: string }[]
        ).map((col) => (
          <button
            key={col.id}
            type="button"
            onClick={() => setActiveCollection(col.id)}
            className={`min-h-[40px] rounded-xl border px-4 text-xs font-semibold transition ${
              activeCollection === col.id
                ? 'border-transparent aurora-cta-bg text-white'
                : 'border-slate-200/90 bg-white/80 text-[#0F172A] dark:border-slate-800/90 dark:bg-slate-900/60 dark:text-[#94A3B8]'
            }`}
          >
            {col.label}
          </button>
        ))}
      </div>

      {/* Saved Cards */}
      {savedMatches.length === 0 ? (
        <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/80 p-10 text-center dark:border-slate-800/90 dark:bg-slate-900/60">
          <Bookmark className="mx-auto w-8 h-8 text-[#FACC15]" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            No saved items in this collection
          </h2>
          <p className="mt-1 text-sm text-slate-900/70 dark:text-[#94A3B8]">
            Bookmark opportunities from your feed or swipe cards right on mobile.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {savedMatches.map((m) => (
            <div key={m.opportunity.id} className="space-y-2">
              <OpportunityCard
                match={m}
                isSaved={true}
                isRegistered={regSet.has(m.opportunity.id)}
                isCompared={cmpSet.has(m.opportunity.id)}
                deadlineReminder={deadlineReminders[m.opportunity.id]}
                onSetDeadlineReminder={onSetDeadlineReminder}
                language={language}
                reducedMotion={reducedMotion}
                currency={currency}
                onSelect={onSelectOpportunity}
                onToggleSave={onToggleSave}
                onToggleCompare={onToggleCompare}
              />
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="text-slate-900/60 dark:text-[#94A3B8]">Collection:</span>
                <select
                  value={savedCollections[m.opportunity.id] || 'all'}
                  onChange={(e) =>
                    onAssignCollection(m.opportunity.id, e.target.value as SavedCollectionId)
                  }
                  aria-label="Assign collection"
                  className="rounded-lg border border-slate-900/15 bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="all">General</option>
                  <option value="weekend">Weekend Picks</option>
                  <option value="skill-builders">Skill Builders</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Registered Upcoming Events */}
      {registrations.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            <CheckCircle2 className="w-4 h-4 text-[#2DD4BF]" />
            <span>Your Registrations ({registrations.length})</span>
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {registrations.map((reg) => {
              const m = matchById.get(reg.opportunityId);
              if (!m) return null;
              return (
                <div
                  key={reg.id}
                  className="glass-surface flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/70"
                >
                  <button
                    type="button"
                    onClick={() => onSelectOpportunity(reg.opportunityId)}
                    className="min-w-0 text-left"
                  >
                    <div className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      Confirmed · {m.opportunity.city}
                    </div>
                    <div className="mt-0.5 truncate font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {reg.opportunityTitle}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadOpportunityICS(m.opportunity)}
                    className="min-h-[40px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3 text-xs font-semibold text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>.ics</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentMatches.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            <History className="w-4 h-4 text-[#EC4899]" />
            <span>Recently viewed</span>
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {recentMatches.map((m) => (
              <button
                key={m.opportunity.id}
                type="button"
                onClick={() => onSelectOpportunity(m.opportunity.id)}
                className="glass-surface w-64 shrink-0 rounded-2xl border border-slate-200/90 bg-white/80 p-3.5 text-left transition hover:border-[#22D3EE] dark:border-slate-800/90 dark:bg-slate-900/60"
              >
                <div className="text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8]">
                  {m.opportunity.category} · {m.score}% {t(language, 'matchSuffix')}
                </div>
                <div className="mt-1 truncate font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {m.opportunity.title}
                </div>
                <div className="mt-1 text-xs text-slate-900/60 dark:text-[#94A3B8]">
                  {m.opportunity.city} · {m.opportunity.priceLabel}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
