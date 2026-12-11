import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  CalendarClock,
  Check,
  Clock,
  Coins,
  Copy,
  Flame,
  Globe,
  HelpCircle,
  Lock,
  MessageCircle,
  Radar,
  RefreshCw,
  Rocket,
  Shuffle,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import {
  CollectionBoard,
  CurrencyCode,
  DailyChallengeItem,
  DeadlineReminderLead,
  InterestCategory,
  LanguageCode,
  Opportunity,
  OpportunityMatch,
  PerkId,
  RegistrationRecord,
  UserProfile,
  WalletTransaction,
} from '../types/launchpad';
import { formatDeadlineCountdown, isPostedToday, isThisWeekend } from '../utils/matching';
import { CategoryIcon } from './CategoryIcon';
import { MatchRing } from './MatchRing';
import { OpportunityCard } from './OpportunityCard';

interface FeedViewProps {
  profile: UserProfile;
  matches: OpportunityMatch[];
  savedIds: string[];
  registeredIds: string[];
  compareIds: string[];
  registrations?: RegistrationRecord[];
  walletTransactions?: WalletTransaction[];
  collectionBoards?: CollectionBoard[];
  language: LanguageCode;
  reducedMotion: boolean;
  currency?: CurrencyCode;
  onSelectOpportunity: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onAddToBoard?: (boardId: string, oppId: string) => void;
  onDismiss: (id: string) => void;
  onSurpriseMe: () => void;
  onOpenHowItWorks: () => void;
  onOpenExplore: () => void;
  onOpenPerks: () => void;
  onOpenCalendar?: () => void;
  onClaimDailyCheckIn: () => void;
  onRedeemPerk: (perkId: PerkId) => void;
  onCopyReferralLink?: () => void;
  onSimulateFriendJoin?: () => void;
  onOpenPortfolio?: () => void;
  dailyChallenges?: DailyChallengeItem[];
  deadlineReminders?: Record<string, DeadlineReminderLead>;
  onSetDeadlineReminder?: (oppId: string, lead: DeadlineReminderLead) => void;
  onClaimDailyChallenge?: (id: string) => void;
  onOpenLeaderboard?: () => void;
  onOpenCityPage?: (cityName: string, state?: string) => void;
  onReportListing?: (opp: Opportunity) => void;
  onToast?: (msg: string) => void;
}

type HomeQuickFilter = 'all' | 'top90' | 'weekend' | 'free' | InterestCategory;

