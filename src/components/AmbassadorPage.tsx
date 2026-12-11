import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BadgeCheck,
  Check,
  CheckCircle2,
  Copy,
  Megaphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { AMBASSADOR_TIERS } from '../data/earningData';
import { useSound } from '../hooks/useSound';
import { AmbassadorApplication, IndiaCity, UserProfile } from '../types/launchpad';
import { IndiaLocationPicker } from './IndiaLocationPicker';

interface AmbassadorPageProps {
  profile: UserProfile;
  application: AmbassadorApplication;
  reducedMotion: boolean;
  customCities?: IndiaCity[];
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onRequestMissingCity?: (payload: { name: string; state: string; district: string }) => Promise<boolean> | boolean;
  onSubmitApplication: (
    data: Omit<AmbassadorApplication, 'status' | 'submittedAtISO'>
  ) => void;
  onCopyReferralLink: () => void;
}

export const AmbassadorPage: React.FC<AmbassadorPageProps> = ({
  profile,
  application,
  reducedMotion,
  customCities = [],
  isAuthenticated = true,
  onRequireAuth,
  onRequestMissingCity,
  onSubmitApplication,
  onCopyReferralLink,
}) => {
  const { play } = useSound();
  const [tier, setTier] = useState<AmbassadorApplication['tier']>(
    application.tier || 'Campus Envoy'
  );
  const [collegeOrOrg, setCollegeOrOrg] = useState(
    application.collegeOrOrg || profile.college || ''
  );
  const [city, setCity] = useState(application.city || profile.city || 'Bengaluru');
  const [socialHandle, setSocialHandle] = useState(
    application.socialHandle || `@${profile.username}`
  );
  const [motivation, setMotivation] = useState(application.motivation || '');
  const [copiedRef, setCopiedRef] = useState(false);

  const referralCount = profile.referralCount ?? profile.referralHistory?.length ?? 0;
  const isEnrolled = application.status === 'submitted' || application.status === 'approved';
  const referralUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${profile.referralCode}`
      : `/?ref=${profile.referralCode}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collegeOrOrg.trim() || !motivation.trim()) {
      play('warning');
      return;
    }
    onSubmitApplication({
      tier,
      collegeOrOrg: collegeOrOrg.trim(),
      city: city.trim() || profile.city,
      socialHandle: socialHandle.trim() || `@${profile.username}`,
      motivation: motivation.trim(),
    });
  };

  const handleCopy = async () => {
    play('save');
    try {
      await navigator.clipboard.writeText(referralUrl);
    } catch {
      // Fallback ignored
    }
    setCopiedRef(true);
    onCopyReferralLink();
    window.setTimeout(() => setCopiedRef(false), 2000);
  };

  return (
    <div className="space-y-7 pb-12">
      {/* Hero Banner */}
      <motion.section
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="glass-surface relative overflow-hidden rounded-3xl border border-[#7C3AED]/30 bg-white/85 p-6 sm:p-7 backdrop-blur-xl dark:border-[#22D3EE]/25 dark:bg-slate-900/75"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/15 px-3 py-1 text-[11px] font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                <Megaphone className="w-3.5 h-3.5" />
                <span>Launchpad Ambassador Program</span>
              </span>
              {isEnrolled ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2DD4BF]/15 px-3 py-1 text-[11px] font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>{application.tier} · Active</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FACC15]/15 px-3 py-1 text-[11px] font-bold text-[#A16207] dark:text-[#FACC15]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+50 Welcome Points on Apply</span>
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Lead Builders in {profile.city} & Unlock Multiplier Perks
            </h1>
            <p className="text-sm text-slate-900/70 dark:text-[#94A3B8]">
              Host campus jams, curate city-wide opportunities, and climb from Campus Envoy to Regional Lead with recurring stipends and Organiser Pro access.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-white/10 dark:bg-white/[0.04] shrink-0 min-w-[220px] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="opacity-70">Your Referrals</span>
              <span className="font-mono-tabular font-bold text-[#EC4899]">
                {referralCount} joined
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
              <div
                className="aurora-cta-bg h-full rounded-full transition-all"
                style={{ width: `${Math.min(100, (referralCount / 15) * 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] opacity-65 font-mono-tabular">
              <span>Envoy (0+)</span>
              <span>Captain (5+)</span>
              <span>Lead (15+)</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Tier Perks Cards */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Ambassador Tiers & Perks
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AMBASSADOR_TIERS.map((item) => {
            const selected = tier === item.name;
            return (
              <div
                key={item.name}
                onClick={() => {
                  if (!isEnrolled) {
                    play('tap');
                    setTier(item.name);
                  }
                }}
                className={`glass-surface cursor-pointer rounded-3xl border p-5 transition space-y-3 ${
                  selected
                    ? 'border-[#22D3EE] bg-white/95 shadow-lg dark:border-[#22D3EE]/60 dark:bg-slate-900/85'
                    : 'border-slate-200/90 bg-white/80 dark:border-slate-800/90 dark:bg-slate-900/65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-950"
                    style={{ background: item.accent }}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>{item.name}</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                    {item.multiplier}
                  </span>
                </div>

                <div className="text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
                  Milestone: {item.requirement}
                </div>

                <ul className="space-y-2 pt-1">
                  {item.perks.map((perk) => (
                    <li
                      key={perk}
                      className="flex items-start gap-2 text-xs text-slate-900/80 dark:text-slate-300"
                    >
                      <Check
                        className="w-4 h-4 shrink-0 mt-0.5"
                        style={{ color: item.accent }}
                      />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Application Form or Enrolled Card */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        {isEnrolled ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Welcome to the Launchpad Ambassador Guild!
                  </h2>
                  <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                    Tier: <strong>{application.tier}</strong> · Campus/Org:{' '}
                    <strong>{application.collegeOrOrg}</strong> · City:{' '}
                    <strong>{application.city}</strong>
                  </p>
                </div>
              </div>
              <span className="rounded-xl bg-[#2DD4BF]/15 px-3 py-1.5 font-mono-tabular text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                +50 Welcome Bonus Credited
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.03] p-4 text-xs dark:border-white/10 dark:bg-white/[0.04] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Grow your referral count to unlock City Captain
                </div>
                <div className="mt-0.5 truncate font-mono-tabular opacity-70">{referralUrl}</div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="aurora-cta-bg min-h-[38px] shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white"
              >
                {copiedRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedRef ? 'Copied Link!' : 'Copy Ambassador Link'}</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Apply to Become a Launchpad Ambassador
                </h2>
                <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                  Takes under 30 seconds. Receive instant Campus Envoy activation and +50 Launch Points.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                <Users className="w-4 h-4" />
                Campus & city leads across India
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  Starting Track
                </label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value as AmbassadorApplication['tier'])}
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-white/15 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {AMBASSADOR_TIERS.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} ({t.multiplier})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  College, Club, or Community
                </label>
                <input
                  type="text"
                  required
                  value={collegeOrOrg}
                  onChange={(e) => setCollegeOrOrg(e.target.value)}
                  placeholder="e.g. RV College of Engineering / Design Guild"
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <IndiaLocationPicker
                  label="City Hub"
                  value={city}
                  selectedMode="city"
                  allowAnywhere={false}
                  allowOnline={false}
                  compact
                  customCities={customCities}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={onRequireAuth}
                  onRequestMissingCity={onRequestMissingCity}
                  onPlayClick={() => play('tap')}
                  onSelect={(sel) => {
                    if (sel.city) setCity(sel.city);
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  Social / Community Handle
                </label>
                <input
                  type="text"
                  value={socialHandle}
                  onChange={(e) => setSocialHandle(e.target.value)}
                  placeholder="@handle or LinkedIn URL"
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                How would you grow Launchpad in your campus or city?
              </label>
              <textarea
                rows={3}
                required
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Share a quick pitch—e.g. hosting monthly build nights, sharing verified bounties with our tech society..."
                className="mt-1.5 w-full rounded-xl border border-slate-900/15 bg-white p-3 text-sm text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <button
              type="submit"
              className="aurora-cta-bg min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-md hover:brightness-110 transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>Submit Ambassador Application (+50 pts)</span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
