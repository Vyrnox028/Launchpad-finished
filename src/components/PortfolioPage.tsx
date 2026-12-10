import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  CalendarCheck,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Flame,
  Globe,
  Layers,
  MapPin,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { BADGE_DEFINITIONS } from '../data/categories';
import { PROFILE_FRAMES } from '../data/earningData';
import { AVATAR_PRESETS } from '../data/themes';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import {
  OpportunityMatch,
  RegistrationRecord,
  UserProfile,
} from '../types/launchpad';
import { getUserRank } from '../utils/matching';

interface PortfolioPageProps {
  profile: UserProfile;
  allMatches: OpportunityMatch[];
  registrations: RegistrationRecord[];
  reducedMotion: boolean;
  isSharedView?: boolean;
  onExitSharedView?: () => void;
  onOpenCertificate: (reg: RegistrationRecord) => void;
  onSelectOpportunity: (id: string) => void;
  onOpenMyEvents: () => void;
  onOpenProfileSettings: () => void;
  onToast: (msg: string) => void;
}

const BADGE_ICONS: Record<string, React.ReactNode> = {
  Rocket: <Rocket className="w-5 h-5" />,
  Compass: <Compass className="w-5 h-5" />,
  CalendarCheck: <CalendarCheck className="w-5 h-5" />,
  Award: <Award className="w-5 h-5" />,
  ShieldCheck: <ShieldCheck className="w-5 h-5" />,
};