function useCountUp(target: number): number {
  const [val, setVal] = useState(target);
  useEffect(() => {
    let raf = 0;
    const startVal = Math.max(0, Math.round(target * 0.65));
    const startTime = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / 550);
      setVal(Math.round(startVal + (target - startVal) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return val;
}

export const FeedView: React.FC<FeedViewProps> = ({
  profile,
  matches,
  savedIds,
  registeredIds,
  compareIds,
  registrations = [],
  walletTransactions = [],
  collectionBoards = [],
  language,
  reducedMotion,
  currency = 'INR',
  onSelectOpportunity,
  onToggleSave,
  onToggleCompare,
  onAddToBoard,
  onDismiss,
  onSurpriseMe,
  onOpenHowItWorks,
  onOpenExplore,
  onOpenPerks,
  onOpenCalendar,
  onClaimDailyCheckIn,
  onRedeemPerk,
  onCopyReferralLink,
  onSimulateFriendJoin,
  onOpenPortfolio,
  dailyChallenges = [],
  deadlineReminders = {},
  onSetDeadlineReminder,
  onClaimDailyChallenge,
  onOpenLeaderboard,
  onOpenCityPage,
  onReportListing,
  onToast,
}) => {
  const { formatDate, themeDef } = useSettings();
  const { play } = useSound();
  const [quickFilter, setQuickFilter] = useState<HomeQuickFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    play('pullRefresh');
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      onToast?.('Launch radar refreshed');
    }, 650);
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const claimedToday = profile.lastCheckInDate === todayKey;
  const level = Math.floor(profile.points / 100) + 1;
  const levelPct = profile.points % 100;
  const radarUnlocked = profile.redeemedPerks.includes('radar-boost');

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const regSet = useMemo(() => new Set(registeredIds), [registeredIds]);
  const cmpSet = useMemo(() => new Set(compareIds), [compareIds]);

  const cityMatchCount = useMemo(
    () =>
      matches.filter((m) => m.opportunity.city.toLowerCase() === profile.city.toLowerCase()).length,
    [matches, profile.city]
  );

  const closingSoon = useMemo(() => {
    return [...matches]
      .sort(
        (a, b) =>
          new Date(a.opportunity.deadlineISO).getTime() -
          new Date(b.opportunity.deadlineISO).getTime()
      )
      .slice(0, 4);
  }, [matches]);

  const urgentCount = useMemo(() => {
    return matches.filter((m) => formatDeadlineCountdown(m.opportunity.deadlineISO).urgent).length;
  }, [matches]);

  const upcomingTimeline = useMemo(() => {
    return matches
      .filter((m) => regSet.has(m.opportunity.id) || savedSet.has(m.opportunity.id))
      .sort(
        (a, b) =>
          new Date(a.opportunity.dateISO).getTime() - new Date(b.opportunity.dateISO).getTime()
      )
      .slice(0, 4);
  }, [matches, regSet, savedSet]);

  const weeklyActivityData = useMemo(() => {
    const days: { day: string; Registrations: number; PointsEvents: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
      const regCount = registrations.filter(
        (r) => (r.registeredAtISO || '').slice(0, 10) === key
      ).length;
      const txCount = walletTransactions.filter(
        (w) => (w.timestampISO || '').slice(0, 10) === key
      ).length;
      days.push({
        day: dayLabel,
        Registrations: regCount,
        PointsEvents: txCount,
      });
    }
    return days;
  }, [registrations, walletTransactions]);

  const hasWeeklyActivity = useMemo(
    () => weeklyActivityData.some((d) => d.Registrations > 0 || d.PointsEvents > 0),
    [weeklyActivityData]
  );

  const trendingInCity = useMemo(() => {
    const cityMatches = matches.filter(
      (m) => m.opportunity.city.toLowerCase() === profile.city.toLowerCase()
    );
    const pool =
      cityMatches.length >= 2 ? cityMatches : matches.filter((m) => m.opportunity.trending);
    return pool.slice(0, 6);
  }, [matches, profile.city]);

  const newToday = useMemo(() => {
    return matches.filter((m) => isPostedToday(m.opportunity.postedAtISO)).slice(0, 4);
  }, [matches]);

  const radarGems = useMemo(() => {
    return matches
      .filter((m) => m.missingSkills.length === 1 && m.score >= 70)
      .slice(0, 3);
  }, [matches]);

  const filteredMatches = useMemo(() => {
    if (quickFilter === 'all') return matches;
    if (quickFilter === 'top90') return matches.filter((m) => m.score >= 85);
    if (quickFilter === 'weekend') return matches.filter((m) => isThisWeekend(m.opportunity.dateISO));
    if (quickFilter === 'free') return matches.filter((m) => m.opportunity.isFree);
    return matches.filter((m) => m.opportunity.category === quickFilter);
  }, [matches, quickFilter]);

  const spotlight = filteredMatches[0] || null;
  const mainFeed = useMemo(() => {
    const rest = spotlight ? filteredMatches.slice(1) : filteredMatches;
    return rest.slice(0, 12);
  }, [filteredMatches, spotlight]);

  const topScore = matches[0]?.score ?? 0;
  const referralCount = profile.referralCount ?? profile.referralHistory?.length ?? 0;
  const animRegistered = useCountUp(registeredIds.length);
  const animSaved = useCountUp(savedIds.length);
  const animPoints = useCountUp(profile.points);
  const animStreak = useCountUp(profile.streakDays);
  const animReferrals = useCountUp(referralCount);

  const referralUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${profile.referralCode}`
      : `/?ref=${profile.referralCode}`;
  const whatsappInviteUrl = `https://wa.me/?text=${encodeURIComponent(
    `Join me on Launchpad to discover verified hackathons, internships & workshops! Use my invite link for +50 Launch Points: ${referralUrl}`
  )}`;

  return (
    <div className="space-y-8 pb-8">
      {/* 1. Mission Control Hero Card */}
      <section className="glass-surface relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-7 shadow-sm backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-900/70 dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#F97316]">
                <Flame className="w-3.5 h-3.5" />
                <span className="font-mono-tabular">{profile.streakDays}d</span> streak
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                Level {level} Explorer
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.city}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] [text-wrap:balance]">
              {t(language, 'heroReadyPrefix')}{' '}
              <span className="aurora-gradient-text">{profile.name}?</span>
            </h1>

            <p className="text-sm text-slate-900/75 dark:text-[#94A3B8]">
              Calibrated for{' '}
              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {profile.interests.slice(0, 4).join(' · ') || 'Tech · Design'}
              </span>
              {profile.skills.length > 0 && (
                <>
                  {' '}
                  · {profile.skills.length} skills active
                </>
              )}
            </p>

            {/* Level progress + Points utility bar */}
            <div className="max-w-md pt-1 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-900/65 dark:text-[#94A3B8]">
                <span>{levelPct}/100 XP to Level {level + 1}</span>
                <span className="font-semibold text-[#CA8A04] dark:text-[#FACC15]">
                  {profile.points} Launch Points
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                <div
                  className="aurora-cta-bg h-full rounded-full transition-all duration-500"
                  style={{ width: `${levelPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Hero Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={claimedToday}
              onClick={() => {
                play('streak');
                onClaimDailyCheckIn();
              }}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                claimedToday
                  ? 'border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#0D9488] dark:text-[#2DD4BF]'
                  : 'aurora-cta-bg text-white shadow-md shadow-[#0EA5E9]/20 hover:brightness-110'
              }`}
            >
              {claimedToday ? <Check className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
              <span>{claimedToday ? 'Checked in (+15)' : 'Daily Check-in +15 pts'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                play('tap');
                onOpenPerks();
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-3.5 text-xs font-semibold text-[#A16207] dark:text-[#FACC15] hover:bg-[#FACC15]/20 transition whitespace-nowrap"
            >
              <Coins className="w-3.5 h-3.5" />
              <span className="font-mono-tabular">Perks ({profile.points} pts)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                play('cardOpen');
                onSurpriseMe();
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white/80 px-3.5 text-xs font-semibold text-[#0F172A] transition hover:bg-white dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-[#F8FAFC] whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#EC4899]" />
              <span>{t(language, 'surpriseMe')}</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-900/15 bg-white/80 px-3 text-xs font-semibold text-[#0F172A] transition hover:bg-white dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-[#F8FAFC]"
              aria-label="Refresh feed"
              title="Refresh matches"
            >
              {refreshing ? (
                <Rocket className="w-4 h-4 text-[#22D3EE] animate-bounce" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{refreshing ? 'Scanning...' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                play('tap');
                onOpenHowItWorks();
              }}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-900/15 bg-white/80 text-[#0F172A] transition hover:bg-white dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-[#F8FAFC]"
              aria-label={t(language, 'howItWorks')}
              title={t(language, 'howItWorks')}
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-column Launch Snapshot Strip */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-200/90 pt-4 dark:border-slate-800/90">
          <div>
            <div className="text-[11px] font-medium text-slate-900/60 dark:text-[#94A3B8]">
              Peak Match
            </div>
            <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#0D9488] dark:text-[#2DD4BF]">
              {topScore}%
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-900/60 dark:text-[#94A3B8]">
              In {profile.city}
            </div>
            <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {cityMatchCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-900/60 dark:text-[#94A3B8]">
              Closing Soon
            </div>
            <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#F97316]">
              {urgentCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-900/60 dark:text-[#94A3B8]">
              Priority Passes
            </div>
            <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#CA8A04] dark:text-[#FACC15]">
              {profile.priorityPassBalance}
            </div>
          </div>
        </div>
      </section>

      {/* 1b. Personal Dashboard Stats + Upcoming Timeline + Weekly Activity Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 4 Stat KPI Cards + Upcoming Timeline */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Registered', value: animRegistered, color: 'text-[#2DD4BF]' },
              { label: 'Saved Picks', value: animSaved, color: 'text-[#0EA5E9]' },
              { label: 'Launch Points', value: animPoints, color: 'text-[#FACC15]' },
              { label: 'Day Streak', value: `${animStreak}d`, color: 'text-[#F97316]' },
              { label: 'Friends Invited', value: animReferrals, color: 'text-[#EC4899]' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-3.5 dark:border-slate-800/90 dark:bg-slate-900/65"
              >
                <div className="text-[11px] font-medium text-slate-900/65 dark:text-[#94A3B8]">
                  {stat.label}
                </div>
                <div className={`mt-1 font-display font-mono-tabular text-2xl font-bold ${stat.color}`}>
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-slate-800/90 dark:bg-slate-900/65">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                <CalendarClock className="w-4 h-4 text-[#22D3EE]" />
                <span>Upcoming Events Timeline</span>
              </div>
              {onOpenCalendar && (
                <button
                  type="button"
                  onClick={() => {
                    play('tap');
                    onOpenCalendar();
                  }}
                  className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                >
                  Open Calendar
                </button>
              )}
            </div>

            {upcomingTimeline.length === 0 ? (
              <p className="text-xs text-slate-900/65 dark:text-[#94A3B8] py-2">
                Save or register for opportunities to build your personal launch timeline.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingTimeline.map((m) => (
                  <button
                    key={m.opportunity.id}
                    type="button"
                    onClick={() => {
                      play('cardOpen');
                      onSelectOpportunity(m.opportunity.id);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/60 px-3 py-2 text-left text-xs transition hover:border-[#22D3EE]/60 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          regSet.has(m.opportunity.id) ? 'bg-[#2DD4BF]' : 'bg-[#FACC15]'
                        }`}
                      />
                      <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {m.opportunity.title}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono-tabular text-[11px] text-slate-900/65 dark:text-[#94A3B8]">
                      {formatDate(m.opportunity.dateISO)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Weekly Discovery Activity Chart */}
        <div className="lg:col-span-5 glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-slate-800/90 dark:bg-slate-900/65 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Weekly Activity Pulse
              </div>
              <div className="text-[11px] text-slate-900/60 dark:text-[#94A3B8]">
                Registrations and point actions across the last 7 days
              </div>
            </div>
            <span className="rounded-lg bg-[#2DD4BF]/12 px-2 py-1 font-mono-tabular text-[11px] font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
              Last 7 days
            </span>
          </div>

          {!hasWeeklyActivity ? (
            <div className="h-44 w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200/80 dark:border-white/10 text-xs text-slate-900/60 dark:text-[#94A3B8] text-center px-4">
              <span>No activity recorded in the last 7 days yet</span>
              <span className="text-[11px] opacity-75 mt-1">
                Check in, register for events, or complete challenges to populate real history.
              </span>
            </div>
          ) : (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyActivityData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pulseFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={themeDef.defaultAccent} stopOpacity={0.45} />
                      <stop offset="95%" stopColor={themeDef.defaultAccent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#070B14',
                      borderColor: 'rgba(255,255,255,0.15)',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '11px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="PointsEvents"
                    name="Points Actions"
                    stroke={themeDef.defaultAccent}
                    strokeWidth={2}
                    fill="url(#pulseFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="Registrations"
                    name="Registrations"
                    stroke="#2DD4BF"
                    strokeWidth={2}
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* 1c. Quick Invite a Friend & Portfolio Strip */}
      <section className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-display font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              <UserPlus className="w-4 h-4 text-[#EC4899]" />
              <span>Invite a Friend · +50 Launch Points</span>
            </span>
            <span className="rounded-full bg-[#EC4899]/15 px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold text-[#DB2777] dark:text-[#F472B6]">
              {referralCount} joined · +{referralCount * 50} pts earned
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            <span className="truncate font-mono-tabular rounded-lg bg-slate-900/[0.04] px-2.5 py-1 dark:bg-white/[0.05]">
              {referralUrl}
            </span>
            {profile.referralHistory && profile.referralHistory.length > 0 && (
              <span className="text-[11px]">
                Recent: {profile.referralHistory.slice(0, 2).map((r) => r.friendName).join(', ')}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={async () => {
              play('save');
              try {
                await navigator.clipboard.writeText(referralUrl);
              } catch {
                // fallback ignored
              }
              onCopyReferralLink?.();
            }}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:border-[#22D3EE] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC] whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Link</span>
          </button>

          <a
            href={whatsappInviteUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => play('tap')}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 text-xs font-semibold text-white hover:brightness-110 transition whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>

          {onSimulateFriendJoin && (
            <button
              type="button"
              onClick={() => onSimulateFriendJoin()}
              className="aurora-cta-bg min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 transition whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Friend Joins (+50 pts)</span>
            </button>
          )}

          {onOpenPortfolio && (
            <button
              type="button"
              onClick={() => {
                play('tap');
                onOpenPortfolio();
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-3 text-xs font-semibold text-[#0891B2] dark:text-[#22D3EE] whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Portfolio</span>
            </button>
          )}
        </div>
      </section>

      {/* 1d. Daily Challenges Strip (3 small tasks per day) */}
      {dailyChallenges.length > 0 && (
        <section className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#F97316]" />
              <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Today's 3 Daily Challenges
              </h2>
              <span className="font-mono-tabular text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                {dailyChallenges.filter((d) => d.claimed).length}/3 done
              </span>
            </div>
            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  onOpenLeaderboard();
                }}
                className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
              >
                Leaderboard & Milestones
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {dailyChallenges.map((dc) => {
              const ready = dc.progress >= dc.target && !dc.claimed;
              const pct = Math.min(100, Math.round((dc.progress / dc.target) * 100));
              return (
                <div
                  key={dc.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-900/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03] flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {dc.title}
                      </div>
                      <div className="mt-0.5 text-[11px] opacity-70">{dc.description}</div>
                    </div>
                    <span className="font-mono-tabular font-bold text-[#CA8A04] dark:text-[#FACC15] shrink-0">
                      +{dc.rewardPoints} pts
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div
                        className="aurora-cta-bg h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-tabular opacity-70">
                        {Math.min(dc.progress, dc.target)}/{dc.target}
                      </span>
                      {dc.claimed ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2DD4BF]">
                          <Check className="w-3 h-3" /> Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimDailyChallenge?.(dc.id)}
                          className="aurora-cta-bg rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-35"
                        >
                          {ready ? 'Claim' : 'In progress'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Quick-Filter Strip directly on Home */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All Matches' },
            { id: 'top90', label: '85%+ Top Fit' },
            { id: 'weekend', label: t(language, 'thisWeekend') },
            { id: 'free', label: 'Free Entry' },
          ] as { id: HomeQuickFilter; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={(e) => {
              play('tap', { x: e.clientX });
              setQuickFilter(item.id);
            }}
            className={`min-h-[40px] shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition whitespace-nowrap ${
              quickFilter === item.id
                ? 'border-transparent aurora-cta-bg text-white shadow-sm'
                : 'border-slate-200/90 bg-white/80 text-[#0F172A] hover:bg-white dark:border-slate-800/90 dark:bg-slate-900/60 dark:text-[#94A3B8]'
            }`}
          >
            {item.label}
          </button>
        ))}
        {profile.interests.slice(0, 4).map((cat) => {
          const active = quickFilter === cat;
          const catMeta = CATEGORY_MAP[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={(e) => {
                play(active ? 'chipDeselect' : 'chipSelect', { x: e.clientX });
                setQuickFilter(active ? 'all' : cat);
              }}
              className={`min-h-[40px] inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                active
                  ? 'border-transparent text-white shadow-sm'
                  : 'border-slate-200/90 bg-white/80 text-[#0F172A] hover:bg-white dark:border-slate-800/90 dark:bg-slate-900/60 dark:text-slate-200'
              }`}
              style={
                active
                  ? { background: `linear-gradient(135deg, ${catMeta.gradientFrom}, ${catMeta.gradientTo})` }
                  : undefined
              }
            >
              <CategoryIcon category={cat} className="w-3.5 h-3.5" />
              <span>{language === 'hi' ? catMeta.labelHi : cat}</span>
            </button>
          );
        })}
      </div>

      {/* Skeleton loading state during refresh */}
      {refreshing ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="aurora-shimmer h-72 rounded-2xl border border-slate-200/90 bg-white/60 dark:border-slate-800/90 dark:bg-slate-900/60"
            />
          ))}
        </div>
      ) : (
        <>
          {/* 3. Featured #1 Top Match Spotlight */}
          {spotlight && (
            <section aria-labelledby="spotlight-heading">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="spotlight-heading"
                  className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <Sparkles className="w-4 h-4 text-[#2DD4BF]" />
                  <span>Top Match Spotlight</span>
                </h2>
              </div>

              {(() => {
                const opp = spotlight.opportunity;
                const cat = CATEGORY_MAP[opp.category];
                const cd = formatDeadlineCountdown(opp.deadlineISO);
                const spotsLeft = Math.max(0, opp.totalSpots - opp.registeredCount);
                const isSaved = savedSet.has(opp.id);
                const isRegistered = regSet.has(opp.id);

                return (
                  <motion.div
                    whileHover={!reducedMotion ? { y: -6, scale: 1.01 } : undefined}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="glass-surface glow-border relative overflow-hidden rounded-3xl border-2 border-[#22D3EE]/40 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-[#22D3EE]/30 dark:bg-slate-900/85 grid grid-cols-1 lg:grid-cols-12 items-stretch"
                  >
                    {/* Left Visual Panel */}
                    <button
                      type="button"
                      onClick={() => {
                        play('cardOpen');
                        onSelectOpportunity(opp.id);
                      }}
                      className="lg:col-span-5 relative flex min-h-[220px] flex-col justify-between p-6 text-left text-white overflow-hidden group"
                      style={{
                        background: `linear-gradient(135deg, ${cat.gradientFrom} 0%, ${cat.gradientTo} 100%)`,
                      }}
                    >
                      <svg
                        className="absolute inset-0 h-full w-full opacity-35 mix-blend-overlay group-hover:scale-105 transition duration-700"
                        viewBox="0 0 360 220"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="300" cy="40" r="90" stroke="white" strokeWidth="1.5" />
                        <circle cx="300" cy="40" r="56" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
                        <path d="M-20 180 Q 110 70 240 160 T 380 80" stroke="white" strokeWidth="1.5" />
                      </svg>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/30 to-transparent" />

                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-white/95 backdrop-blur-md border border-white/20">
                          <CategoryIcon category={opp.category} className="w-4 h-4 text-[#22D3EE]" />
                          <span>{opp.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{opp.eventType}</span>
                        </span>
                        <span className="rounded-full bg-[#FACC15]/20 border border-[#FACC15]/40 px-2.5 py-0.5 font-mono-tabular text-xs font-bold text-[#FACC15] backdrop-blur-md">
                          {cd.label}
                        </span>
                      </div>

                      <div className="relative z-10 flex items-end justify-between gap-4 pt-8">
                        <div>
                          <div className="text-xs text-white/85 font-medium">
                            {opp.city} · {opp.mode} · {opp.priceLabel}
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1.5 font-mono-tabular text-xs font-bold text-[#2DD4BF]">
                            <Users className="w-3.5 h-3.5" />
                            <span>
                              {opp.registeredCount} joined · {spotsLeft} spots left
                            </span>
                          </div>
                        </div>
                        <div className="rounded-2xl bg-black/50 p-2 backdrop-blur-xl border border-white/20 shadow-lg">
                          <MatchRing score={spotlight.score} size={60} reducedMotion={reducedMotion} />
                        </div>
                      </div>
                    </button>

                    {/* Right Details & Actions */}
                    <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-7 gap-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-slate-200">
                            {opp.organiser.name}
                            {opp.organiser.verified && (
                              <span className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] font-bold">
                                <BadgeCheck className="w-4 h-4" />
                                Verified
                              </span>
                            )}
                          </span>
                          <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-3 py-0.5 font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                            ★ {spotlight.whyMatches}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            play('cardOpen');
                            onSelectOpportunity(opp.id);
                          }}
                          className="mt-2.5 text-left group"
                        >
                          <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#22D3EE] transition-colors">
                            {opp.title}
                          </h3>
                        </button>

                        <p className="mt-2 text-sm leading-relaxed text-slate-900/80 dark:text-slate-300">
                          {opp.description}
                        </p>

                        {/* Transparent 4-part score bars */}
                        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px] font-mono-tabular">
                          <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.04] p-3 border border-slate-900/10 dark:border-white/10">
                            <div className="text-slate-900/60 dark:text-[#94A3B8]">Interests</div>
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs">
                              {spotlight.breakdown.interests}/40
                            </div>
                          </div>
                          <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.04] p-3 border border-slate-900/10 dark:border-white/10">
                            <div className="text-slate-900/60 dark:text-[#94A3B8]">Skills</div>
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs">
                              {spotlight.breakdown.skills}/30
                            </div>
                          </div>
                          <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.04] p-3 border border-slate-900/10 dark:border-white/10">
                            <div className="text-slate-900/60 dark:text-[#94A3B8]">City</div>
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs">
                              {spotlight.breakdown.city}/15
                            </div>
                          </div>
                          <div className="rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.04] p-3 border border-slate-900/10 dark:border-white/10">
                            <div className="text-slate-900/60 dark:text-[#94A3B8]">Prefs</div>
                            <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] text-xs">
                              {spotlight.breakdown.preferences}/15
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/90 pt-4 dark:border-slate-800/90">
                        <div className="text-xs text-slate-900/70 dark:text-[#94A3B8]">
                          Skills fit:{' '}
                          <span className="font-mono-tabular font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {spotlight.matchedSkills.length}/{opp.requiredSkills.length || 1}
                          </span>
                          {spotlight.missingSkills.length > 0 && (
                            <> · Learn {spotlight.missingSkills[0]}</>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              play(isSaved ? 'chipDeselect' : 'save');
                              onToggleSave(opp.id);
                            }}
                            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition ${
                              isSaved
                                ? 'border-[#FACC15] bg-[#FACC15]/20 text-[#CA8A04] dark:text-[#FACC15]'
                                : 'border-slate-900/15 bg-white text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]'
                            }`}
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            <span>{isSaved ? t(language, 'saved') : t(language, 'save')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              play('cardOpen');
                              onSelectOpportunity(opp.id);
                            }}
                            className="aurora-cta-bg min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-6 text-xs font-bold text-white shadow-lg shadow-cyan-500/25 hover:brightness-110 whitespace-nowrap"
                          >
                            <span>
                              {isRegistered ? 'View Pass & Details' : t(language, 'participate')}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })()}
            </section>
          )}

          {/* 4. Super-Match Radar (Powered by Launch Points!) */}
          <section aria-labelledby="radar-heading">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2
                id="radar-heading"
                className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <Radar className="w-4 h-4 text-[#22D3EE]" />
                <span>Super-Match Radar · Skill-Stretch Gems</span>
              </h2>
              {radarUnlocked && (
                <span className="text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                  Unlocked via Launch Points
                </span>
              )}
            </div>

            {radarUnlocked ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {radarGems.map((m) => (
                  <button
                    key={m.opportunity.id}
                    type="button"
                    onClick={() => onSelectOpportunity(m.opportunity.id)}
                    className="glass-surface rounded-2xl border border-[#22D3EE]/30 bg-white/85 p-4 text-left transition hover:border-[#22D3EE] dark:bg-slate-900/70"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                        {m.opportunity.category} · {m.opportunity.city}
                      </span>
                      <span className="font-mono-tabular font-bold text-[#2DD4BF]">{m.score}%</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                      {m.opportunity.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#A16207] dark:text-[#FACC15]">
                      1 skill away: learn {m.missingSkills[0]} to hit 95%+ fit
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="glass-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/80 p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE]">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Unlock high-growth opportunities 1 skill away from your ideal fit
                    </div>
                    <p className="mt-0.5 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                      Redeem 40 Launch Points to reveal your personal Skill-Stretch Radar on Home.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={profile.points < 40}
                  onClick={() => onRedeemPerk('radar-boost')}
                  className="aurora-cta-bg min-h-[42px] shrink-0 rounded-xl px-4 text-xs font-semibold text-white shadow-sm disabled:opacity-45 whitespace-nowrap"
                >
                  {profile.points >= 40 ? 'Unlock Radar (40 pts)' : `Need ${40 - profile.points} pts`}
                </button>
              </div>
            )}
          </section>

          {/* 5. Closing Soon Strip */}
          <section aria-labelledby="closing-soon-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="closing-soon-heading"
                className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <Clock className="w-4 h-4 text-[#F97316]" />
                <span>{t(language, 'closingSoon')}</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {closingSoon.map((m) => {
                const cd = formatDeadlineCountdown(m.opportunity.deadlineISO);
                const left = Math.max(0, m.opportunity.totalSpots - m.opportunity.registeredCount);
                const cat = CATEGORY_MAP[m.opportunity.category];
                return (
                  <button
                    key={m.opportunity.id}
                    type="button"
                    onClick={() => onSelectOpportunity(m.opportunity.id)}
                    className="glass-surface flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/85 p-4 text-left transition hover:border-[#F97316]/50 dark:border-slate-800/90 dark:bg-slate-900/70"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold" style={{ color: cat.accentHex }}>
                          {m.opportunity.category}
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#F97316]">
                          {cd.label}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                        {m.opportunity.title}
                      </h3>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-900/65 dark:text-[#94A3B8]">
                      <span>{m.opportunity.city}</span>
                      <span className="font-mono-tabular">{left} left</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6. Trending in Your City Carousel */}
          <section aria-labelledby="trending-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="trending-heading"
                className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <TrendingUp className="w-4 h-4 text-[#2DD4BF]" />
                <span>
                  {t(language, 'trendingInCity')} {profile.city}
                </span>
              </h2>
              <button
                type="button"
                onClick={onOpenExplore}
                className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
              >
                Explore all
              </button>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory">
              {trendingInCity.map((m) => (
                <div key={m.opportunity.id} className="w-[300px] sm:w-[340px] shrink-0 snap-start">
                  <OpportunityCard
                    match={m}
                    isSaved={savedSet.has(m.opportunity.id)}
                    isRegistered={regSet.has(m.opportunity.id)}
                    isCompared={cmpSet.has(m.opportunity.id)}
                    language={language}
                    reducedMotion={reducedMotion}
                    currency={currency}
                    collectionBoards={collectionBoards}
                    deadlineReminder={deadlineReminders[m.opportunity.id]}
                    onSetDeadlineReminder={onSetDeadlineReminder}
                    onAddToBoard={onAddToBoard}
                    onSelect={onSelectOpportunity}
                    onToggleSave={onToggleSave}
                    onToggleCompare={onToggleCompare}
                    onOpenCityPage={onOpenCityPage}
                    onReportListing={onReportListing}
                    onToast={onToast}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 7. New Today Row */}
          {newToday.length > 0 && (
            <section aria-labelledby="new-today-heading">
              <h2
                id="new-today-heading"
                className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <Sparkles className="w-4 h-4 text-[#EC4899]" />
                <span>{t(language, 'newToday')}</span>
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {newToday.map((m) => (
                  <button
                    key={m.opportunity.id}
                    type="button"
                    onClick={() => onSelectOpportunity(m.opportunity.id)}
                    className="glass-surface flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/80 p-3.5 text-left transition hover:border-[#22D3EE]/50 dark:border-slate-800/90 dark:bg-slate-900/60"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#EC4899]">
                        {m.opportunity.category} · {m.opportunity.city}
                      </div>
                      <div className="mt-0.5 truncate font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {m.opportunity.title}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF] shrink-0">
                      {m.score}%
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 8. Main Personalized Feed */}
          <section aria-labelledby="for-you-heading">
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="for-you-heading"
                className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {t(language, 'forYouFeed')}
              </h2>
              <span className="text-xs text-slate-900/60 dark:text-[#94A3B8] sm:hidden">
                Swipe card right to save
              </span>
            </div>

            {filteredMatches.length === 0 ? (
              <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-8 text-center dark:border-slate-800/90 dark:bg-slate-900/60">
                <p className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {t(language, 'emptyTitle')}
                </p>
                <button
                  type="button"
                  onClick={() => setQuickFilter('all')}
                  className="mt-3 rounded-xl aurora-cta-bg px-4 py-2 text-xs font-semibold text-white"
                >
                  {t(language, 'resetFilters')}
                </button>
              </div>
            ) : (
              <motion.div
                layout={!reducedMotion}
                className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
              >
                {mainFeed.map((m) => (
                  <OpportunityCard
                    key={m.opportunity.id}
                    match={m}
                    isSaved={savedSet.has(m.opportunity.id)}
                    isRegistered={regSet.has(m.opportunity.id)}
                    isCompared={cmpSet.has(m.opportunity.id)}
                    language={language}
                    enableSwipe={true}
                    reducedMotion={reducedMotion}
                    currency={currency}
                    collectionBoards={collectionBoards}
                    deadlineReminder={deadlineReminders[m.opportunity.id]}
                    onSetDeadlineReminder={onSetDeadlineReminder}
                    onAddToBoard={onAddToBoard}
                    onSelect={onSelectOpportunity}
                    onToggleSave={onToggleSave}
                    onToggleCompare={onToggleCompare}
                    onDismiss={onDismiss}
                    onOpenCityPage={onOpenCityPage}
                    onReportListing={onReportListing}
                    onToast={onToast}
                  />
                ))}
              </motion.div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
