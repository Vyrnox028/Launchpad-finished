import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Banknote,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Flame,
  Gift,
  Hourglass,
  Megaphone,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  Target,
  UserCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  DEFAULT_ECONOMY_CONFIG,
  formatCurrencyAmount,
  pointsToCurrencyInr,
} from '../data/earningData';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import {
  CurrencyCode,
  EconomyConfig,
  UserProfile,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/launchpad';
import {
  checkRateLimit,
  isValidBankAccount,
  isValidUpiHandle,
  sanitizeText,
} from '../utils/security';

interface WalletPageProps {
  profile: UserProfile;
  currency: CurrencyCode;
  economyConfig?: EconomyConfig;
  transactions: WalletTransaction[];
  withdrawalRequests?: WithdrawalRequest[];
  hasDeviceWarning?: boolean;
  demoMode?: boolean;
  reducedMotion: boolean;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onOpenRewardsStore: () => void;
  onOpenLeaderboard: () => void;
  onOpenMyEvents: () => void;
  onOpenProfile?: () => void;
  onClaimDailyCheckIn: () => void;
  onCopyReferralLink: () => void;
  onSimulateFriendJoin: () => void;
  onCompleteReferralFirstOpp?: (referralId: string) => void;
  onRequestWithdrawal?: (req: {
    points: number;
    method: 'UPI' | 'Bank Transfer';
    destination: string;
  }) => void;
  onToast: (msg: string) => void;
}

type TxFilter = 'all' | 'earn' | 'spend';

export const WalletPage: React.FC<WalletPageProps> = ({
  profile,
  currency,
  economyConfig = DEFAULT_ECONOMY_CONFIG,
  transactions,
  withdrawalRequests = [],
  hasDeviceWarning = false,
  demoMode = true,
  reducedMotion,
  onChangeCurrency,
  onOpenRewardsStore,
  onOpenLeaderboard,
  onOpenMyEvents,
  onOpenProfile,
  onClaimDailyCheckIn,
  onCopyReferralLink,
  onSimulateFriendJoin,
  onCompleteReferralFirstOpp,
  onRequestWithdrawal,
  onToast,
}) => {
  const { formatDate } = useSettings();
  const { play } = useSound();
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [copiedRef, setCopiedRef] = useState(false);

  // Withdrawal Request Form state
  const [wdPoints, setWdPoints] = useState<number>(economyConfig.minWithdrawalPts);
  const [wdMethod, setWdMethod] = useState<'UPI' | 'Bank Transfer'>('UPI');
  const [wdDestination, setWdDestination] = useState('');
  const [wdError, setWdError] = useState('');

  const availablePoints = profile.points;
  const pendingPoints = profile.pendingPoints ?? 0;
  const withdrawnPoints = profile.withdrawnPoints ?? 0;
  const dailyEarned = profile.dailyEarnedPts ?? 0;
  const monthlyEarned = profile.monthlyEarnedPts ?? 0;

  const dailyPct = Math.min(
    100,
    Math.round((dailyEarned / Math.max(1, economyConfig.dailyActivityCapPts)) * 100)
  );
  const monthlyPct = Math.min(
    100,
    Math.round((monthlyEarned / Math.max(1, economyConfig.monthlyActivityCapPts)) * 100)
  );

  const totalEarned = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'earn' && tx.status !== 'pending')
        .reduce((acc, tx) => acc + Math.abs(tx.amountPoints), 0),
    [transactions]
  );

  const totalSpent = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'spend')
        .reduce((acc, tx) => acc + Math.abs(tx.amountPoints), 0),
    [transactions]
  );

  const filteredTx = useMemo(() => {
    if (txFilter === 'all') return transactions;
    return transactions.filter((tx) => tx.type === txFilter);
  }, [transactions, txFilter]);

  const referralHistory = profile.referralHistory || [];
  const completedReferrals = referralHistory.filter(
    (r) => r.completedFirstOpportunity || r.status === 'completed'
  ).length;
  const pendingReferrals = referralHistory.filter(
    (r) => !r.completedFirstOpportunity && r.status !== 'completed'
  ).length;
  const referralEarnedPoints = completedReferrals * economyConfig.referralBonusPts;

  const referralUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${profile.referralCode}`
      : `/?ref=${profile.referralCode}`;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Join me on Launchpad for verified hackathons, paid gigs & fellowships! Complete your first opportunity via ${referralUrl} to unlock +${economyConfig.referralBonusPts} Launch Points.`
  )}`;

  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = profile.lastCheckInDate === todayKey;

  const myWithdrawals = useMemo(() => {
    const userScoped = withdrawalRequests.filter(
      (w) => w.userName === profile.name || w.userId === 'current-user' || w.userId === profile.username
    );
    return userScoped.length > 0 ? userScoped : withdrawalRequests.slice(0, 3);
  }, [withdrawalRequests, profile.name, profile.username]);

  const handleCopyInvite = async () => {
    play('save');
    try {
      await navigator.clipboard.writeText(referralUrl);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedRef(true);
    onCopyReferralLink();
    window.setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleWithdrawalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWdError('');

    if (profile.accountFrozen) {
      play('warning');
      setWdError('Account activity is currently under Admin review. Withdrawals are paused.');
      return;
    }

    const rate = checkRateLimit('wallet_withdrawal', 3, 60_000);
    if (!rate.allowed) {
      play('warning');
      setWdError(`Too many withdrawal requests. Please wait ${rate.retryAfterSec}s before trying again.`);
      return;
    }

    if (wdPoints < economyConfig.minWithdrawalPts) {
      play('warning');
      setWdError(
        `Minimum withdrawal is ${economyConfig.minWithdrawalPts.toLocaleString()} points (${formatCurrencyAmount(
          pointsToCurrencyInr(economyConfig.minWithdrawalPts, economyConfig.pointsPerTenInr),
          currency
        )}).`
      );
      return;
    }

    if (wdPoints > availablePoints) {
      play('warning');
      setWdError(`Insufficient available balance. You have ${availablePoints.toLocaleString()} pts available.`);
      return;
    }

    const cleanDest = sanitizeText(wdDestination, 80);
    if (wdMethod === 'UPI' && !isValidUpiHandle(cleanDest)) {
      play('warning');
      setWdError('Enter a valid UPI ID (for example: name@okicici or handle@upi).');
      return;
    }

    if (wdMethod === 'Bank Transfer' && !isValidBankAccount(cleanDest)) {
      play('warning');
      setWdError('Enter a valid 9–18 digit bank account number.');
      return;
    }

    play('success');
    onRequestWithdrawal?.({
      points: Math.round(wdPoints),
      method: wdMethod,
      destination: cleanDest,
    });
    setWdDestination('');
  };

  const getCategoryIcon = (cat: WalletTransaction['category']) => {
    switch (cat) {
      case 'mission':
        return <Target className="w-4 h-4 text-[#22D3EE]" />;
      case 'referral':
        return <UserPlus className="w-4 h-4 text-[#EC4899]" />;
      case 'attendance':
        return <CalendarCheck className="w-4 h-4 text-[#2DD4BF]" />;
      case 'streak':
        return <Flame className="w-4 h-4 text-[#F97316]" />;
      case 'profile':
        return <UserCheck className="w-4 h-4 text-[#10B981]" />;
      case 'ambassador':
        return <Megaphone className="w-4 h-4 text-[#A855F7]" />;
      case 'bounty':
        return <Coins className="w-4 h-4 text-[#10B981]" />;
      case 'mentor':
        return <Sparkles className="w-4 h-4 text-[#38BDF8]" />;
      case 'withdrawal':
        return <Banknote className="w-4 h-4 text-[#F59E0B]" />;
      case 'reward':
      default:
        return <Gift className="w-4 h-4 text-[#FACC15]" />;
    }
  };

  const cardMotion = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] as const },
      };

  const availableInr = pointsToCurrencyInr(availablePoints, economyConfig.pointsPerTenInr);
  const pendingInr = pointsToCurrencyInr(pendingPoints, economyConfig.pointsPerTenInr);
  const withdrawnInr = pointsToCurrencyInr(withdrawnPoints, economyConfig.pointsPerTenInr);
  const minWithdrawalInr = pointsToCurrencyInr(
    economyConfig.minWithdrawalPts,
    economyConfig.pointsPerTenInr
  );

  return (
    <div className="space-y-7 pb-12">
      {/* Header + Currency Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="w-6 h-6 text-[#22D3EE]" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Launchpad Wallet & Earnings
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-900/70 dark:text-[#94A3B8]">
            Transparent sustainable rewards: {economyConfig.pointsPerTenInr} pts ={' '}
            {formatCurrencyAmount(10, currency)} · Admin payout SLA: {economyConfig.withdrawalSlaLabel}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Select display currency"
            className="inline-flex rounded-xl border border-slate-200/90 bg-white/85 p-1 dark:border-white/15 dark:bg-slate-900/75"
          >
            {(['INR', 'USD'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  play('tabSwitch');
                  onChangeCurrency(code);
                  onToast(`Currency switched to ${code}`);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                  currency === code
                    ? 'aurora-cta-bg text-white shadow-sm'
                    : 'text-slate-900/70 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                }`}
              >
                {code === 'INR' ? 'INR ₹' : 'USD $'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              play('cardOpen');
              onOpenRewardsStore();
            }}
            className="aurora-cta-bg min-h-[40px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white shadow-md hover:brightness-110 transition whitespace-nowrap"
          >
            <Gift className="w-4 h-4" />
            <span>Open Rewards Store</span>
          </button>
        </div>
      </div>

      {/* Anti-Abuse / Duplicate Device Warning Banner */}
      {(hasDeviceWarning || profile.accountFrozen) && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-500/45 bg-amber-500/12 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                {profile.accountFrozen
                  ? 'Account Earnings Temporarily Frozen'
                  : 'Anti-Abuse Security Notice: Device Fingerprint Check'}
              </div>
              <p className="mt-0.5 opacity-90">
                {profile.accountFrozen
                  ? 'Unusual activity flagged by automated anti-abuse protection. Withdrawals are held until Admin review.'
                  : `This browser session (${profile.deviceId || 'verified device'}) enforces 1 referral reward per verified user and daily/monthly earning caps.`}
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-mono-tabular font-bold text-[11px]">
            Device ID: {(profile.deviceId || 'local').slice(0, 14)}
          </span>
        </div>
      )}

      {/* Balance Hero + User Earnings Breakdown (Earned / Pending / Withdrawn) + Caps */}
      <motion.section
        {...cardMotion}
        className="glass-surface relative overflow-hidden rounded-3xl border border-[#22D3EE]/30 bg-white/85 p-6 sm:p-7 backdrop-blur-xl dark:border-[#22D3EE]/25 dark:bg-slate-900/75 space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15]/15 px-3 py-1 text-[11px] font-bold text-[#A16207] dark:text-[#FACC15]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Available vs Pending Balance</span>
            </span>
            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <span className="font-display font-mono-tabular text-4xl sm:text-5xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {availablePoints.toLocaleString()}
              </span>
              <span className="text-sm font-bold text-[#CA8A04] dark:text-[#FACC15]">
                Available pts
              </span>
            </div>
            <p className="text-xs text-slate-900/70 dark:text-[#94A3B8]">
              Available cash value:{' '}
              <strong className="font-mono-tabular text-[#0D9488] dark:text-[#2DD4BF]">
                {formatCurrencyAmount(availableInr, currency)}
              </strong>{' '}
              · Pending release:{' '}
              <strong className="font-mono-tabular text-[#F59E0B]">
                {pendingPoints.toLocaleString()} pts ({formatCurrencyAmount(pendingInr, currency)})
              </strong>
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>Earned</span>
              </div>
              <div className="mt-1 font-display font-mono-tabular text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                +{totalEarned.toLocaleString()}
              </div>
              <div className="text-[10px] opacity-60">
                {formatCurrencyAmount(pointsToCurrencyInr(totalEarned, economyConfig.pointsPerTenInr), currency)}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#F59E0B]">
                <Hourglass className="w-3.5 h-3.5" />
                <span>Pending</span>
              </div>
              <div className="mt-1 font-display font-mono-tabular text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {pendingPoints.toLocaleString()}
              </div>
              <div className="text-[10px] opacity-60">awaits verification</div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#A855F7]">
                <Banknote className="w-3.5 h-3.5" />
                <span>Withdrawn</span>
              </div>
              <div className="mt-1 font-display font-mono-tabular text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {withdrawnPoints.toLocaleString()}
              </div>
              <div className="text-[10px] opacity-60">
                {formatCurrencyAmount(withdrawnInr, currency)} paid
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#CA8A04] dark:text-[#FACC15]">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Spent</span>
              </div>
              <div className="mt-1 font-display font-mono-tabular text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {totalSpent.toLocaleString()}
              </div>
              <div className="text-[10px] opacity-60">store perks</div>
            </div>
          </div>
        </div>

        {/* Daily & Monthly Earning Caps Progress Bars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200/80 pt-5 dark:border-white/10">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Daily Activity Earning Cap
              </span>
              <span className="font-mono-tabular font-bold text-[#0891B2] dark:text-[#22D3EE]">
                {dailyEarned} / {economyConfig.dailyActivityCapPts} pts ({dailyPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${dailyPct}%`,
                  background:
                    dailyPct >= 100
                      ? 'linear-gradient(90deg,#F59E0B,#EF4444)'
                      : 'linear-gradient(90deg,#22D3EE,#2DD4BF)',
                }}
              />
            </div>
            <p className="text-[11px] text-slate-900/60 dark:text-[#94A3B8]">
              Protects reward pool sustainability across daily missions, logins, and check-ins.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Monthly Activity Earning Cap
              </span>
              <span className="font-mono-tabular font-bold text-[#7C3AED] dark:text-[#A855F7]">
                {monthlyEarned.toLocaleString()} / {economyConfig.monthlyActivityCapPts.toLocaleString()} pts ({monthlyPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${monthlyPct}%`,
                  background: 'linear-gradient(90deg,#7C3AED,#EC4899)',
                }}
              />
            </div>
            <p className="text-[11px] text-slate-900/60 dark:text-[#94A3B8]">
              Withdrawal threshold: {economyConfig.minWithdrawalPts.toLocaleString()} pts (
              {formatCurrencyAmount(minWithdrawalInr, currency)}).
            </p>
          </div>
        </div>
      </motion.section>

      {/* How to Earn Launch Points (Realistic Sustainable Rates) */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Realistic Earning Rates
            </h2>
            <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
              All point emissions follow configurable platform caps ({economyConfig.pointsPerTenInr} pts = ₹10).
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#2DD4BF]/12 px-3 py-1 text-[11px] font-bold text-[#0D9488] dark:text-[#2DD4BF]">
            <Award className="w-3.5 h-3.5" />
            Cap-Protected Economy
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.03] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <Flame className="w-5 h-5 text-[#F97316]" />
                <span className="font-mono-tabular text-xs font-bold text-[#F97316]">
                  +{economyConfig.dailyLoginPts} pts
                </span>
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Daily Login
              </h3>
              <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                Check in daily + bonus streaks at 3, 7 & 30 days.
              </p>
            </div>
            <button
              type="button"
              disabled={checkedInToday}
              onClick={onClaimDailyCheckIn}
              className="aurora-cta-bg min-h-[34px] rounded-xl px-3 text-xs font-semibold text-white disabled:opacity-45"
            >
              {checkedInToday ? 'Claimed Today' : `Claim +${economyConfig.dailyLoginPts} pts`}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.03] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <Target className="w-5 h-5 text-[#22D3EE]" />
                <span className="font-mono-tabular text-xs font-bold text-[#0891B2] dark:text-[#22D3EE]">
                  {economyConfig.missionMinPts}–{economyConfig.missionMaxPts} pts
                </span>
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Missions
              </h3>
              <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                Complete daily discovery tasks & challenge streaks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                play('tap');
                onOpenLeaderboard();
              }}
              className="min-h-[34px] rounded-xl border border-slate-900/15 px-3 text-xs font-semibold text-[#0F172A] hover:border-[#22D3EE] dark:border-white/15 dark:text-[#F8FAFC]"
            >
              View Missions
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.03] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <CalendarCheck className="w-5 h-5 text-[#2DD4BF]" />
                <span className="font-mono-tabular text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                  +{economyConfig.eventAttendancePts} pts
                </span>
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Event Attendance
              </h3>
              <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                Verify attendance via QR pass or event completion.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                play('tap');
                onOpenMyEvents();
              }}
              className="min-h-[34px] rounded-xl border border-slate-900/15 px-3 text-xs font-semibold text-[#0F172A] hover:border-[#2DD4BF] dark:border-white/15 dark:text-[#F8FAFC]"
            >
              My Events
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.03] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <UserCheck className="w-5 h-5 text-[#10B981]" />
                <span className="font-mono-tabular text-xs font-bold text-[#10B981]">
                  +{economyConfig.profileCompletedPts} pts
                </span>
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Profile Bonus
              </h3>
              <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                One-time reward when your skills & bio are complete.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                play('tap');
                onOpenProfile?.();
              }}
              className="min-h-[34px] rounded-xl border border-slate-900/15 px-3 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:text-[#F8FAFC]"
            >
              {profile.profileBonusClaimed ? 'Claimed (100 pts)' : 'Complete Profile'}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.03] flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between">
                <UserPlus className="w-5 h-5 text-[#EC4899]" />
                <span className="font-mono-tabular text-xs font-bold text-[#EC4899]">
                  +{economyConfig.referralBonusPts} pts
                </span>
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Verified Referral
              </h3>
              <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                Credited after your friend completes their 1st opportunity.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="min-h-[34px] rounded-xl border border-slate-900/15 px-3 text-xs font-semibold text-[#0F172A] hover:border-[#EC4899] dark:border-white/15 dark:text-[#F8FAFC]"
            >
              {copiedRef ? 'Invite Copied!' : 'Copy Invite Link'}
            </button>
          </div>
        </div>
      </section>

      {/* Withdrawal Request Form + Referral Earnings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Withdrawal Request Form */}
        <section className="lg:col-span-6 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                <Banknote className="w-5 h-5 text-[#10B981]" />
                <span>Request Cash Withdrawal</span>
              </h2>
              <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                Minimum {economyConfig.minWithdrawalPts.toLocaleString()} pts (
                {formatCurrencyAmount(minWithdrawalInr, currency)}) · Reviewed by Admin in{' '}
                {economyConfig.withdrawalSlaLabel}.
              </p>
            </div>
          </div>

          <form onSubmit={handleWithdrawalSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="wd-points-input"
                  className="block font-semibold text-slate-900/75 dark:text-[#94A3B8] mb-1"
                >
                  Points to Withdraw
                </label>
                <input
                  id="wd-points-input"
                  type="number"
                  min={economyConfig.minWithdrawalPts}
                  step={100}
                  value={wdPoints}
                  onChange={(e) => {
                    setWdPoints(Math.max(0, Number(e.target.value)));
                    setWdError('');
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 font-mono-tabular text-sm text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
                />
                <div className="mt-1 text-[11px] text-[#0D9488] dark:text-[#2DD4BF] font-mono-tabular">
                  Payout Value:{' '}
                  {formatCurrencyAmount(
                    pointsToCurrencyInr(wdPoints, economyConfig.pointsPerTenInr),
                    currency
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-900/75 dark:text-[#94A3B8] mb-1">
                  Payout Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['UPI', 'Bank Transfer'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        play('tap');
                        setWdMethod(m);
                        setWdError('');
                      }}
                      className={`min-h-[42px] rounded-xl border font-semibold transition ${
                        wdMethod === m
                          ? 'border-[#22D3EE] bg-[#22D3EE]/12 text-[#0891B2] dark:text-[#22D3EE]'
                          : 'border-slate-900/15 bg-white text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#94A3B8]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="wd-dest-input"
                className="block font-semibold text-slate-900/75 dark:text-[#94A3B8] mb-1"
              >
                {wdMethod === 'UPI' ? 'Verified UPI Handle' : 'Bank Account Number'}
              </label>
              <input
                id="wd-dest-input"
                type="text"
                value={wdDestination}
                onChange={(e) => {
                  setWdDestination(e.target.value);
                  setWdError('');
                }}
                placeholder={wdMethod === 'UPI' ? 'aarav.builds@okicici' : '123456789012'}
                className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            {wdError && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{wdError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={availablePoints < economyConfig.minWithdrawalPts || profile.accountFrozen}
              className="aurora-cta-bg min-h-[44px] w-full rounded-xl px-4 text-xs font-bold text-white shadow-md hover:brightness-110 transition disabled:opacity-45"
            >
              {availablePoints < economyConfig.minWithdrawalPts
                ? `Need ${(economyConfig.minWithdrawalPts - availablePoints).toLocaleString()} more pts to withdraw`
                : `Submit Withdrawal Request (${economyConfig.withdrawalSlaLabel})`}
            </button>
          </form>

          {/* Recent Withdrawal Queue */}
          <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              Withdrawal Requests ({myWithdrawals.length})
            </div>
            {myWithdrawals.length === 0 ? (
              <p className="text-xs opacity-65">No withdrawal requests submitted yet.</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {myWithdrawals.map((wd) => (
                  <div
                    key={wd.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/75 bg-white/75 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {wd.method} · {wd.destination}
                      </div>
                      <div className="text-[11px] opacity-65">
                        {wd.points.toLocaleString()} pts ({formatCurrencyAmount(wd.amountInr, currency)}) · SLA {wd.reviewEtaLabel}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                        wd.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : wd.status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {wd.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Verified Referral Earnings */}
        <section className="lg:col-span-6 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#EC4899]" />
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Referral Earnings (First-Completion Gated)
              </h2>
            </div>
            <span className="font-mono-tabular text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
              +{referralEarnedPoints} pts unlocked
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="text-[11px] opacity-65">Completed</div>
              <div className="font-display font-mono-tabular text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {completedReferrals}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="text-[11px] opacity-65">Pending 1st Event</div>
              <div className="font-display font-mono-tabular text-xl font-bold text-[#F59E0B]">
                {pendingReferrals}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="text-[11px] opacity-65">Unlocked Value</div>
              <div className="font-display font-mono-tabular text-xl font-bold text-[#EC4899]">
                {formatCurrencyAmount(
                  pointsToCurrencyInr(referralEarnedPoints, economyConfig.pointsPerTenInr),
                  currency
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.03] p-3 text-xs dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-60">
              <span>Unique Invite Link (1 referral per verified user)</span>
              <span>+{economyConfig.referralBonusPts} pts on 1st completion</span>
            </div>
            <div className="mt-1 truncate font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {referralUrl}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC] whitespace-nowrap"
            >
              {copiedRef ? <Check className="w-3.5 h-3.5 text-[#2DD4BF]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedRef ? 'Copied' : 'Copy Link'}</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play('tap')}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 text-xs font-semibold text-white hover:brightness-110 whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>

            {demoMode && (
              <button
                type="button"
                onClick={onSimulateFriendJoin}
                className="aurora-cta-bg min-h-[38px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white hover:brightness-110"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Simulate Friend Joins (Pending +{economyConfig.referralBonusPts} pts)</span>
              </button>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              Referral Verification Status
            </div>
            {referralHistory.length === 0 ? (
              <p className="text-xs opacity-65">No friends have joined via your link yet.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {referralHistory.map((entry) => {
                  const isCompleted =
                    entry.completedFirstOpportunity || entry.status === 'completed';
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white/70 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                    >
                      <div>
                        <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {entry.friendName}
                        </div>
                        <div className="text-[11px] opacity-65">
                          {entry.city} · {formatDate(entry.joinedAtISO)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 font-mono-tabular font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            +{entry.bonusPoints} pts
                          </span>
                        ) : (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                              <Clock className="w-3 h-3" />
                              Pending 1st Event
                            </span>
                            {demoMode && onCompleteReferralFirstOpp && (
                              <button
                                type="button"
                                onClick={() => onCompleteReferralFirstOpp(entry.id)}
                                className="rounded-lg bg-[#0D9488] px-2 py-1 text-[10px] font-bold text-white hover:brightness-110"
                              >
                                Verify 1st Event
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Transaction History */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Transaction History
            </h2>
            <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
              Available credits, pending referral holds, redemptions, and payout withdrawals.
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5 text-xs">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'earn', label: 'Earned' },
                { id: 'spend', label: 'Spent / Withdrawn' },
              ] as { id: TxFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  play('tabSwitch');
                  setTxFilter(tab.id);
                }}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  txFilter === tab.id
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#0EA5E9] dark:text-white'
                    : 'text-slate-900/65 dark:text-[#94A3B8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/80 p-8 text-center text-xs text-slate-900/60 dark:border-white/15 dark:text-[#94A3B8]">
            No transactions in this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-900/10 dark:divide-white/10 max-h-[420px] overflow-y-auto pr-1">
            {filteredTx.map((tx) => {
              const isEarn = tx.type === 'earn';
              const isPending = tx.status === 'pending';
              return (
                <div key={tx.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06]">
                      {getCategoryIcon(tx.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate flex items-center gap-2">
                        <span className="truncate">{tx.title}</span>
                        {isPending && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300 shrink-0">
                            Pending
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-900/60 dark:text-[#94A3B8] truncate">
                        {formatDate(tx.timestampISO)}
                        {tx.meta ? ` · ${tx.meta}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`font-mono-tabular text-sm font-bold ${
                        isPending
                          ? 'text-amber-500'
                          : isEarn
                          ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                          : 'text-[#EA580C] dark:text-[#FB923C]'
                      }`}
                    >
                      {isEarn ? `+${Math.abs(tx.amountPoints)}` : `-${Math.abs(tx.amountPoints)}`} pts
                    </span>
                    <div className="text-[10px] opacity-60 capitalize">
                      {formatCurrencyAmount(
                        pointsToCurrencyInr(Math.abs(tx.amountPoints), economyConfig.pointsPerTenInr),
                        currency
                      )}{' '}
                      · {tx.category}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
