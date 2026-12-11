import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Building2,
  Check,
  Flame,
  Globe,
  GraduationCap,
  MapPin,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/categories';
import {
  DEFAULT_COLLEGES,
  DEMO_LEADERBOARD,
  LeaderboardMember,
} from '../data/socialData';
import {
  fetchRealMembersFromFirestore,
  FirestoreMemberRecord,
} from '../services/firebaseSync';
import { useSound } from '../hooks/useSound';
import {
  ChallengeItem,
  DailyChallengeItem,
  UserProfile,
} from '../types/launchpad';

interface LeaderboardPageProps {
  profile: UserProfile;
  authUserUid?: string | null;
  challenges: ChallengeItem[];
  dailyChallenges: DailyChallengeItem[];
  onClaimChallenge: (challengeId: string) => void;
  onClaimDailyChallenge: (dailyId: string) => void;
  onUpdateCollege: (college: string) => void;
  onClaimDailyCheckIn?: () => void;
  demoData?: boolean;
}

type LeaderboardScope = 'global' | 'city' | 'college';

const STREAK_MILESTONES = [
  { days: 3, bonus: 30, label: '3-Day Spark' },
  { days: 7, bonus: 75, label: '7-Day Orbit' },
  { days: 30, bonus: 200, label: '30-Day Supernova' },
];

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({
  profile,
  authUserUid,
  challenges,
  dailyChallenges,
  onClaimChallenge,
  onClaimDailyChallenge,
  onUpdateCollege,
  onClaimDailyCheckIn,
  demoData = false,
}) => {
  const { play } = useSound();
  const [scopeTab, setScopeTab] = useState<LeaderboardScope>('global');
  const [leaderboardMode, setLeaderboardMode] = useState<'points' | 'quests'>('points');
  const [editingCollege, setEditingCollege] = useState(false);
  const [collegeDraft, setCollegeDraft] = useState(profile.college || '');
  const [realMembers, setRealMembers] = useState<FirestoreMemberRecord[]>([]);

  useEffect(() => {
    if (demoData) return;
    let active = true;
    void fetchRealMembersFromFirestore()
      .then((members) => {
        if (active) setRealMembers(members);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [demoData]);

  const userCollege = profile.college || 'Independent Builder';
  const todayKey = new Date().toISOString().slice(0, 10);
  const claimedToday = profile.lastCheckInDate === todayKey;

  const completedQuestsCount = useMemo(
    () =>
      challenges.filter((c) => c.claimed).length +
      dailyChallenges.filter((d) => d.claimed).length,
    [challenges, dailyChallenges]
  );

  const scopedRows = useMemo(() => {
    const you: LeaderboardMember = {
      uid: authUserUid || undefined,
      rank: 0,
      name: `${profile.name} (You)`,
      city: profile.city,
      college: userCollege,
      topInterest: profile.interests[0] || 'Tech',
      points: profile.points,
      streakDays: profile.streakDays,
      badgesCount: profile.unlockedBadges.length,
      questsCompleted: completedQuestsCount,
      isCurrentUser: true,
    };

    const realRows: LeaderboardMember[] = realMembers
      .filter((m) =>
        authUserUid
          ? m.uid !== authUserUid
          : m.username.toLowerCase() !== (profile.username || '').toLowerCase()
      )
      .map((m) => ({
        uid: m.uid,
        rank: 0,
        name: m.name,
        city: m.city,
        college: m.college || 'Independent Builder',
        topInterest: 'Tech',
        points: m.points,
        streakDays: m.streakDays,
        badgesCount: 0,
        questsCompleted: 0,
      }));

    const allWithYou = demoData ? [...DEMO_LEADERBOARD, you] : [you, ...realRows];

    const filtered = allWithYou.filter((row) => {
      if (scopeTab === 'city') {
        return row.city.toLowerCase() === profile.city.toLowerCase();
      }
      if (scopeTab === 'college') {
        return row.college.toLowerCase() === userCollege.trim().toLowerCase();
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) =>
      leaderboardMode === 'points'
        ? b.points - a.points
        : b.questsCompleted - a.questsCompleted || b.points - a.points
    );

    return sorted.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  }, [profile, authUserUid, realMembers, userCollege, completedQuestsCount, scopeTab, leaderboardMode, demoData]);

  const topTenRows = useMemo(() => scopedRows.slice(0, 10), [scopedRows]);
  const yourRow = scopedRows.find((r) => r.isCurrentUser);
  const yourRowOutsideTop10 = yourRow && yourRow.rank > 10 ? yourRow : null;

  const saveCollege = (next: string) => {
    const cleaned = next.trim();
    if (!cleaned) return;
    play('save');
    onUpdateCollege(cleaned);
    setCollegeDraft(cleaned);
    setEditingCollege(false);
  };

  return (
    <div className="space-y-6 pb-10">
      {demoData && (
        <div className="sticky top-0 z-50 bg-amber-500 text-slate-950 px-6 py-2.5 font-mono text-xs font-bold flex items-center justify-between shadow-lg rounded-2xl">
          <span>DEMO DATA ACTIVE — SIMULATED LEADERBOARD</span>
        </div>
      )}
      {/* Header Banner */}
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Trophy className="w-6 h-6 text-[#FACC15]" />
            <span>Leaderboards, Streaks & Daily Tasks</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Compete globally, across {profile.city}, and at {userCollege}. Complete 3 daily tasks and streak milestones for bonus Launch Points.
          </p>
        </div>

        {yourRow && (
          <div className="rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-2.5 text-xs">
            <span className="opacity-75">
              {scopeTab === 'global'
                ? 'Global'
                : scopeTab === 'city'
                ? profile.city
                : 'College'}{' '}
              Standing:{' '}
            </span>
            <strong className="font-mono-tabular text-sm text-[#CA8A04] dark:text-[#FACC15]">
              #{yourRow.rank} ·{' '}
              {leaderboardMode === 'points'
                ? `${profile.points} pts`
                : `${completedQuestsCount} quests`}
            </strong>
          </div>
        )}
      </div>

      {/* Top Streak Milestones Strip */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F97316]/15 text-[#F97316]">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                <span className="font-mono-tabular text-[#F97316]">{profile.streakDays}-Day</span>{' '}
                Active Streak
              </span>
            </div>
            <p className="text-xs text-slate-900/70 dark:text-[#94A3B8]">
              Unlock bonus Launch Points automatically at 3, 7, and 30 consecutive check-in days.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {STREAK_MILESTONES.map((ms) => {
            const reached = profile.streakDays >= ms.days;
            return (
              <div
                key={ms.days}
                className={`rounded-2xl border px-3.5 py-2 text-xs font-mono-tabular transition ${
                  reached
                    ? 'border-[#F97316]/50 bg-[#F97316]/15 text-[#EA580C] dark:text-[#FB923C]'
                    : 'border-slate-200/80 bg-slate-900/[0.02] opacity-70 dark:border-white/10 dark:bg-white/[0.03]'
                }`}
              >
                <div className="font-bold">
                  {ms.days}d · +{ms.bonus} pts
                </div>
                <div className="text-[10px] font-sans">
                  {reached ? 'Unlocked' : `${ms.days - profile.streakDays}d left`}
                </div>
              </div>
            );
          })}

          {onClaimDailyCheckIn && (
            <button
              type="button"
              disabled={claimedToday}
              onClick={() => onClaimDailyCheckIn()}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition whitespace-nowrap ${
                claimedToday
                  ? 'border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#0D9488] dark:text-[#2DD4BF]'
                  : 'aurora-cta-bg text-white shadow-sm hover:brightness-110'
              }`}
            >
              {claimedToday ? <Check className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
              <span>{claimedToday ? 'Checked In Today' : 'Check In Today (+15 pts)'}</span>
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Leaderboard Table with Global / My City / My College Tabs */}
        <section className="lg:col-span-7 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Scope Tabs */}
            <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
              {(
                [
                  { id: 'global', label: 'Global', icon: <Globe className="w-3.5 h-3.5" /> },
                  { id: 'city', label: 'My City', icon: <MapPin className="w-3.5 h-3.5" /> },
                  { id: 'college', label: 'My College', icon: <GraduationCap className="w-3.5 h-3.5" /> },
                ] as { id: LeaderboardScope; label: string; icon: React.ReactNode }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    play('tabSwitch');
                    setScopeTab(tab.id);
                  }}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap ${
                    scopeTab === tab.id
                      ? 'aurora-cta-bg text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Metric Toggle */}
            <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
              <button
                type="button"
                onClick={() => {
                  play('tabSwitch');
                  setLeaderboardMode('points');
                }}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap ${
                  leaderboardMode === 'points'
                    ? 'aurora-cta-bg text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Points
              </button>
              <button
                type="button"
                onClick={() => {
                  play('tabSwitch');
                  setLeaderboardMode('quests');
                }}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap ${
                  leaderboardMode === 'quests'
                    ? 'aurora-cta-bg text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Quests
              </button>
            </div>
          </div>

          {/* Inline Quick College Editor when My College is active */}
          {scopeTab === 'college' && (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.02] p-3.5 text-xs dark:border-white/10 dark:bg-white/[0.03] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  <Building2 className="w-4 h-4 text-[#22D3EE]" />
                  <span>Campus: {userCollege}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    play('tap');
                    setCollegeDraft(userCollege);
                    setEditingCollege((v) => !v);
                  }}
                  className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                >
                  {editingCollege ? 'Cancel' : 'Switch College'}
                </button>
              </div>

              {editingCollege && (
                <div className="flex flex-wrap gap-2">
                  <select
                    value={DEFAULT_COLLEGES.includes(collegeDraft) ? collegeDraft : '__custom'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom') {
                        saveCollege(e.target.value);
                      }
                    }}
                    className="min-h-[36px] rounded-xl border border-slate-900/15 bg-white px-2.5 text-xs text-[#0F172A] dark:border-white/15 dark:bg-[#0F172A] dark:text-white"
                  >
                    {DEFAULT_COLLEGES.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                    <option value="__custom">Custom college...</option>
                  </select>
                  <input
                    type="text"
                    value={collegeDraft}
                    onChange={(e) => setCollegeDraft(e.target.value)}
                    placeholder="Enter your college name..."
                    className="min-h-[36px] flex-1 min-w-[160px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => saveCollege(collegeDraft)}
                    className="aurora-cta-bg min-h-[36px] rounded-xl px-3.5 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-900/65 dark:text-[#94A3B8]">
            <span>
              Top {Math.min(10, topTenRows.length)} ·{' '}
              {scopeTab === 'global'
                ? 'All Launchpad Builders'
                : scopeTab === 'city'
                ? `${profile.city} Standings`
                : `${userCollege} Standings`}
            </span>
            <span className="font-mono-tabular">{scopedRows.length} ranked</span>
          </div>

          <div className="space-y-2">
            {topTenRows.map((row) => (
              <div
                key={`${row.name}-${row.rank}`}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs transition ${
                  row.isCurrentUser
                    ? 'border-[#22D3EE] bg-[#22D3EE]/12 ring-1 ring-[#22D3EE]/35'
                    : 'border-slate-200/80 bg-slate-900/[0.02] dark:border-white/10 dark:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono-tabular font-bold ${
                      row.rank === 1
                        ? 'bg-[#FACC15] text-[#0F172A]'
                        : row.rank === 2
                        ? 'bg-slate-300 text-[#0F172A]'
                        : row.rank === 3
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-900/10 dark:bg-white/10'
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-bold">{row.name}</div>
                    <div className="truncate text-[11px] opacity-70">
                      {row.city} · {row.college} · {row.badgesCount} badges
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 font-mono-tabular">
                  {leaderboardMode === 'points' ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[#F97316]">
                        <Flame className="w-3.5 h-3.5" />
                        {row.streakDays}d
                      </span>
                      <span className="font-bold text-[#0D9488] dark:text-[#2DD4BF] text-sm">
                        {row.points} pts
                      </span>
                    </>
                  ) : (
                    <span className="font-bold text-[#EC4899] text-sm">
                      {row.questsCompleted} quests
                    </span>
                  )}
                </div>
              </div>
            ))}

            {!demoData && scopedRows.length <= 1 && (
              <div className="rounded-2xl border border-dashed border-slate-300/70 p-4 text-center text-xs text-slate-900/65 dark:border-white/15 dark:text-[#94A3B8]">
                Showing live Firestore standings. Invite peers or sign in to appear alongside active builders.
              </div>
            )}

            {yourRowOutsideTop10 && (
              <div className="pt-2 border-t border-dashed border-slate-300/70 dark:border-white/15">
                <div className="mb-1.5 text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                  Your Position
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#22D3EE] bg-[#22D3EE]/12 p-3.5 text-xs ring-1 ring-[#22D3EE]/35">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#22D3EE]/20 font-mono-tabular font-bold">
                      #{yourRowOutsideTop10.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-bold">{yourRowOutsideTop10.name}</div>
                      <div className="truncate text-[11px] opacity-70">
                        {yourRowOutsideTop10.city} · {yourRowOutsideTop10.college}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-tabular font-bold text-[#0D9488] dark:text-[#2DD4BF] text-sm">
                    {leaderboardMode === 'points'
                      ? `${yourRowOutsideTop10.points} pts`
                      : `${yourRowOutsideTop10.questsCompleted} quests`}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Today's 3 Daily Challenges + Weekly Quests + Badges */}
        <div className="lg:col-span-5 space-y-5">
          {/* 3 Daily Challenges */}
          <section className="glass-surface rounded-3xl border border-[#22D3EE]/35 bg-white/85 p-5 dark:border-[#22D3EE]/25 dark:bg-slate-900/75 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#F97316]" />
                <span>Today's 3 Daily Challenges</span>
              </h2>
              <span className="font-mono-tabular text-[11px] font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                {dailyChallenges.filter((d) => d.claimed).length}/3 claimed
              </span>
            </div>

            <div className="space-y-3">
              {dailyChallenges.map((dc) => {
                const ready = dc.progress >= dc.target && !dc.claimed;
                const pct = Math.min(100, Math.round((dc.progress / dc.target) * 100));
                return (
                  <div
                    key={dc.id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold">{dc.title}</div>
                        <div className="opacity-70">{dc.description}</div>
                      </div>
                      <span className="font-mono-tabular font-bold text-[#FACC15] shrink-0">
                        +{dc.rewardPoints} pts
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div
                        className="aurora-cta-bg h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-tabular opacity-75">
                        {Math.min(dc.progress, dc.target)}/{dc.target} complete
                      </span>
                      {dc.claimed ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2DD4BF]">
                          <Check className="w-3.5 h-3.5" /> Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimDailyChallenge(dc.id)}
                          className="aurora-cta-bg rounded-lg px-3 py-1 font-semibold text-white disabled:opacity-35"
                        >
                          {ready ? 'Claim Reward' : 'In Progress'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Weekly Launch Quests */}
          <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-3">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#EC4899]" />
              <span>Weekly Launch Quests</span>
            </h2>
            <div className="space-y-3">
              {challenges.map((ch) => {
                const ready = ch.progress >= ch.target && !ch.claimed;
                const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
                return (
                  <div
                    key={ch.id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold">{ch.title}</div>
                        <div className="opacity-70">{ch.description}</div>
                      </div>
                      <span className="font-mono-tabular font-bold text-[#FACC15] shrink-0">
                        +{ch.rewardPoints} pts
                      </span>
                    </div>

                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div
                        className="aurora-cta-bg h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-tabular opacity-75">
                        {Math.min(ch.progress, ch.target)}/{ch.target} complete
                      </span>
                      {ch.claimed ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2DD4BF]">
                          <Check className="w-3.5 h-3.5" /> Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimChallenge(ch.id)}
                          className="aurora-cta-bg rounded-lg px-3 py-1 font-semibold text-white disabled:opacity-35"
                        >
                          {ready ? 'Claim Reward' : 'In Progress'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Badge Vault */}
          <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-3">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2DD4BF]" />
              <span>Badge Vault</span>
            </h2>
            <div className="space-y-2">
              {BADGE_DEFINITIONS.map((b) => {
                const unlocked =
                  profile.unlockedBadges.includes(b.id) || profile.points >= b.pointsRequired;
                const progress = Math.min(100, Math.round((profile.points / b.pointsRequired) * 100));
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-3 text-xs ${
                      unlocked
                        ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/10'
                        : 'border-slate-200/80 dark:border-white/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <Award className={`w-4 h-4 ${unlocked ? 'text-[#FACC15]' : 'opacity-50'}`} />
                        {b.name}
                      </span>
                      <span className="font-mono-tabular">{unlocked ? 'Unlocked' : `${progress}%`}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] opacity-75">{b.description}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
