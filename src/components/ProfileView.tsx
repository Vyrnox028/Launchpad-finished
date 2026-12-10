import React, { useMemo, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Link as LinkIcon,
  Lock,
  MessageCircle,
  Moon,
  Plus,
  Rocket,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react';
import {
  BADGE_DEFINITIONS,
  EVENT_TYPES,
  INTEREST_CATEGORIES,
} from '../data/categories';
import { PROFILE_FRAMES } from '../data/earningData';
import { AVATAR_PRESETS, BANNER_PRESETS } from '../data/themes';
import { useSettings } from '../context/SettingsContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useSound } from '../hooks/useSound';
import { LANGUAGE_OPTIONS, t } from '../i18n/translations';
import {
  AccessibilitySettings,
  EventType,
  IndiaCity,
  InterestCategory,
  LanguageCode,
  OpportunityMatch,
  RegistrationRecord,
  UserProfile,
} from '../types/launchpad';
import { IndiaLocationPicker } from './IndiaLocationPicker';

interface ProfileViewProps {
  profile: UserProfile;
  allMatches: OpportunityMatch[];
  registrations: RegistrationRecord[];
  savedCount: number;
  theme?: 'dark' | 'light';
  language: LanguageCode;
  accessibility: AccessibilitySettings;
  onUpdateProfile: (next: UserProfile) => void;
  onToggleTheme?: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onUpdateAccessibility: (next: AccessibilitySettings) => void;
  onSelectOpportunity: (id: string) => void;
  onOpenSafetySheet: () => void;
  onOpenOrganiserStudio: () => void;
  onOpenPortfolio?: () => void;
  onOpenPerks: () => void;
  onRerunOnboarding: () => void;
  onReferralCopied?: () => void;
  onSimulateFriendJoin?: () => void;
  onToast: (msg: string) => void;
  customCities?: IndiaCity[];
  onRequestMissingCity?: (payload: { name: string; state: string; district: string }) => Promise<boolean>;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  allMatches,
  registrations,
  savedCount,
  language,
  accessibility,
  onUpdateProfile,
  onChangeLanguage,
  onUpdateAccessibility,
  onSelectOpportunity,
  onOpenSafetySheet,
  onOpenOrganiserStudio,
  onOpenPortfolio,
  onOpenPerks,
  onRerunOnboarding,
  onReferralCopied,
  onSimulateFriendJoin,
  onToast,
  customCities = [],
  onRequestMissingCity,
  isAuthenticated = true,
  onRequireAuth,
}) => {
  const { resolvedTheme, toggleDaybreakWithReveal } = useSettings();
  const { play } = useSound();
  const [newSkill, setNewSkill] = useState('');
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [publicPreviewOpen, setPublicPreviewOpen] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const level = Math.floor(profile.points / 100) + 1;
  const levelProgress = profile.points % 100;
  const activeAvatar =
    AVATAR_PRESETS.find((a) => a.id === profile.avatarId) || AVATAR_PRESETS[0];
  const activeFrame = PROFILE_FRAMES.find((f) => f.id === profile.activeAvatarFrame);

  const completenessSteps = useMemo(() => {
    return [
      { label: 'Add display bio', done: profile.bio.trim().length > 12 },
      { label: 'Pick 3+ interests', done: profile.interests.length >= 3 },
      { label: 'Add 3+ skills', done: profile.skills.length >= 3 },
      {
        label: 'Add a portfolio or social link',
        done: Boolean(profile.socialLinks.github || profile.socialLinks.portfolio || profile.socialLinks.linkedin),
      },
      { label: 'Complete 1+ registration', done: registrations.length > 0 },
    ];
  }, [profile.bio, profile.interests.length, profile.skills.length, profile.socialLinks, registrations.length]);

  const completenessPct = Math.round(
    (completenessSteps.filter((s) => s.done).length / completenessSteps.length) * 100
  );

  const growthOpportunities = useMemo(() => {
    return allMatches
      .filter((m) => m.missingSkills.length > 0 && m.missingSkills.length <= 2)
      .slice(0, 3);
  }, [allMatches]);

  const toggleInterest = (cat: InterestCategory) => {
    const exists = profile.interests.includes(cat);
    play(exists ? 'chipDeselect' : 'chipSelect');
    const next = exists
      ? profile.interests.filter((c) => c !== cat)
      : [...profile.interests, cat];
    onUpdateProfile({ ...profile, interests: next });
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!profile.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      play('chipSelect');
      onUpdateProfile({
        ...profile,
        skills: [...profile.skills, trimmed],
        skillProficiency: { ...profile.skillProficiency, [trimmed]: 70 },
      });
    }
    setNewSkill('');
  };

  const removeSkill = (skill: string) => {
    play('chipDeselect');
    onUpdateProfile({
      ...profile,
      skills: profile.skills.filter((s) => s !== skill),
    });
  };

  const toggleEventType = (type: EventType) => {
    const exists = profile.preferences.eventTypes.includes(type);
    play(exists ? 'chipDeselect' : 'chipSelect');
    const next = exists
      ? profile.preferences.eventTypes.filter((e) => e !== type)
      : [...profile.preferences.eventTypes, type];
    onUpdateProfile({
      ...profile,
      preferences: { ...profile.preferences, eventTypes: next },
    });
  };

  const copyReferral = async () => {
    play('save');
    const link = `${window.location.origin}/?ref=${profile.referralCode}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Fallback ignored
    }
    onReferralCopied?.();
    onToast('Referral invite link copied! (+25 pts)');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        play('save');
        onUpdateProfile({ ...profile, customAvatarDataUrl: reader.result });
        onToast('Profile avatar updated');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-7 pb-10">
      {/* Cover Banner + Identity Card */}
      <section className="glass-surface overflow-hidden rounded-3xl border border-slate-200/90 bg-white/85 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70">
        <div
          className="relative h-28 sm:h-36 w-full p-4 flex items-end justify-end"
          style={{
            background:
              profile.bannerGradient ||
              'linear-gradient(120deg, #4F46E5 0%, #7C3AED 45%, #EC4899 100%)',
          }}
        >
          <div className="flex flex-wrap gap-1.5">
            {BANNER_PRESETS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  play('tap');
                  onUpdateProfile({ ...profile, bannerGradient: b.gradient });
                }}
                aria-label={`Use ${b.label} banner`}
                className={`h-6 w-6 rounded-full border-2 transition ${
                  profile.bannerGradient === b.gradient ? 'border-white scale-110' : 'border-white/50'
                }`}
                style={{ background: b.gradient }}
              />
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-7 -mt-12 relative">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="relative">
                {profile.customAvatarDataUrl ? (
                  <img
                    src={profile.customAvatarDataUrl}
                    alt={profile.name}
                    className={`h-20 w-20 rounded-2xl object-cover border-4 border-white dark:border-[#070B14] shadow-lg ${
                      activeFrame ? activeFrame.ringClass : ''
                    }`}
                  />
                ) : (
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white dark:border-[#070B14] text-3xl text-white shadow-lg ${
                      activeFrame ? activeFrame.ringClass : ''
                    }`}
                    style={{ background: activeAvatar.gradient }}
                  >
                    {activeAvatar.glyph}
                  </div>
                )}
                <label
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow hover:brightness-110"
                  title="Upload custom photo"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {profile.name}
                </h1>
                <p className="text-xs font-mono-tabular text-slate-900/65 dark:text-[#94A3B8]">
                  @{profile.username} · {profile.city} · {registrations.length} registered · {savedCount} saved
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenPortfolio && (
                <button
                  type="button"
                  onClick={() => {
                    play('cardOpen');
                    onOpenPortfolio();
                  }}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-3.5 text-xs font-semibold text-[#0891B2] dark:text-[#22D3EE] whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Public Portfolio</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  play('cardOpen');
                  setPublicPreviewOpen(true);
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs font-semibold text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              >
                <Eye className="w-3.5 h-3.5 text-[#22D3EE]" />
                <span>Public Preview</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  play('tap');
                  onOpenOrganiserStudio();
                }}
                className="aurora-cta-bg min-h-[42px] rounded-xl px-4 text-xs font-semibold text-white shadow-sm whitespace-nowrap"
              >
                {t(language, 'organiserStudio')}
              </button>

              <button
                type="button"
                onClick={() => {
                  play('tap');
                  onRerunOnboarding();
                }}
                className="min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs font-semibold text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC] whitespace-nowrap"
              >
                Re-run Onboarding
              </button>
            </div>
          </div>

          {/* Avatar Presets + Profile Completeness */}
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8] mb-2">
                Choose Avatar Emblem
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {AVATAR_PRESETS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      play('tap');
                      onUpdateProfile({
                        ...profile,
                        avatarId: av.id,
                        customAvatarDataUrl: undefined,
                      });
                    }}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-base text-white transition ${
                      profile.avatarId === av.id && !profile.customAvatarDataUrl
                        ? 'ring-2 ring-[#22D3EE] scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ background: av.gradient }}
                    title={av.label}
                  >
                    {av.glyph}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#0F172A] dark:text-[#F8FAFC]">Profile Completeness</span>
                <span className="font-mono-tabular text-[#2DD4BF]">{completenessPct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                <div className="aurora-cta-bg h-full rounded-full transition-all" style={{ width: `${completenessPct}%` }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {completenessSteps.map((s) => (
                  <span
                    key={s.label}
                    className={`inline-flex items-center gap-1 text-[11px] ${
                      s.done ? 'text-[#0D9488] dark:text-[#2DD4BF]' : 'text-slate-900/55 dark:text-[#94A3B8]'
                    }`}
                  >
                    {s.done ? <Check className="w-3 h-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    {s.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

        {/* Launch Points & Streak Bar */}
        <div className="mt-6 rounded-2xl border border-slate-200/90 bg-slate-900/[0.03] p-4 dark:border-slate-800/90 dark:bg-white/[0.04]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Level {level} Explorer
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-[#F97316]">
                <Flame className="w-3.5 h-3.5" />
                {profile.streakDays} day streak
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-tabular font-semibold text-[#CA8A04] dark:text-[#FACC15]">
                {profile.points} Launch Points ({100 - levelProgress} pts to Level {level + 1})
              </span>
              <button
                type="button"
                onClick={onOpenPerks}
                className="rounded-lg bg-[#0284C7] dark:bg-[#0EA5E9] px-3 py-1 text-xs font-semibold text-white hover:brightness-110"
              >
                Redeem Perks ({profile.redeemedPerks.length + profile.priorityPassBalance} active)
              </button>
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
            <div
              className="aurora-cta-bg h-full rounded-full transition-all duration-500"
              style={{ width: `${levelProgress}%` }}
            />
          </div>

          {/* Badges */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {BADGE_DEFINITIONS.map((badge) => {
              const unlocked =
                profile.unlockedBadges.includes(badge.id) || profile.points >= badge.pointsRequired;
              return (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-2.5 text-xs transition ${
                    unlocked
                      ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'border-slate-200/90 bg-white/40 opacity-50 dark:border-slate-800/90 dark:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Award
                      className={`w-4 h-4 ${
                        unlocked ? 'text-[#FACC15]' : 'text-slate-900/40 dark:text-[#94A3B8]'
                      }`}
                    />
                    {unlocked && <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />}
                  </div>
                  <div className="mt-1.5 font-semibold truncate">
                    {language === 'hi' ? badge.nameHi : badge.name}
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-75 line-clamp-2">
                    {language === 'hi' ? badge.descriptionHi : badge.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </div>
      </section>

      {/* Growth Path Roadmap */}
      {growthOpportunities.length > 0 && (
        <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#2DD4BF]" />
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t(language, 'growthPathTitle')}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Picking up 1–2 missing skills unlocks these high-impact matches.
          </p>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {growthOpportunities.map((m) => (
              <button
                key={m.opportunity.id}
                type="button"
                onClick={() => onSelectOpportunity(m.opportunity.id)}
                className="rounded-2xl border border-slate-200/90 bg-white/80 p-4 text-left transition hover:border-[#22D3EE] dark:border-slate-800/90 dark:bg-white/[0.04]"
              >
                <div className="font-mono-tabular text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                  {m.score}% match · +{m.missingSkills.length} skill to master
                </div>
                <div className="mt-1 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                  {m.opportunity.title}
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs text-[#A16207] dark:text-[#FACC15]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Learn: {m.missingSkills.join(', ')}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Privacy by Design Section */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#2DD4BF]" />
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t(language, 'privacySectionTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenSafetySheet}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t(language, 'safetyTitle')}</span>
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
          Your details stay on your device. Organisers only see what you explicitly approve at registration.
        </p>

        <div className="mt-4 divide-y divide-slate-900/10 dark:divide-white/10">
          {(
            [
              {
                key: 'hideEmail',
                label: 'Hide email address by default',
                desc: 'Keep your email hidden unless you opt in on an event registration.',
              },
              {
                key: 'hidePhone',
                label: 'Hide phone number by default',
                desc: 'Organisers never receive your phone number without per-event consent.',
              },
              {
                key: 'anonymousBrowsing',
                label: 'Anonymous discovery browsing',
                desc: 'Organisers cannot see who viewed their listing before registering.',
              },
            ] as const
          ).map((item) => {
            const active = profile.privacy[item.key];
            return (
              <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    <EyeOff className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>{item.label}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                    {item.desc}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      privacy: { ...profile.privacy, [item.key]: !active },
                    })
                  }
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                    active ? 'bg-[#2DD4BF]' : 'bg-slate-900/20 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      active ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Edit Interests, Skills, City, Preferences */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Personalization & Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              Display Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={profile.name}
              onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
              className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label htmlFor="prof-username" className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              Username
            </label>
            <input
              id="prof-username"
              type="text"
              value={profile.username}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''),
                })
              }
              className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
          </div>

          <div className="sm:col-span-2">
            <IndiaLocationPicker
              label="Home City / Town (India)"
              value={profile.city}
              selectedMode={profile.city === 'Online' ? 'online' : 'city'}
              allowAnywhere={false}
              allowOnline={false}
              customCities={customCities}
              isAuthenticated={isAuthenticated}
              onRequireAuth={onRequireAuth}
              onRequestMissingCity={onRequestMissingCity}
              onPlayClick={() => play('tap')}
              onSelect={(sel) => {
                onUpdateProfile({
                  ...profile,
                  city: sel.city,
                  state: sel.state || profile.state,
                });
                onToast(`Updated home city to ${sel.city}`);
              }}
            />
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              Email (Private by default)
            </label>
            <input
              id="prof-email"
              type="email"
              value={profile.email}
              onChange={(e) => onUpdateProfile({ ...profile, email: e.target.value })}
              className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-college" className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              College / University (Used for My College Leaderboard)
            </label>
            <input
              id="prof-college"
              type="text"
              value={profile.college || ''}
              onChange={(e) => onUpdateProfile({ ...profile, college: e.target.value })}
              placeholder="e.g. RV College of Engineering"
              className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
          </div>
        </div>

        {/* Bio & Social Links */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              Short Bio
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={profile.bio}
              onChange={(e) => onUpdateProfile({ ...profile, bio: e.target.value })}
              placeholder="Tell organisers or teammates what you love building..."
              className="mt-1.5 w-full rounded-xl border border-slate-900/15 bg-white p-3 text-xs text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                { key: 'github', label: 'GitHub URL / Handle', placeholder: 'github.com/you' },
                { key: 'linkedin', label: 'LinkedIn URL', placeholder: 'linkedin.com/in/you' },
                { key: 'portfolio', label: 'Portfolio / Website', placeholder: 'https://yoursite.dev' },
                { key: 'twitter', label: 'X / Social Handle', placeholder: '@yourhandle' },
              ] as const
            ).map((s) => (
              <div key={s.key}>
                <label className="block text-[11px] font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  {s.label}
                </label>
                <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-2.5 dark:border-slate-700/90 dark:bg-white/5">
                  <LinkIcon className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                  <input
                    type="text"
                    value={profile.socialLinks[s.key] || ''}
                    placeholder={s.placeholder}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        socialLinks: { ...profile.socialLinks, [s.key]: e.target.value },
                      })
                    }
                    className="w-full min-h-[38px] bg-transparent text-xs text-[#0F172A] focus:outline-none dark:text-[#F8FAFC]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interests & Strength Sliders */}
        <div>
          <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
            Interests & Priority Weighting
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {INTEREST_CATEGORIES.map((cat) => {
              const active = profile.interests.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleInterest(cat.id)}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-transparent text-white'
                      : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
                  }`}
                  style={
                    active
                      ? { background: `linear-gradient(135deg, ${cat.gradientFrom}, ${cat.gradientTo})` }
                      : undefined
                  }
                >
                  {language === 'hi' ? cat.labelHi : cat.id}
                </button>
              );
            })}
          </div>
          {profile.interests.length > 0 && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {profile.interests.map((cat) => {
                const strength = profile.interestStrength[cat] ?? 80;
                return (
                  <div
                    key={cat}
                    className="rounded-xl border border-slate-200/80 bg-slate-900/[0.02] px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span>{cat} Focus</span>
                      <span className="font-mono-tabular text-[#22D3EE]">{strength}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      step={5}
                      value={strength}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        play('slider', { value: val / 100 });
                        onUpdateProfile({
                          ...profile,
                          interestStrength: { ...profile.interestStrength, [cat]: val },
                        });
                      }}
                      className="mt-1 w-full accent-[#22D3EE]"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Skills & Proficiency Sliders */}
        <div>
          <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
            Skills & Self-Rated Proficiency
          </div>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {profile.skills.map((skill) => {
              const lvl = profile.skillProficiency[skill] ?? 70;
              return (
                <div
                  key={skill}
                  className="rounded-xl border border-slate-200/80 bg-[#2DD4BF]/5 px-3 py-2 dark:border-white/10"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">{skill}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-[11px] opacity-80">{lvl}%</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="rounded-full p-0.5 hover:bg-rose-500/15 hover:text-rose-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={lvl}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      play('slider', { value: val / 100 });
                      onUpdateProfile({
                        ...profile,
                        skillProficiency: { ...profile.skillProficiency, [skill]: val },
                      });
                    }}
                    className="mt-1 w-full accent-[#2DD4BF]"
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 flex gap-2 max-w-sm">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="Add another skill..."
              className="min-h-[40px] flex-1 rounded-xl border border-slate-900/15 bg-white px-3 text-xs text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
            <button
              type="button"
              onClick={addSkill}
              className="min-h-[40px] rounded-xl bg-[#0284C7] dark:bg-[#0EA5E9] px-3.5 text-xs font-semibold text-white"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preferred event types */}
        <div>
          <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
            Preferred Formats
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {EVENT_TYPES.map((et) => {
              const active = profile.preferences.eventTypes.includes(et.id);
              return (
                <button
                  key={et.id}
                  type="button"
                  onClick={() => toggleEventType(et.id)}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition ${
                    active
                      ? 'border-transparent aurora-cta-bg text-white'
                      : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
                  }`}
                >
                  {language === 'hi' ? et.labelHi : et.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Invite a Friend + Display/Accessibility/Language/PWA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invite Referral Card */}
        <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#EC4899]" />
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Invite a Friend
                </h2>
              </div>
              <span className="rounded-full bg-[#EC4899]/15 px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold text-[#DB2777] dark:text-[#F472B6]">
                {profile.referralCount ?? profile.referralHistory?.length ?? 0} joined · +
                {(profile.referralCount ?? profile.referralHistory?.length ?? 0) * 50} pts
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-900/70 dark:text-[#94A3B8]">
              Share Launchpad with teammates or classmates. Both of you earn +50 Launch Points when a friend joins via your referral link.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-slate-900/[0.03] px-3.5 py-2.5 dark:border-slate-800/90 dark:bg-white/[0.04]">
              <span className="truncate font-mono-tabular text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {`${window.location.origin}/?ref=${profile.referralCode}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyReferral}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#0284C7] dark:bg-[#0EA5E9] px-3 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Join me on Launchpad for curated hackathons, internships & verified certificates! Use my invite link for +50 Launch Points: ${window.location.origin}/?ref=${profile.referralCode}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => play('tap')}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-[11px] opacity-75">
                {profile.referralHistory && profile.referralHistory.length > 0
                  ? `Joined: ${profile.referralHistory.slice(0, 3).map((r) => `${r.friendName} (${r.city})`).join(' · ')}`
                  : 'No friends joined yet — share your invite link!'}
              </div>
              {onSimulateFriendJoin && (
                <button
                  type="button"
                  onClick={() => onSimulateFriendJoin()}
                  className="aurora-cta-bg min-h-[34px] inline-flex items-center gap-1.5 rounded-xl px-3 text-[11px] font-semibold text-white whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Simulate Friend Join (+50 pts)</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Accessibility, Theme, Language & PWA Install */}
        <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {t(language, 'accessibilityTitle')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={(e) => {
                play('tap', { x: e.clientX });
                toggleDaybreakWithReveal({ clientX: e.clientX, clientY: e.clientY });
              }}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-900/15 bg-white font-semibold text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            >
              {resolvedTheme !== 'daybreak-light' ? (
                <Sun className="w-4 h-4 text-[#FACC15]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              <span>{resolvedTheme !== 'daybreak-light' ? 'Switch to Daybreak' : 'Switch to Aurora Night'}</span>
            </button>

            <div className="flex items-center gap-2 rounded-xl border border-slate-900/15 bg-white px-3 dark:border-slate-700/90 dark:bg-white/5">
              <Globe className="w-4 h-4 text-[#22D3EE] shrink-0" />
              <select
                value={language}
                onChange={(e) => {
                  play('tap');
                  onChangeLanguage(e.target.value as LanguageCode);
                }}
                aria-label="Interface language"
                className="w-full min-h-[40px] bg-transparent text-xs font-semibold text-[#0F172A] focus:outline-none dark:bg-[#0F172A] dark:text-[#F8FAFC]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.label})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-900/75 dark:text-[#94A3B8]">Text Size</span>
            <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
              {(['normal', 'large', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => {
                    play('tick');
                    onUpdateAccessibility({ ...accessibility, textSize: sz });
                  }}
                  className={`min-h-[34px] rounded-lg px-3 font-semibold uppercase ${
                    accessibility.textSize === sz
                      ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#0EA5E9] dark:text-white'
                      : 'text-slate-900/65 dark:text-[#94A3B8]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibility.reducedMotion}
                onChange={(e) =>
                  onUpdateAccessibility({ ...accessibility, reducedMotion: e.target.checked })
                }
                className="h-4 w-4 accent-[#0EA5E9]"
              />
              <span>Reduced motion</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibility.highContrast}
                onChange={(e) =>
                  onUpdateAccessibility({ ...accessibility, highContrast: e.target.checked })
                }
                className="h-4 w-4 accent-[#0EA5E9]"
              />
              <span>High contrast</span>
            </label>
          </div>

          {/* PWA Install Button */}
          {!isInstalled && (isInstallable || isIOS) && (
            <div className="pt-1">
              {isInstallable ? (
                <button
                  type="button"
                  onClick={install}
                  className="aurora-cta-bg w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-white"
                >
                  <Download className="w-4 h-4" />
                  <span>Install Launchpad App (PWA)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide((v) => !v)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-900/15 bg-white text-xs font-semibold text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                >
                  <Rocket className="w-4 h-4 text-[#EC4899]" />
                  <span>Install on iPhone / iPad</span>
                </button>
              )}
              {showIOSGuide && (
                <p className="mt-2 text-xs text-slate-900/75 dark:text-[#94A3B8]">
                  Tap the Safari <strong>Share</strong> icon, then choose <strong>Add to Home Screen</strong>.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Public Profile Preview & Shareable Card Modal */}
      {publicPreviewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Public Profile Preview"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-900/15 bg-[#F8FAFC] shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14]">
            <div
              className="h-24 p-4 flex justify-end items-start"
              style={{
                background:
                  profile.bannerGradient ||
                  'linear-gradient(120deg, #4F46E5 0%, #7C3AED 45%, #EC4899 100%)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  play('modalClose');
                  setPublicPreviewOpen(false);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 -mt-10 space-y-4">
              <div className="flex items-end gap-3.5">
                {profile.customAvatarDataUrl ? (
                  <img
                    src={profile.customAvatarDataUrl}
                    alt={profile.name}
                    className="h-16 w-16 rounded-2xl object-cover border-4 border-white dark:border-[#070B14]"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white dark:border-[#070B14] text-2xl text-white"
                    style={{ background: activeAvatar.gradient }}
                  >
                    {activeAvatar.glyph}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {profile.name}
                  </h3>
                  <p className="text-xs font-mono-tabular text-slate-900/65 dark:text-[#94A3B8]">
                    @{profile.username} · {profile.city} · Level {level}
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-900/80 dark:text-slate-300">
                {profile.bio || 'No public bio added yet.'}
              </p>

              <div className="rounded-2xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 p-3 text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                <strong>Privacy Shield Active:</strong>{' '}
                {profile.privacy.hideEmail ? 'Email hidden' : 'Email visible'} ·{' '}
                {profile.privacy.hidePhone ? 'Phone hidden' : 'Phone visible'} ·{' '}
                {profile.privacy.anonymousBrowsing ? 'Anonymous browsing on' : 'Standard visibility'}
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-900/60 dark:text-[#94A3B8]">
                  Verified Skills ({profile.skills.length})
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {profile.skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-lg bg-slate-900/5 px-2.5 py-1 text-[11px] font-semibold dark:bg-white/10"
                    >
                      {s} ({profile.skillProficiency[s] ?? 70}%)
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    play('save');
                    const cardText = `${profile.name} (@${profile.username}) · ${profile.city}\nInterests: ${profile.interests.join(', ')}\nSkills: ${profile.skills.join(', ')}\nJoin me on Launchpad: ${window.location.origin}/?ref=${profile.referralCode}`;
                    try {
                      await navigator.clipboard.writeText(cardText);
                    } catch {
                      // ignore
                    }
                    onToast('Shareable Launchpad profile card copied!');
                  }}
                  className="aurora-cta-bg flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold text-white"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copy Shareable Card</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
