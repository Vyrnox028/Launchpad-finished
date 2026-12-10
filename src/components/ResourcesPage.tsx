import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { LEARNING_RESOURCES } from '../data/socialData';
import { useSound } from '../hooks/useSound';
import { OpportunityMatch, UserProfile } from '../types/launchpad';

interface ResourcesPageProps {
  profile: UserProfile;
  allMatches: OpportunityMatch[];
  onAddSkill?: (skill: string) => void;
}

export const ResourcesPage: React.FC<ResourcesPageProps> = ({
  profile,
  allMatches,
  onAddSkill,
}) => {
  const { play } = useSound();
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [filterCat, setFilterCat] = useState<string>('All');

  const missingSkillCounts = useMemo(() => {
    const counts = new Map<string, number>();
    allMatches.slice(0, 12).forEach((m) => {
      m.missingSkills.forEach((sk) => {
        counts.set(sk, (counts.get(sk) || 0) + 1);
      });
    });
    return counts;
  }, [allMatches]);

  const sortedResources = useMemo(() => {
    const list = LEARNING_RESOURCES.map((r) => ({
      ...r,
      unlockCount: missingSkillCounts.get(r.skill) || 0,
      isAlreadyKnown: profile.skills.some((s) => s.toLowerCase() === r.skill.toLowerCase()),
    })).sort((a, b) => b.unlockCount - a.unlockCount);

    if (filterCat === 'All') return list;
    return list.filter((r) => r.category === filterCat);
  }, [missingSkillCounts, profile.skills, filterCat]);

  const categories = ['All', ...Array.from(new Set(LEARNING_RESOURCES.map((r) => r.category)))];

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#22D3EE]" />
            <span>Skill Launchpad · Bite-Sized Prep Guides</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Guides prioritized by skills that unlock the highest match boosts across your top opportunities.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                play('tick');
                setFilterCat(cat);
              }}
              className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold ${
                filterCat === cat
                  ? 'aurora-cta-bg text-white'
                  : 'border border-slate-900/15 dark:border-white/15'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {sortedResources.map((res) => {
          const completed = completedIds.includes(res.id);
          return (
            <div
              key={res.id}
              className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#22D3EE]">{res.category} · {res.level}</span>
                  <span className="inline-flex items-center gap-1 opacity-70 font-mono-tabular">
                    <Clock className="w-3.5 h-3.5" /> {res.duration}
                  </span>
                </div>

                <h2 className="font-display text-base font-bold">{res.title}</h2>
                <p className="text-xs leading-relaxed opacity-80">{res.summary}</p>

                {res.unlockCount > 0 && !res.isAlreadyKnown && (
                  <div className="rounded-xl bg-[#FACC15]/15 px-3 py-1.5 text-[11px] font-semibold text-[#CA8A04] dark:text-[#FACC15] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Unlocks {res.unlockCount} missing skill matches</span>
                  </div>
                )}

                <ul className="space-y-1 text-[11px] opacity-80 pt-1">
                  {res.takeaways.map((t) => (
                    <li key={t}>• {t}</li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    play(completed ? 'chipDeselect' : 'save');
                    setCompletedIds((prev) =>
                      prev.includes(res.id) ? prev.filter((x) => x !== res.id) : [...prev, res.id]
                    );
                  }}
                  className={`flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
                    completed
                      ? 'border border-[#2DD4BF]/50 bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                      : 'aurora-cta-bg text-white'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{completed ? 'Completed' : 'Mark Read'}</span>
                </button>
                {onAddSkill && !res.isAlreadyKnown && (
                  <button
                    type="button"
                    onClick={() => {
                      play('badge');
                      onAddSkill(res.skill);
                    }}
                    className="min-h-[40px] rounded-xl border border-slate-900/15 px-3 text-xs font-semibold dark:border-white/15"
                  >
                    + Add {res.skill}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