export const PortfolioPage: React.FC<PortfolioPageProps> = ({
  profile,
  allMatches,
  registrations,
  reducedMotion,
  isSharedView = false,
  onExitSharedView,
  onOpenCertificate,
  onSelectOpportunity,
  onOpenMyEvents,
  onOpenProfileSettings,
  onToast,
}) => {
  const { formatDate, themeDef } = useSettings();
  const { play } = useSound();
  const [copiedUrl, setCopiedUrl] = useState(false);

  const matchLookup = useMemo(() => {
    const map = new Map<string, OpportunityMatch>();
    allMatches.forEach((m) => map.set(m.opportunity.id, m));
    return map;
  }, [allMatches]);

  const completedTimeline = useMemo(() => {
    return registrations
      .filter((r) => r.status === 'completed')
      .sort((a, b) => {
        const ta = new Date(a.completedAtISO || a.registeredAtISO).getTime();
        const tb = new Date(b.completedAtISO || b.registeredAtISO).getTime();
        return tb - ta;
      });
  }, [registrations]);

  const level = Math.floor(profile.points / 100) + 1;
  const levelPct = profile.points % 100;
  const rank = getUserRank(profile.points);
  const activeAvatar =
    AVATAR_PRESETS.find((a) => a.id === profile.avatarId) || AVATAR_PRESETS[0];
  const activeFrame = PROFILE_FRAMES.find((f) => f.id === profile.activeAvatarFrame);

  const portfolioUrl = `${window.location.origin}/?portfolio=${encodeURIComponent(
    profile.username || 'builder'
  )}`;

  const whatsappPortfolioShare = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${profile.name}'s Launchpad Portfolio (${rank} · Level ${level}) with ${completedTimeline.length} verified certificates: ${portfolioUrl}`
  )}`;

  const handleCopyPortfolioUrl = async () => {
    play('save');
    try {
      await navigator.clipboard.writeText(portfolioUrl);
    } catch {
      // Fallback ignored
    }
    setCopiedUrl(true);
    onToast('Public portfolio link copied!');
    window.setTimeout(() => setCopiedUrl(false), 2200);
  };

  const containerMotion = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <div className="space-y-7 pb-12">
      {/* Shared Link Preview Banner */}
      {isSharedView && (
        <div className="glass-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#0891B2] dark:text-[#22D3EE]">
            <Globe className="w-4 h-4" />
            <span>
              Viewing shared public portfolio for <strong>@{profile.username}</strong>
            </span>
          </div>
          {onExitSharedView && (
            <button
              type="button"
              onClick={() => {
                play('tap');
                onExitSharedView();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white/85 px-3 py-1.5 font-semibold text-[#0F172A] dark:border-white/15 dark:bg-white/10 dark:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Mission Control</span>
            </button>
          )}
        </div>
      )}

      {/* Shareable URL Bar */}
      <motion.section
        {...containerMotion}
        className="glass-surface flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/75 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE]">
            <Globe className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider opacity-65">
              Public Shareable Portfolio URL
            </div>
            <div className="truncate font-mono-tabular text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {portfolioUrl}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyPortfolioUrl}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#22D3EE] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC] whitespace-nowrap"
          >
            {copiedUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>Copied URL</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <a
            href={whatsappPortfolioShare}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => play('tap')}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 text-xs font-semibold text-white transition hover:brightness-110 whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Share on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => {
              play('tap');
              onOpenProfileSettings();
            }}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white/80 px-3 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC] whitespace-nowrap"
          >
            <span>Edit Profile</span>
          </button>
        </div>
      </motion.section>

      {/* Portfolio Identity Hero */}
      <motion.section
        {...containerMotion}
        className="glass-surface overflow-hidden rounded-3xl border border-slate-200/90 bg-white/85 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/75"
      >
        <div
          className="relative h-32 sm:h-40 w-full p-5 flex items-start justify-between"
          style={{
            background:
              profile.bannerGradient ||
              `linear-gradient(120deg, ${themeDef.defaultAccent} 0%, ${themeDef.accentSecondary} 100%)`,
          }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md border border-white/20">
            <BadgeCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Verified Launchpad Portfolio</span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 font-mono-tabular text-xs font-bold text-[#FACC15] backdrop-blur-md border border-white/20">
            <Trophy className="w-3.5 h-3.5" />
            <span>{rank} · Lv.{level}</span>
          </span>
        </div>

        <div className="px-5 pb-6 sm:px-7 sm:pb-7 -mt-12 relative">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              {profile.customAvatarDataUrl ? (
                <img
                  src={profile.customAvatarDataUrl}
                  alt={profile.name}
                  className={`h-24 w-24 rounded-3xl object-cover border-4 border-white dark:border-[#070B14] shadow-xl ${
                    activeFrame ? activeFrame.ringClass : ''
                  }`}
                />
              ) : (
                <div
                  className={`flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-white dark:border-[#070B14] text-4xl text-white shadow-xl ${
                    activeFrame ? activeFrame.ringClass : ''
                  }`}
                  style={{ background: activeAvatar.gradient }}
                >
                  {activeAvatar.glyph}
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {profile.name}
                  </h1>
                  <span className="font-mono-tabular text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                    @{profile.username}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#22D3EE]" />
                    {profile.city}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F97316]">
                    <Flame className="w-3.5 h-3.5" />
                    <span className="font-mono-tabular">{profile.streakDays}d</span> streak
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    {profile.interests.slice(0, 4).join(' · ')}
                  </span>
                </div>
              </div>
            </div>

            {/* Level XP Pill */}
            <div className="w-full lg:w-64 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                <span className="font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                  {rank} · Level {level}
                </span>
                <span className="opacity-70">{levelPct}/100 XP</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                <div
                  className="aurora-cta-bg h-full rounded-full transition-all duration-500"
                  style={{ width: `${levelPct}%` }}
                />
              </div>
            </div>
          </div>

          {profile.bio && (
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-900/80 dark:text-slate-300">
              {profile.bio}
            </p>
          )}

          {/* Social links if present */}
          {(profile.socialLinks.github ||
            profile.socialLinks.linkedin ||
            profile.socialLinks.portfolio) && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {profile.socialLinks.github && (
                <a
                  href={profile.socialLinks.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-900/10 bg-slate-900/[0.03] px-2.5 py-1 font-medium hover:border-[#22D3EE] dark:border-white/10 dark:bg-white/5"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {profile.socialLinks.linkedin && (
                <a
                  href={profile.socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-900/10 bg-slate-900/[0.03] px-2.5 py-1 font-medium hover:border-[#22D3EE] dark:border-white/10 dark:bg-white/5"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {profile.socialLinks.portfolio && (
                <a
                  href={profile.socialLinks.portfolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-900/10 bg-slate-900/[0.03] px-2.5 py-1 font-medium hover:border-[#22D3EE] dark:border-white/10 dark:bg-white/5"
                >
                  <span>Website</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          {/* Tabular Summary Strip */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3 border-t border-slate-200/80 pt-5 dark:border-slate-800/90">
            <div>
              <div className="text-[11px] opacity-65">Completed Quests</div>
              <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#2DD4BF]">
                {completedTimeline.length}
              </div>
            </div>
            <div>
              <div className="text-[11px] opacity-65">Launch Points</div>
              <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#FACC15]">
                {profile.points}
              </div>
            </div>
            <div>
              <div className="text-[11px] opacity-65">Badges Earned</div>
              <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#0EA5E9]">
                {profile.unlockedBadges.length}/{BADGE_DEFINITIONS.length}
              </div>
            </div>
            <div>
              <div className="text-[11px] opacity-65">Verified Skills</div>
              <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#EC4899]">
                {profile.skills.length}
              </div>
            </div>
            <div>
              <div className="text-[11px] opacity-65">Friends Invited</div>
              <div className="mt-0.5 font-display font-mono-tabular text-xl font-bold text-[#A855F7] flex items-center gap-1">
                <UserPlus className="w-4 h-4" />
                <span>{profile.referralCount ?? profile.referralHistory?.length ?? 0}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Badges & Verified Skills Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Badges Showcase */}
        <motion.section
          {...containerMotion}
          className="lg:col-span-6 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
              <Award className="w-5 h-5 text-[#FACC15]" />
              <span>Badges & Honours</span>
            </h2>
            <span className="font-mono-tabular text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
              {profile.unlockedBadges.length} unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {BADGE_DEFINITIONS.map((badge) => {
              const unlocked = profile.unlockedBadges.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    unlocked
                      ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/10'
                      : 'border-slate-200/80 bg-slate-900/[0.02] opacity-55 dark:border-white/10 dark:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        unlocked
                          ? 'aurora-cta-bg text-white shadow-sm'
                          : 'bg-slate-900/10 text-slate-500 dark:bg-white/10 dark:text-slate-400'
                      }`}
                    >
                      {BADGE_ICONS[badge.iconName] || <Award className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        <span>{badge.name}</span>
                        {unlocked && <BadgeCheck className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug opacity-75">
                        {badge.description}
                      </p>
                      <div className="mt-1 font-mono-tabular text-[10px] font-semibold opacity-70">
                        {unlocked ? 'Earned' : `Unlocks at ${badge.pointsRequired} pts`}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Verified Skills */}
        <motion.section
          {...containerMotion}
          className="lg:col-span-6 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
              <Layers className="w-5 h-5 text-[#22D3EE]" />
              <span>Skills & Proficiency</span>
            </h2>
            <span className="font-mono-tabular text-xs opacity-70">
              {profile.skills.length} active
            </span>
          </div>

          {profile.skills.length === 0 ? (
            <p className="text-xs opacity-70 py-6 text-center">
              Add skills in Profile to showcase them on your portfolio.
            </p>
          ) : (
            <div className="space-y-3">
              {profile.skills.map((skill) => {
                const lvl = profile.skillProficiency[skill] ?? 70;
                return (
                  <div
                    key={skill}
                    className="rounded-2xl border border-slate-200/80 bg-white/60 p-3 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#0F172A] dark:text-[#F8FAFC]">{skill}</span>
                      <span className="font-mono-tabular text-[#0284C7] dark:text-[#38BDF8]">
                        {lvl}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                      <div
                        className="aurora-cta-bg h-full rounded-full transition-all duration-500"
                        style={{ width: `${lvl}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>
      </div>

      {/* Completed Opportunities Timeline & Certificates */}
      <motion.section
        {...containerMotion}
        className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-7 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
              <Sparkles className="w-5 h-5 text-[#2DD4BF]" />
              <span>Completed Opportunities Timeline</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-900/70 dark:text-[#94A3B8]">
              Chronological proof-of-work with downloadable, link-verified Launchpad certificates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              play('tap');
              onOpenMyEvents();
            }}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white/80 px-3.5 text-xs font-semibold text-[#0F172A] hover:border-[#22D3EE] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC] whitespace-nowrap"
          >
            <CalendarCheck className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>Manage Events</span>
          </button>
        </div>

        {completedTimeline.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/80 p-8 text-center dark:border-white/15">
            <Award className="mx-auto w-8 h-8 text-[#22D3EE]" />
            <p className="mt-2 text-sm font-semibold">No completed opportunities yet</p>
            <p className="mt-1 text-xs opacity-70">
              Mark any registered opportunity as completed in My Events to unlock your Verified Certificate and add it here.
            </p>
            <button
              type="button"
              onClick={onOpenMyEvents}
              className="aurora-cta-bg mt-4 min-h-[38px] rounded-xl px-4 text-xs font-semibold text-white"
            >
              Open My Events
            </button>
          </div>
        ) : (
          <div className="relative pl-6 space-y-5 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-[#22D3EE] before:via-[#7C3AED] before:to-[#EC4899]">
            {completedTimeline.map((reg, idx) => {
              const matched = matchLookup.get(reg.opportunityId);
              const opp = matched?.opportunity;
              const organiserName =
                opp?.organiser.name || reg.organiserName || 'Verified Organiser';
              const certId =
                reg.certificateId ||
                reg.ticketCode ||
                `LP-CERT-${reg.id.slice(-6).toUpperCase()}`;
              const completedDate = formatDate(reg.completedAtISO || reg.registeredAtISO);

              return (
                <motion.div
                  key={reg.id}
                  initial={reducedMotion ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: reducedMotion ? 0 : idx * 0.06, duration: 0.25 }}
                  className="relative rounded-2xl border border-slate-200/90 bg-white/75 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  {/* Timeline Node */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[22px] top-6 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#2DD4BF] shadow dark:border-[#070B14]"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                          {completedDate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                          <BadgeCheck className="w-3.5 h-3.5" />
                          Verified
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-[11px] opacity-70">
                          {certId}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => opp && onSelectOpportunity(opp.id)}
                        className="font-display text-base sm:text-lg font-bold text-left text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#22D3EE] transition-colors"
                      >
                        {reg.opportunityTitle}
                      </button>

                      <div className="text-xs text-slate-900/70 dark:text-[#94A3B8]">
                        Hosted by <strong className="text-[#0F172A] dark:text-slate-200">{organiserName}</strong>
                        {opp ? ` · ${opp.category} · ${opp.city}` : ''}
                      </div>

                      {opp && opp.requiredSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {opp.requiredSkills.slice(0, 4).map((sk) => (
                            <span
                              key={sk}
                              className="rounded-lg bg-slate-900/5 px-2 py-0.5 text-[11px] font-medium dark:bg-white/10"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        play('cardOpen');
                        onOpenCertificate(reg);
                      }}
                      className="aurora-cta-bg min-h-[40px] shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-md shadow-[#0EA5E9]/20 hover:brightness-110 transition whitespace-nowrap"
                    >
                      <Award className="w-4 h-4" />
                      <span>View Certificate</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {(profile.unlockedStoreCerts || []).length > 0 && (
          <div className="border-t border-slate-200/80 pt-4 dark:border-white/10 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
              Rewards Store Verified Credentials
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(profile.unlockedStoreCerts || []).map((certTitle) => (
                <div
                  key={certTitle}
                  className="flex items-center gap-3 rounded-2xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 p-3.5 text-xs"
                >
                  <BadgeCheck className="w-5 h-5 text-[#2DD4BF] shrink-0" />
                  <div>
                    <div className="font-display font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {certTitle}
                    </div>
                    <div className="text-[11px] opacity-70">
                      Issued by Launchpad Rewards · Verified Credential
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.section>
    </div>
  );
};
