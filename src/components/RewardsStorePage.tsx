import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Check,
  Coins,
  Copy,
  Gift,
  Palette,
  Sparkles,
  Tag,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  PROFILE_FRAMES,
  REWARD_STORE_ITEMS,
  formatCurrencyAmount,
  pointsToCurrencyInr,
} from '../data/earningData';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import {
  CurrencyCode,
  RedeemedCoupon,
  RewardCategory,
  RewardStoreItem,
  UserProfile,
} from '../types/launchpad';

interface RewardsStorePageProps {
  profile: UserProfile;
  currency: CurrencyCode;
  redeemedRewardIds: string[];
  redeemedCoupons: RedeemedCoupon[];
  reducedMotion: boolean;
  onRedeemReward: (item: RewardStoreItem) => void;
  onApplyUnlockedReward: (item: RewardStoreItem) => void;
  onOpenWallet: () => void;
  onToast: (msg: string) => void;
}

type StoreFilter = 'all' | RewardCategory;

export const RewardsStorePage: React.FC<RewardsStorePageProps> = ({
  profile,
  currency,
  redeemedRewardIds,
  redeemedCoupons,
  reducedMotion,
  onRedeemReward,
  onApplyUnlockedReward,
  onOpenWallet,
  onToast,
}) => {
  const { settings, formatDate } = useSettings();
  const { play } = useSound();
  const [filter, setFilter] = useState<StoreFilter>('all');
  const [confirmItem, setConfirmItem] = useState<RewardStoreItem | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const visibleItems = useMemo(() => {
    if (filter === 'all') return REWARD_STORE_ITEMS;
    return REWARD_STORE_ITEMS.filter((item) => item.category === filter);
  }, [filter]);

  const isOwned = (item: RewardStoreItem): boolean => {
    if (item.category === 'theme' && item.themeId) {
      return (
        redeemedRewardIds.includes(item.id) ||
        Boolean(profile.unlockedThemes?.includes(item.themeId))
      );
    }
    if (item.category === 'frame' && item.frameId) {
      return (
        redeemedRewardIds.includes(item.id) ||
        Boolean(profile.unlockedFrames?.includes(item.frameId))
      );
    }
    if (item.category === 'certificate') {
      return (
        redeemedRewardIds.includes(item.id) ||
        Boolean(
          item.certificateTitle &&
            profile.unlockedStoreCerts?.includes(item.certificateTitle)
        )
      );
    }
    // Coupons can be redeemed repeatedly if user has points
    return false;
  };

  const isCurrentlyActive = (item: RewardStoreItem): boolean => {
    if (item.category === 'theme' && item.themeId) {
      return settings.appearance.theme === item.themeId;
    }
    if (item.category === 'frame' && item.frameId) {
      return profile.activeAvatarFrame === item.frameId;
    }
    return false;
  };

  const getCategoryIcon = (cat: RewardCategory) => {
    switch (cat) {
      case 'theme':
        return <Palette className="w-4 h-4" />;
      case 'frame':
        return <UserCheck className="w-4 h-4" />;
      case 'certificate':
        return <Award className="w-4 h-4" />;
      case 'coupon':
      default:
        return <Tag className="w-4 h-4" />;
    }
  };

  const handleCopyCoupon = async (coupon: RedeemedCoupon) => {
    play('save');
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {
      // Fallback ignored
    }
    setCopiedCodeId(coupon.id);
    onToast(`Copied promo code ${coupon.code}`);
    window.setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleConfirmRedeem = () => {
    if (!confirmItem) return;
    if (profile.points < confirmItem.costPoints) {
      play('warning');
      onToast(`Need ${confirmItem.costPoints - profile.points} more Launch Points`);
      setConfirmItem(null);
      return;
    }
    onRedeemReward(confirmItem);
    setConfirmItem(null);
  };

  return (
    <div className="space-y-7 pb-12">
      {/* Header + Balance */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Gift className="w-6 h-6 text-[#FACC15]" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Rewards Store
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-900/70 dark:text-[#94A3B8]">
            Redeem Launch Points for instant theme packs, avatar frames, verified credentials, and partner coupons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-2 text-xs font-bold text-[#A16207] dark:text-[#FACC15]">
            <Coins className="w-4 h-4" />
            <span className="font-mono-tabular text-sm">{profile.points.toLocaleString()} pts</span>
            <span className="opacity-70 font-normal">
              ({formatCurrencyAmount(pointsToCurrencyInr(profile.points), currency)})
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              play('tap');
              onOpenWallet();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
          >
            <Wallet className="w-4 h-4 text-[#22D3EE]" />
            <span>View Wallet</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: 'All Rewards' },
            { id: 'theme', label: 'Premium Themes' },
            { id: 'frame', label: 'Profile Frames' },
            { id: 'certificate', label: 'Certificates' },
            { id: 'coupon', label: 'Partner Coupons' },
          ] as { id: StoreFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              play('tabSwitch');
              setFilter(tab.id);
            }}
            className={`min-h-[38px] rounded-xl border px-4 text-xs font-semibold transition whitespace-nowrap ${
              filter === tab.id
                ? 'border-transparent aurora-cta-bg text-white shadow-sm'
                : 'border-slate-200/90 bg-white/80 text-[#0F172A] dark:border-slate-800/90 dark:bg-slate-900/60 dark:text-[#94A3B8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Store Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {visibleItems.map((item) => {
          const owned = isOwned(item);
          const active = isCurrentlyActive(item);
          const canAfford = profile.points >= item.costPoints;
          const frameMeta = item.frameId
            ? PROFILE_FRAMES.find((f) => f.id === item.frameId)
            : undefined;

          return (
            <motion.div
              key={item.id}
              whileHover={reducedMotion ? undefined : { y: -3 }}
              transition={{ duration: 0.16 }}
              className="glass-surface flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white/85 p-5 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/75"
            >
              <div>
                {/* Visual Preview Header */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize text-white"
                    style={{ background: item.previewAccent }}
                  >
                    {getCategoryIcon(item.category)}
                    <span>{item.category}</span>
                  </span>

                  <span className="font-mono-tabular text-xs font-bold text-[#CA8A04] dark:text-[#FACC15]">
                    {item.costPoints} pts
                  </span>
                </div>

                {/* Live Mini Preview */}
                <div className="mt-4 flex h-20 items-center justify-center rounded-2xl border border-slate-200/70 bg-slate-900/[0.03] dark:border-white/10 dark:bg-white/[0.04]">
                  {item.category === 'frame' && frameMeta ? (
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-lg font-bold text-white ${frameMeta.ringClass}`}
                    >
                      {profile.name.slice(0, 1).toUpperCase()}
                    </div>
                  ) : item.category === 'theme' ? (
                    <div className="flex items-center gap-2">
                      <span
                        className="h-9 w-9 rounded-xl border border-white/25 shadow"
                        style={{ background: item.previewAccent }}
                      />
                      <span className="h-9 w-16 rounded-xl border border-white/15 bg-gradient-to-br from-[#070B14] to-slate-800 shadow" />
                    </div>
                  ) : item.category === 'certificate' ? (
                    <div className="flex items-center gap-2 px-3 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      <Award className="w-7 h-7 shrink-0" />
                      <span>Verified Mint</span>
                    </div>
                  ) : (
                    <div className="text-center px-2">
                      <div className="font-mono-tabular text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {item.partnerName}
                      </div>
                      <div className="text-[10px] opacity-65">Instant Partner Voucher</div>
                    </div>
                  )}
                </div>

                <h2 className="mt-3.5 font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-900/70 dark:text-[#94A3B8]">
                  {item.subtitle}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-white/10">
                {active ? (
                  <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#2DD4BF]/15 text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                    <Check className="w-4 h-4" />
                    <span>Active & Applied</span>
                  </div>
                ) : owned && (item.category === 'theme' || item.category === 'frame') ? (
                  <button
                    type="button"
                    onClick={() => {
                      play('tap');
                      onApplyUnlockedReward(item);
                    }}
                    className="min-h-[40px] w-full rounded-xl border border-[#22D3EE]/50 bg-[#22D3EE]/12 text-xs font-bold text-[#0891B2] dark:text-[#22D3EE] hover:bg-[#22D3EE]/20 transition"
                  >
                    {item.category === 'theme' ? 'Apply Theme' : 'Equip Frame'}
                  </button>
                ) : owned ? (
                  <div className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#2DD4BF]/15 text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                    <Check className="w-4 h-4" />
                    <span>Owned on Portfolio</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      play('modalOpen');
                      setConfirmItem(item);
                    }}
                    className={`min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition ${
                      canAfford
                        ? 'aurora-cta-bg text-white shadow-sm hover:brightness-110'
                        : 'border border-slate-200/90 bg-slate-900/[0.04] text-slate-900/60 dark:border-white/15 dark:bg-white/[0.04] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {canAfford
                        ? `Redeem · ${item.costPoints} pts`
                        : `Need ${item.costPoints - profile.points} more pts`}
                    </span>
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Unlocked Partner Coupons Locker */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Your Unlocked Partner Coupons ({redeemedCoupons.length})
            </h2>
            <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
              Copy redeemed partner voucher codes anytime.
            </p>
          </div>
        </div>

        {redeemedCoupons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/80 p-6 text-center text-xs text-slate-900/60 dark:border-white/15 dark:text-[#94A3B8]">
            Redeem any Partner Coupon above to generate your instant promo code here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {redeemedCoupons.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/8 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                    {c.partnerName}
                  </div>
                  <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {c.title}
                  </div>
                  <div className="mt-1 text-[11px] opacity-65">
                    Redeemed {formatDate(c.redeemedAtISO)}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-white/15 dark:bg-[#070B14]">
                  <span className="font-mono-tabular text-xs font-bold tracking-wider text-[#0F172A] dark:text-[#F8FAFC]">
                    {c.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(c)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0D9488] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    {copiedCodeId === c.id ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Redeem Confirmation Modal */}
      {confirmItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="redeem-modal-title"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-[#F8FAFC] p-6 shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
                  <Gift className="w-3.5 h-3.5" />
                  Confirm Redemption
                </span>
                <h2
                  id="redeem-modal-title"
                  className="mt-1 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {confirmItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConfirmItem(null)}
                className="rounded-full p-1.5 text-slate-900/60 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/10"
                aria-label="Close confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-900/75 dark:text-[#94A3B8]">
              {confirmItem.subtitle}
            </p>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 text-xs dark:border-white/10 dark:bg-white/[0.04] space-y-2">
              <div className="flex items-center justify-between">
                <span className="opacity-70">Current Balance</span>
                <span className="font-mono-tabular font-bold">{profile.points} pts</span>
              </div>
              <div className="flex items-center justify-between text-[#EA580C] dark:text-[#FB923C]">
                <span>Reward Cost</span>
                <span className="font-mono-tabular font-bold">-{confirmItem.costPoints} pts</span>
              </div>
              <div className="border-t border-slate-200/80 pt-2 dark:border-white/10 flex items-center justify-between font-bold">
                <span>Balance After Redeem</span>
                <span
                  className={`font-mono-tabular ${
                    profile.points >= confirmItem.costPoints
                      ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                      : 'text-rose-500'
                  }`}
                >
                  {profile.points - confirmItem.costPoints} pts
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  setConfirmItem(null);
                }}
                className="min-h-[42px] flex-1 rounded-xl border border-slate-900/15 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:text-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={profile.points < confirmItem.costPoints}
                onClick={handleConfirmRedeem}
                className="aurora-cta-bg min-h-[42px] flex-1 rounded-xl px-4 text-xs font-bold text-white shadow-md disabled:opacity-45"
              >
                {profile.points >= confirmItem.costPoints
                  ? 'Confirm & Unlock'
                  : 'Insufficient Points'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
