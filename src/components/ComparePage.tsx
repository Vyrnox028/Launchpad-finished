import React, { useMemo, useState } from 'react';
import { Award, GitCompare, Plus, Trash2, Trophy } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { OpportunityMatch } from '../types/launchpad';
import { enrichOpportunity } from '../utils/opportunityEnrichment';

interface ComparePageProps {
  allMatches: OpportunityMatch[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onSelectOpportunity: (id: string) => void;
}

export const ComparePage: React.FC<ComparePageProps> = ({
  allMatches,
  compareIds,
  onToggleCompare,
  onClearCompare,
  onSelectOpportunity,
}) => {
  const { formatDate, formatDistance } = useSettings();
  const { play } = useSound();
  const [pickId, setPickId] = useState('');

  const items = useMemo(
    () =>
      compareIds
        .map((id) => allMatches.find((m) => m.opportunity.id === id))
        .filter((m): m is OpportunityMatch => Boolean(m))
        .slice(0, 4),
    [compareIds, allMatches]
  );

  const highestScore = useMemo(
    () => (items.length > 0 ? Math.max(...items.map((i) => i.score)) : 0),
    [items]
  );

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <GitCompare className="w-6 h-6 text-[#22D3EE]" />
            <span>Compare Opportunities ({items.length}/4)</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Evaluate up to 4 opportunities side-by-side across match breakdown, skill gaps, duration, certificate, and cost.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {items.length < 4 && (
            <div className="flex gap-1.5">
              <select
                value={pickId}
                onChange={(e) => setPickId(e.target.value)}
                className="min-h-[40px] max-w-[220px] rounded-xl border border-slate-900/15 bg-white px-2.5 text-xs dark:border-white/15 dark:bg-[#0F172E]"
              >
                <option value="">Add opportunity to compare...</option>
                {allMatches
                  .filter((m) => !compareIds.includes(m.opportunity.id))
                  .slice(0, 20)
                  .map((m) => (
                    <option key={m.opportunity.id} value={m.opportunity.id}>
                      {m.opportunity.title} ({m.score}%)
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={!pickId}
                onClick={() => {
                  if (!pickId) return;
                  play('chipSelect');
                  onToggleCompare(pickId);
                  setPickId('');
                }}
                className="aurora-cta-bg min-h-[40px] rounded-xl px-3 text-white disabled:opacity-40"
                aria-label="Add to compare"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}

          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                play('delete');
                onClearCompare();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 px-3 text-xs font-semibold text-rose-500 dark:border-white/15"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/80 p-12 text-center dark:border-white/10 dark:bg-slate-900/70">
          <GitCompare className="mx-auto w-9 h-9 text-[#22D3EE]" />
          <p className="mt-3 font-display text-base font-bold">No opportunities queued for comparison</p>
          <p className="mt-1 text-xs opacity-70">
            Select up to 4 cards from the dropdown above or tap the Compare icon on any feed card.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {items.map((m) => {
            const enriched = enrichOpportunity(m.opportunity);
            const isWinner = m.score === highestScore;
            return (
              <div
                key={enriched.id}
                className={`glass-surface rounded-3xl border p-5 flex flex-col justify-between gap-4 ${
                  isWinner
                    ? 'border-[#2DD4BF] bg-[#2DD4BF]/5'
                    : 'border-slate-200/90 bg-white/85 dark:border-slate-800/90 dark:bg-slate-900/75'
                }`}
              >
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono-tabular font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                      {isWinner && <Trophy className="w-3.5 h-3.5 text-[#FACC15]" />}
                      {m.score}% match
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        play('chipDeselect');
                        onToggleCompare(enriched.id);
                      }}
                      className="text-rose-500 hover:underline font-semibold"
                    >
                      Remove
                    </button>
                  </div>

                  <h2 className="font-display text-base font-bold leading-snug">{enriched.title}</h2>

                  <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
                    <div className="flex justify-between">
                      <span className="opacity-65">Category</span>
                      <strong>{enriched.category}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">Format</span>
                      <strong className="capitalize">{enriched.eventType}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">Date</span>
                      <strong>{formatDate(enriched.dateISO)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">City / Distance</span>
                      <strong>
                        {enriched.city} ({formatDistance(m.distanceKm)})
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">Price</span>
                      <strong>{enriched.priceLabel}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">Difficulty</span>
                      <strong className="capitalize">{enriched.difficulty}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">Duration</span>
                      <strong>{enriched.durationHours} hrs</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">Certificate</span>
                      <strong className="inline-flex items-center gap-1">
                        {enriched.certificateOffered ? (
                          <>
                            <Award className="w-3.5 h-3.5 text-[#2DD4BF]" /> Included
                          </>
                        ) : (
                          'Optional'
                        )}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="opacity-65">Skills Match</span>
                      <strong className="font-mono-tabular">
                        {m.matchedSkills.length}/{enriched.requiredSkills.length || 1}
                      </strong>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectOpportunity(enriched.id)}
                  className="aurora-cta-bg min-h-[42px] w-full rounded-xl text-xs font-semibold text-white"
                >
                  Inspect & Register
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
