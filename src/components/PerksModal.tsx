import React from 'react';
import {
  Award,
  Check,
  Coins,
  Radar,
  Sparkles,
  Ticket,
  X,
  Zap,
} from 'lucide-react';
import { LAUNCH_PERKS } from '../data/categories';
import { LanguageCode, PerkId, UserProfile } from '../types/launchpad';

interface PerksModalProps {
  open: boolean;
  profile: UserProfile;
  language: LanguageCode;
  onClose: () => void;
  onRedeemPerk: (perkId: PerkId) => void;
  onClaimDailyCheckIn: () => void;
}

export const PerksModal: React.FC<PerksModalProps> = ({
  open,
  profile,
  language,
  onClose,
  onRedeemPerk,
  onClaimDailyCheckIn,
}) => {
  if (!open) return null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const claimedToday = profile.lastCheckInDate === todayKey;

  const perkIcon = (id: PerkId) => {
    switch (id) {
      case 'radar-boost':
        return <Radar className="w-5 h-5 text-[#22D3EE]" />;
      case 'priority-pass':
        return <Zap className="w-5 h-5 text-[#FACC15]" />;
      case 'skill-spotlight':
        return <Award className="w-5 h-5 text-[#EC4899]" />;
      case 'fee-discount':
        return <Ticket className="w-5 h-5 text-[#2DD4BF]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Launch Points & Perks Vault"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-slate-900/15 bg-[#F8FAFC] shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14]">
        {/* Header */}
        <div className="aurora-cta-bg flex items-center justify-between px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-black/25">
              <Coins className="w-5 h-5 text-[#FACC15]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                {language === 'hi' ? 'लॉन्च पॉइंट्स और लाभ' : 'Launch Points & Perks Vault'}
              </h2>
              <p className="text-xs text-white/90 font-mono-tabular">
                Balance: {profile.points} pts · {profile.priorityPassBalance} Priority Pass
                {profile.priorityPassBalance === 1 ? '' : 'es'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full bg-black/20 hover:bg-black/35"
            aria-label="Close perks vault"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Daily Check-in + Earn Guide */}
          <div className="glass-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/70">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                <Sparkles className="w-4 h-4 text-[#FACC15]" />
                <span>Daily Launch Check-in</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                Earn +15 pts daily · +10 pts saving · +15 pts sharing · +40 pts registering
              </p>
            </div>
            <button
              type="button"
              disabled={claimedToday}
              onClick={onClaimDailyCheckIn}
              className={`min-h-[42px] shrink-0 rounded-xl px-4 text-xs font-semibold transition whitespace-nowrap ${
                claimedToday
                  ? 'border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#0D9488] dark:text-[#2DD4BF]'
                  : 'aurora-cta-bg text-white shadow-sm'
              }`}
            >
              {claimedToday ? 'Checked in today (+15)' : 'Claim +15 pts'}
            </button>
          </div>

          {/* Redeemable Perks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {LAUNCH_PERKS.map((perk) => {
              const owned = !perk.repeatable && profile.redeemedPerks.includes(perk.id);
              const canAfford = profile.points >= perk.cost;

              return (
                <div
                  key={perk.id}
                  className="glass-surface flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/70"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {perkIcon(perk.id)}
                      <span className="font-mono-tabular text-xs font-bold text-[#CA8A04] dark:text-[#FACC15]">
                        {perk.cost} pts
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {language === 'hi' ? perk.nameHi : perk.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-900/70 dark:text-[#94A3B8]">
                      {language === 'hi' ? perk.descriptionHi : perk.description}
                    </p>
                  </div>

                  {owned ? (
                    <div className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#2DD4BF]/15 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      <Check className="w-4 h-4" />
                      <span>Active on your account</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onRedeemPerk(perk.id)}
                      className="min-h-[40px] w-full rounded-xl bg-[#0284C7] dark:bg-[#0EA5E9] px-4 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
                    >
                      {canAfford
                        ? perk.id === 'priority-pass' && profile.priorityPassBalance > 0
                          ? `Buy Another Pass (${perk.cost} pts)`
                          : `Unlock for ${perk.cost} pts`
                        : `Need ${perk.cost - profile.points} more pts`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
