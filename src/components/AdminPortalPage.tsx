import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  Flag,
  KeyRound,
  Lock,
  Megaphone,
  Save,
  Scale,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Terminal,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_ECONOMY_CONFIG,
  formatCurrencyAmount,
  pointsToCurrencyInr,
} from '../data/earningData';
import { useSound } from '../hooks/useSound';
import {
  AbuseReport,
  AdminPlanConfig,
  AdminPromotionItem,
  AdminRevenueState,
  CurrencyCode,
  EconomyConfig,
  FlaggedActivityItem,
  Opportunity,
  OrganiserPlanTier,
  UserProfile,
  UserRank,
  WithdrawalRequest,
} from '../types/launchpad';
import { getUserRank } from '../utils/matching';
import { batchImportIndiaCitiesToFirestore } from '../services/firebaseSync';
import { BrandMark } from './BrandMark';

interface AdminPortalPageProps {
  profile: UserProfile;
  authUserEmail?: string | null;
  isDemoMode?: boolean;
  opportunities: Opportunity[];
  adminRevenue: AdminRevenueState;
  economyConfig?: EconomyConfig;
  withdrawalRequests?: WithdrawalRequest[];
  flaggedActivities?: FlaggedActivityItem[];
  abuseReports?: AbuseReport[];
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onUpdateAdminPlan: (
    planId: OrganiserPlanTier,
    patch: { priceInr: number; features: string[]; subscribers: number }
  ) => void;
  onUpdateAdminPromotion: (
    promoId: string,
    patch: { status?: AdminPromotionItem['status']; priceInr?: number; scheduledDate?: string }
  ) => void;
  onModeratePayout: (payoutId: string, status: 'approved' | 'rejected') => void;
  onUpdateEconomyConfig?: (config: EconomyConfig) => void;
  onModerateWithdrawal?: (withdrawalId: string, status: 'approved' | 'rejected') => void;
  onModerateFlagged?: (flagId: string, status: 'cleared' | 'frozen') => void;
  onResolveAbuseReport?: (reportId: string) => void;
  onUpdateOpportunityStatus: (id: string, status: 'approved' | 'rejected') => void;
  onVerifyOrganiser: (organiserId: string) => void;
  onBroadcastAnnouncement: (title: string, body: string) => void;
  onToast: (msg: string) => void;
  onExit: () => void;
}

export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
  profile,
  authUserEmail,
  isDemoMode = false,
  opportunities,
  adminRevenue,
  economyConfig = DEFAULT_ECONOMY_CONFIG,
  withdrawalRequests = [],
  flaggedActivities = [],
  abuseReports = [],
  currency,
  onChangeCurrency,
  onUpdateAdminPlan,
  onUpdateAdminPromotion,
  onModeratePayout,
  onUpdateEconomyConfig,
  onModerateWithdrawal,
  onModerateFlagged,
  onResolveAbuseReport,
  onUpdateOpportunityStatus,
  onVerifyOrganiser,
  onBroadcastAnnouncement,
  onToast,
  onExit,
}) => {
  const { play } = useSound();
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [adminEmailInput, setAdminEmailInput] = useState<string>(
    () => (authUserEmail || '').trim().toLowerCase()
  );
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [bootstrapRequired, setBootstrapRequired] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);

  const authed = Boolean(adminToken);

  useEffect(() => {
    if (authUserEmail) {
      setAdminEmailInput(authUserEmail.trim().toLowerCase());
    }
  }, [authUserEmail]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setBootstrapRequired(Boolean(data?.bootstrapRequired));
      })
      .catch(() => {
        // Fallback smoothly
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [tab, setTab] = useState<
    | 'overview'
    | 'economy'
    | 'revenue'
    | 'listings'
    | 'organisers'
    | 'users'
    | 'reports'
    | 'announcements'
    | 'controls'
    | 'logs'
  >('overview');

  const [ecoDraft, setEcoDraft] = useState<EconomyConfig>(economyConfig);
  useEffect(() => {
    setEcoDraft(economyConfig);
  }, [economyConfig]);

  // Local editable drafts for Admin Plans & Promotions
  const [planDrafts, setPlanDrafts] = useState<
    Record<OrganiserPlanTier, { priceInr: number; featuresText: string; subscribers: number }>
  >(() => {
    const map = {} as Record<
      OrganiserPlanTier,
      { priceInr: number; featuresText: string; subscribers: number }
    >;
    adminRevenue.plans.forEach((pl: AdminPlanConfig) => {
      map[pl.id] = {
        priceInr: pl.priceInr,
        featuresText: pl.features.join('\n'),
        subscribers: pl.subscribers,
      };
    });
    return map;
  });

  const [promoDrafts, setPromoDrafts] = useState<
    Record<string, { priceInr: number; scheduledDate: string }>
  >(() => {
    const map: Record<string, { priceInr: number; scheduledDate: string }> = {};
    adminRevenue.promotions.forEach((pr) => {
      map[pr.id] = { priceInr: pr.priceInr, scheduledDate: pr.scheduledDate };
    });
    return map;
  });

  const revenueStats = useMemo(() => {
    const series = adminRevenue.monthlySeries;
    const totalEarnings = series.reduce((a, m) => a + m.total, 0);
    const totalSubs = series.reduce((a, m) => a + m.subscriptions, 0);
    const totalPromoted = series.reduce((a, m) => a + m.promoted, 0);
    const totalVerification = series.reduce((a, m) => a + m.verification, 0);
    const totalCommission = series.reduce((a, m) => a + m.commission, 0);
    const activeMrr = adminRevenue.plans.reduce((a, p) => a + p.priceInr * p.subscribers, 0);
    const approvedPayouts = adminRevenue.payouts
      .filter((p) => p.status === 'approved')
      .reduce((a, p) => a + p.amountInr, 0);
    const pendingPayouts = adminRevenue.payouts
      .filter((p) => p.status === 'pending')
      .reduce((a, p) => a + p.amountInr, 0);
    return {
      totalEarnings,
      totalSubs,
      totalPromoted,
      totalVerification,
      totalCommission,
      activeMrr,
      approvedPayouts,
      pendingPayouts,
    };
  }, [adminRevenue]);

  const economyLiabilityStats = useMemo(() => {
    const totalLiabilityInr = pointsToCurrencyInr(
      ecoDraft.totalPointsIssued,
      ecoDraft.pointsPerTenInr
    );
    const pendingWithdrawals = withdrawalRequests.filter((w) => w.status === 'pending');
    const pendingWithdrawalInr = pendingWithdrawals.reduce((a, w) => a + w.amountInr, 0);
    const openFlagsCount = flaggedActivities.filter((f) => f.status === 'open').length;
    return {
      totalLiabilityInr,
      pendingWithdrawalCount: pendingWithdrawals.length,
      pendingWithdrawalInr,
      openFlagsCount,
    };
  }, [ecoDraft, withdrawalRequests, flaggedActivities]);

  // Advanced controls state
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [featureFlags, setFeatureFlags] = useState({
    aiCopilot: true,
    soundEngine: true,
    pwaSync: true,
    betaRegistration: false,
  });
  const [simulatedPoints, setSimulatedPoints] = useState(profile.points);
  const currentRank: UserRank = getUserRank(simulatedPoints);

  const [auditLogs, setAuditLogs] = useState<
    { id: string; timestamp: string; action: string; admin: string }[]
  >([
    {
      id: 'log-1',
      timestamp: new Date(Date.now() - 3600000).toLocaleTimeString(),
      action: 'Admin gateway policy initialized',
      admin: 'System',
    },
    {
      id: 'log-2',
      timestamp: new Date(Date.now() - 1800000).toLocaleTimeString(),
      action: 'Verified organiser "CivicLabs India"',
      admin: 'System',
    },
  ]);

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const logAction = (action: string) => {
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        action,
        admin: verifiedEmail || authUserEmail || 'admin',
      },
      ...prev,
    ]);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = (authUserEmail || adminEmailInput).trim().toLowerCase();
    const cleanPasscode = passcode.trim();
    if (!cleanEmail) {
      play('error');
      setErrorMsg('Please sign in with an allowlisted Admin email first.');
      return;
    }
    if (cleanPasscode.length < 6) {
      play('error');
      setErrorMsg('Passcode must be at least 6 characters.');
      return;
    }

    setSubmittingAuth(true);
    setErrorMsg('');
    try {
      const endpoint = bootstrapRequired ? '/api/admin/bootstrap' : '/api/admin/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, passcode: cleanPasscode }),
      });
      const data = await res.json();
      if (!res.ok || !data?.verified || !data?.token) {
        play('error');
        setErrorMsg(data?.error || 'Admin verification failed.');
        return;
      }
      play('success');
      setAdminToken(data.token);
      setVerifiedEmail(data.email || cleanEmail);
      setBootstrapRequired(false);
      setPasscode('');
      logAction('Verified Admin session via server allowlist + passcode');
      onToast('Admin Command Center unlocked');
    } catch {
      play('error');
      setErrorMsg('Could not reach Admin verification service.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  if (!authed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#070B1A] p-4 text-white">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md rounded-3xl border border-cyan-500/30 bg-slate-900/90 p-8 shadow-2xl backdrop-blur-xl space-y-6"
        >
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 shadow-lg shadow-cyan-500/30">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold">
              Launchpad Secure Admin Portal
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Restricted to allowlisted Admin accounts with server-verified passcode.
            </p>
          </div>

          {isDemoMode && !authUserEmail && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-1">
              <div className="font-bold">Demo Mode Active</div>
              <p className="opacity-90">
                Demo mode cannot bypass Admin authorization. Sign in with an allowlisted Google or Email admin account and enter your Admin passcode below.
              </p>
            </div>
          )}

          {bootstrapRequired && !statusLoading && (
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5 text-xs text-cyan-200 space-y-1">
              <div className="font-bold">First-Run Admin Claim</div>
              <p className="opacity-90">
                No <code>ADMIN_PASSCODE</code> environment variable was set yet. Choose a 6+ character Admin passcode with your allowlisted email to claim this instance.
              </p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Allowlisted Admin Email
              </label>
              <input
                type="email"
                required
                value={authUserEmail || adminEmailInput}
                readOnly={Boolean(authUserEmail)}
                onChange={(e) => {
                  setAdminEmailInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="admin@yourdomain.com"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-3.5 text-sm text-white placeholder-white/30 focus:border-cyan-400 focus:outline-none read-only:opacity-80"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {bootstrapRequired ? 'Set Admin Passcode (6+ chars)' : 'Admin Passcode'}
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-400" />
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder={bootstrapRequired ? 'Create Admin passcode...' : 'Enter server passcode...'}
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-white/5 pl-10 pr-4 text-sm text-white placeholder-white/30 focus:border-cyan-400 focus:outline-none"
                  autoFocus
                />
              </div>
              {errorMsg && <p className="mt-1.5 text-xs text-rose-400">{errorMsg}</p>}
            </div>

            <button
              type="submit"
              disabled={submittingAuth || statusLoading}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 hover:brightness-110 transition disabled:opacity-50"
            >
              {submittingAuth
                ? 'Verifying...'
                : bootstrapRequired
                ? 'Claim & Unlock Admin Gateway'
                : 'Verify & Unlock Admin Gateway'}
            </button>
          </form>

          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs text-slate-400">
            <button type="button" onClick={onExit} className="hover:text-white transition">
              ← Return to App
            </button>
            <span className="font-mono-tabular opacity-65">HMAC Session Protected</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070B1A] text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-white/10 bg-slate-900/80 backdrop-blur-md px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandMark showWordmark={false} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg font-bold">Admin Command Center</h1>
              <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-400 uppercase tracking-wider font-mono-tabular">
                {verifiedEmail}
              </span>
              {maintenanceMode && (
                <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold text-rose-400 uppercase tracking-wider font-mono-tabular animate-pulse">
                  Maintenance Mode Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Economy governance, anti-abuse triage, escrow revenue, and platform moderation
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            play('tap');
            setAdminToken(null);
            setVerifiedEmail(null);
            logAction('Locked admin gateway');
            onExit();
          }}
          className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
        >
          Lock & Exit
        </button>
      </header>

      {/* Navigation Tabs */}
      <div className="border-b border-white/10 bg-slate-900/40 px-6 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview & Stats', icon: <Shield className="w-4 h-4" /> },
          {
            id: 'economy',
            label: 'Economy & Anti-Abuse',
            icon: <Scale className="w-4 h-4 text-cyan-400" />,
          },
          { id: 'revenue', label: 'Revenue', icon: <DollarSign className="w-4 h-4 text-emerald-400" /> },
          { id: 'listings', label: 'Listing Moderation', icon: <Clock className="w-4 h-4" /> },
          { id: 'organisers', label: 'Organiser Verification', icon: <BadgeCheck className="w-4 h-4" /> },
          { id: 'users', label: 'User Management & Ranks', icon: <Users className="w-4 h-4" /> },
          { id: 'controls', label: 'Advanced Controls & Flags', icon: <Sliders className="w-4 h-4" /> },
          { id: 'reports', label: `Safety Reports (${abuseReports.length})`, icon: <ShieldAlert className="w-4 h-4" /> },
          { id: 'announcements', label: 'Announcements', icon: <Megaphone className="w-4 h-4" /> },
          { id: 'logs', label: 'Audit Logs', icon: <Terminal className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              play('tabSwitch');
              setTab(item.id as never);
            }}
            className={`min-h-[48px] inline-flex items-center gap-2 border-b-2 px-4 text-xs font-semibold transition whitespace-nowrap ${
              tab === item.id
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Main Tab Content */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-6">
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Listings</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-cyan-400">{opportunities.length}</div>
                <p className="text-xs text-slate-400">Active across 12 cities</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Issued Liability</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-emerald-400">
                  {formatCurrencyAmount(economyLiabilityStats.totalLiabilityInr, currency)}
                </div>
                <p className="text-xs text-slate-400">
                  {ecoDraft.totalPointsIssued.toLocaleString()} pts in circulation
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Withdrawals</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-amber-400">
                  {economyLiabilityStats.pendingWithdrawalCount}
                </div>
                <p className="text-xs text-slate-400">
                  {formatCurrencyAmount(economyLiabilityStats.pendingWithdrawalInr, currency)} awaiting SLA review
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Open Abuse Flags</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-rose-400">
                  {economyLiabilityStats.openFlagsCount}
                </div>
                <p className="text-xs text-slate-400">
                  {maintenanceMode ? 'Maintenance Mode ON' : 'Anti-abuse monitor healthy'}
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'economy' && (
          <div className="space-y-7">
            {/* Total Points Issued vs Rupee Liability KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-cyan-500/25 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase">Total Points Issued</div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-cyan-400">
                  {ecoDraft.totalPointsIssued.toLocaleString()} pts
                </div>
                <div className="text-[11px] text-slate-400">
                  Conversion: {ecoDraft.pointsPerTenInr} pts = ₹10
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase">Total Rupee Liability</div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-emerald-400">
                  {formatCurrencyAmount(economyLiabilityStats.totalLiabilityInr, currency)}
                </div>
                <div className="text-[11px] text-slate-400">Backed by platform reserve</div>
              </div>
              <div className="rounded-2xl border border-amber-500/25 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase">Withdrawal Queue</div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-amber-400">
                  {formatCurrencyAmount(economyLiabilityStats.pendingWithdrawalInr, currency)}
                </div>
                <div className="text-[11px] text-slate-400">
                  {economyLiabilityStats.pendingWithdrawalCount} pending ({ecoDraft.withdrawalSlaLabel})
                </div>
              </div>
              <div className="rounded-2xl border border-rose-500/25 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase">Flagged Devices</div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-rose-400">
                  {economyLiabilityStats.openFlagsCount} open
                </div>
                <div className="text-[11px] text-slate-400">Duplicate fingerprint monitor</div>
              </div>
            </div>

            {/* Editable Earning Rates, Caps & Commission */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Earning Rates, Activity Caps & Commission Governance
                  </h2>
                  <p className="text-xs text-slate-400">
                    Adjust sustainable point emissions, daily/monthly caps, minimum withdrawal threshold, and escrow fee %.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    play('success');
                    onUpdateEconomyConfig?.(ecoDraft);
                    logAction(
                      `Updated Economy Settings (Daily cap ${ecoDraft.dailyActivityCapPts}, Monthly cap ${ecoDraft.monthlyActivityCapPts}, Fee ${ecoDraft.platformCommissionPct}%)`
                    );
                    onToast('Economy rates & caps saved');
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 text-xs font-semibold text-white hover:bg-cyan-400 transition"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Economy Settings</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-xs">
                {(
                  [
                    { key: 'dailyLoginPts', label: 'Daily Login (pts)' },
                    { key: 'missionMinPts', label: 'Mission Min (pts)' },
                    { key: 'missionMaxPts', label: 'Mission Max (pts)' },
                    { key: 'eventAttendancePts', label: 'Event Attendance (pts)' },
                    { key: 'profileCompletedPts', label: 'Profile Bonus (1x pts)' },
                    { key: 'referralBonusPts', label: 'Referral Bonus (pts)' },
                    { key: 'dailyActivityCapPts', label: 'Daily Activity Cap (pts)' },
                    { key: 'monthlyActivityCapPts', label: 'Monthly Activity Cap (pts)' },
                    { key: 'minWithdrawalPts', label: 'Min Withdrawal (pts)' },
                    { key: 'pointsPerTenInr', label: 'Points per ₹10' },
                    { key: 'platformCommissionPct', label: 'Platform Commission (%)' },
                  ] as const
                ).map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={ecoDraft[field.key]}
                      onChange={(e) =>
                        setEcoDraft((prev) => ({
                          ...prev,
                          [field.key]: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 font-mono-tabular text-xs text-white"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Review SLA Window
                  </label>
                  <input
                    type="text"
                    value={ecoDraft.withdrawalSlaLabel}
                    onChange={(e) =>
                      setEcoDraft((prev) => ({
                        ...prev,
                        withdrawalSlaLabel: e.target.value,
                      }))
                    }
                    className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* User Withdrawals Queue */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-cyan-400" />
                  <span>User Point Withdrawals Queue ({withdrawalRequests.length})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Minimum {ecoDraft.minWithdrawalPts.toLocaleString()} pts · Admin review window: {ecoDraft.withdrawalSlaLabel}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2 pr-3">Builder</th>
                      <th className="py-2 pr-3">Method & Account</th>
                      <th className="py-2 pr-3">Points</th>
                      <th className="py-2 pr-3">Payout</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {withdrawalRequests.map((wd) => (
                      <tr key={wd.id}>
                        <td className="py-3 pr-3 font-semibold text-white">{wd.userName}</td>
                        <td className="py-3 pr-3 text-slate-300">
                          {wd.method} · <span className="font-mono-tabular">{wd.destination}</span>
                        </td>
                        <td className="py-3 pr-3 font-mono-tabular text-amber-300">
                          {wd.points.toLocaleString()} pts
                        </td>
                        <td className="py-3 pr-3 font-mono-tabular font-bold text-emerald-400">
                          {formatCurrencyAmount(wd.amountInr, currency)}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                              wd.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : wd.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {wd.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={wd.status === 'approved'}
                              onClick={() => {
                                play('success');
                                onModerateWithdrawal?.(wd.id, 'approved');
                                logAction(`Approved withdrawal ${wd.id} (${wd.userName}, ₹${wd.amountInr})`);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-35"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={wd.status === 'rejected'}
                              onClick={() => {
                                play('delete');
                                onModerateWithdrawal?.(wd.id, 'rejected');
                                logAction(`Rejected withdrawal ${wd.id} (${wd.userName})`);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/30 disabled:opacity-35"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Flagged Activity Queue (Anti-Abuse) */}
            <div className="rounded-2xl border border-rose-500/25 bg-slate-900/70 p-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Flag className="w-4 h-4 text-rose-400" />
                  <span>Flagged Activity & Duplicate Device Queue</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Review referral abuse alerts, duplicate device fingerprints, and rapid velocity flags.
                </p>
              </div>

              <div className="space-y-3">
                {flaggedActivities.map((flag) => (
                  <div
                    key={flag.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-white">
                          {flag.userName}
                        </span>
                        <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono-tabular text-[10px] text-slate-300">
                          {flag.deviceId}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            flag.severity === 'high'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {flag.severity} risk
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                            flag.status === 'cleared'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : flag.status === 'frozen'
                              ? 'bg-rose-500/20 text-rose-400'
                              : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {flag.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{flag.reason}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={flag.status === 'cleared'}
                        onClick={() => {
                          play('success');
                          onModerateFlagged?.(flag.id, 'cleared');
                          logAction(`Cleared abuse flag for ${flag.userName}`);
                        }}
                        className="min-h-[34px] rounded-xl bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-40"
                      >
                        Clear Flag
                      </button>
                      <button
                        type="button"
                        disabled={flag.status === 'frozen'}
                        onClick={() => {
                          play('warning');
                          onModerateFlagged?.(flag.id, 'frozen');
                          logAction(`Froze earning privileges for ${flag.userName}`);
                        }}
                        className="min-h-[34px] rounded-xl bg-rose-500/20 px-3 text-xs font-semibold text-rose-400 hover:bg-rose-500/30 disabled:opacity-40"
                      >
                        Freeze Account
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'revenue' && (
          <div className="space-y-8">
            {/* Revenue Header & Currency Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  <span>Platform Revenue & Treasury</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Admin-only financial overview, plan benchmarks, sponsored promotions, and payout settlements.
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-white/15 bg-slate-900 p-1">
                {(['INR', 'USD'] as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      play('tabSwitch');
                      onChangeCurrency(code);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      currency === code
                        ? 'bg-cyan-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {code === 'INR' ? 'INR ₹' : 'USD $'}
                  </button>
                ))}
              </div>
            </div>

            {/* 1. Revenue Overview KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Total 6-Mo Earnings
                </div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-emerald-400">
                  {formatCurrencyAmount(revenueStats.totalEarnings, currency)}
                </div>
                <div className="text-[11px] text-emerald-300/80">+14.7% MoM growth</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Active Plan MRR
                </div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-cyan-400">
                  {formatCurrencyAmount(revenueStats.activeMrr, currency)}
                </div>
                <div className="text-[11px] text-slate-400">
                  {adminRevenue.plans.reduce((a, p) => a + p.subscribers, 0).toLocaleString()} total subscribers
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Promotions & Verification
                </div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-amber-400">
                  {formatCurrencyAmount(
                    revenueStats.totalPromoted + revenueStats.totalVerification,
                    currency
                  )}
                </div>
                <div className="text-[11px] text-slate-400">Featured boosts + audits</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Event Commission
                </div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-violet-400">
                  {formatCurrencyAmount(revenueStats.totalCommission, currency)}
                </div>
                <div className="text-[11px] text-slate-400">
                  {ecoDraft.platformCommissionPct}% paid-event escrow fee
                </div>
              </div>
            </div>

            {/* Monthly Line Chart + Breakdown by Source */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-white">
                  Monthly Revenue Growth (Jul – Dec)
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={adminRevenue.monthlySeries}
                      margin={{ top: 8, right: 12, left: -10, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <Tooltip
                        formatter={(val) => formatCurrencyAmount(Number(val ?? 0), currency)}
                        contentStyle={{
                          backgroundColor: '#070B14',
                          borderColor: 'rgba(255,255,255,0.15)',
                          borderRadius: '12px',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line type="monotone" dataKey="total" name="Total" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="subscriptions" name="Subscriptions" stroke="#22D3EE" strokeWidth={2} dot={{ r: 2.5 }} />
                      <Line type="monotone" dataKey="promoted" name="Promoted" stroke="#FACC15" strokeWidth={2} dot={{ r: 2.5 }} />
                      <Line type="monotone" dataKey="commission" name="Commission" stroke="#A855F7" strokeWidth={2} dot={{ r: 2.5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-4">
                <h3 className="font-display text-sm font-bold text-white">
                  Revenue Breakdown by Source
                </h3>
                <div className="space-y-3.5">
                  {[
                    { label: 'Subscriptions', amount: revenueStats.totalSubs, color: '#22D3EE' },
                    { label: 'Promoted Listings', amount: revenueStats.totalPromoted, color: '#FACC15' },
                    { label: 'Verification Fees', amount: revenueStats.totalVerification, color: '#2DD4BF' },
                    { label: 'Event Commission', amount: revenueStats.totalCommission, color: '#A855F7' },
                  ].map((src) => {
                    const pct = Math.round(
                      (src.amount / Math.max(1, revenueStats.totalEarnings)) * 100
                    );
                    return (
                      <div key={src.label} className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-200">{src.label}</span>
                          <span className="font-mono-tabular font-bold text-white">
                            {formatCurrencyAmount(src.amount, currency)}{' '}
                            <span className="text-slate-400">({pct}%)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, background: src.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Plans Manager (Admin Revenue Only) */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Plans Manager (Free, Pro & Institution)
                </h3>
                <p className="text-xs text-slate-400">
                  Edit internal billing tiers, feature matrices, and subscriber counts. Isolated from Organiser Studio self-serve pricing.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {adminRevenue.plans.map((plan) => {
                  const draft = planDrafts[plan.id] || {
                    priceInr: plan.priceInr,
                    featuresText: plan.features.join('\n'),
                    subscribers: plan.subscribers,
                  };
                  return (
                    <div
                      key={plan.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-display text-sm font-bold text-white">
                            {plan.name}
                          </div>
                          <div className="text-[11px] text-slate-400">{plan.tagline}</div>
                        </div>
                        <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold text-cyan-400">
                          {draft.subscribers} subs
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <label className="block text-[11px] text-slate-400">Price (INR ₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={draft.priceInr}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: {
                                  ...draft,
                                  priceInr: Math.max(0, Number(e.target.value)),
                                },
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400">Subscribers</label>
                          <input
                            type="number"
                            min={0}
                            value={draft.subscribers}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: {
                                  ...draft,
                                  subscribers: Math.max(0, Number(e.target.value)),
                                },
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="text-xs">
                        <label className="block text-[11px] text-slate-400">
                          Features (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={draft.featuresText}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...draft, featuresText: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 p-2 text-xs text-white"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          play('success');
                          const nextFeatures = draft.featuresText
                            .split('\n')
                            .map((f) => f.trim())
                            .filter(Boolean);
                          onUpdateAdminPlan(plan.id, {
                            priceInr: draft.priceInr,
                            features: nextFeatures,
                            subscribers: draft.subscribers,
                          });
                          logAction(
                            `Updated Admin Revenue plan "${plan.name}" (₹${draft.priceInr}, ${draft.subscribers} subs)`
                          );
                          onToast(`Saved ${plan.name} plan config`);
                        }}
                        className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-3 text-xs font-semibold text-white hover:bg-cyan-400 transition"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Plan</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. Promotions Manager */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Promotions Manager</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Approve, set placement fees, and schedule featured listings and sponsored challenges.
                </p>
              </div>

              <div className="space-y-3">
                {adminRevenue.promotions.map((promo) => {
                  const draft = promoDrafts[promo.id] || {
                    priceInr: promo.priceInr,
                    scheduledDate: promo.scheduledDate,
                  };
                  return (
                    <div
                      key={promo.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 uppercase">
                            {promo.kind === 'featured-listing'
                              ? 'Featured Listing'
                              : 'Sponsored Challenge'}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                              promo.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : promo.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-cyan-500/20 text-cyan-300'
                            }`}
                          >
                            {promo.status}
                          </span>
                        </div>
                        <div className="font-display text-sm font-semibold text-white">
                          {promo.title}
                        </div>
                        <div className="text-xs text-slate-400">
                          Organiser: {promo.organiserName}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <div>
                          <label className="block text-[10px] text-slate-400">Fee (INR ₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={draft.priceInr}
                            onChange={(e) =>
                              setPromoDrafts((prev) => ({
                                ...prev,
                                [promo.id]: {
                                  ...draft,
                                  priceInr: Math.max(0, Number(e.target.value)),
                                },
                              }))
                            }
                            className="w-24 rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-slate-400">Schedule</label>
                          <input
                            type="date"
                            value={draft.scheduledDate}
                            onChange={(e) =>
                              setPromoDrafts((prev) => ({
                                ...prev,
                                [promo.id]: { ...draft, scheduledDate: e.target.value },
                              }))
                            }
                            className="rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 font-mono-tabular text-xs text-white"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 pt-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              play('success');
                              onUpdateAdminPromotion(promo.id, {
                                status: 'approved',
                                priceInr: draft.priceInr,
                                scheduledDate: draft.scheduledDate,
                              });
                              logAction(
                                `Approved & scheduled promo "${promo.title}" (${draft.scheduledDate}, ₹${draft.priceInr})`
                              );
                              onToast(`Scheduled "${promo.title}"`);
                            }}
                            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/30"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve & Schedule</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              play('delete');
                              onUpdateAdminPromotion(promo.id, { status: 'rejected' });
                              logAction(`Rejected promo "${promo.title}"`);
                              onToast(`Rejected promotion "${promo.title}"`);
                            }}
                            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 text-xs font-semibold text-rose-400 hover:bg-rose-500/30"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Payouts & Rewards Cost Summary */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-cyan-400" />
                    <span>Payouts & Rewards Cost Summary</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Review bounty payouts, organiser ticket settlements, and reward redemption costs.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5">
                    <span className="text-amber-300/80">Rewards Cost: </span>
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {formatCurrencyAmount(adminRevenue.rewardsFulfillmentCostInr, currency)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5">
                    <span className="text-emerald-300/80">Approved Payouts: </span>
                    <span className="font-mono-tabular font-bold text-emerald-300">
                      {formatCurrencyAmount(revenueStats.approvedPayouts, currency)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5">
                    <span className="text-cyan-300/80">Pending Queue: </span>
                    <span className="font-mono-tabular font-bold text-cyan-300">
                      {formatCurrencyAmount(revenueStats.pendingPayouts, currency)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2.5 pr-4">Recipient</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5 pr-4">Reason</th>
                      <th className="py-2.5 pr-4">Amount</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {adminRevenue.payouts.map((pay) => (
                      <tr key={pay.id} className="text-slate-200">
                        <td className="py-3 pr-4 font-semibold text-white">{pay.recipientName}</td>
                        <td className="py-3 pr-4 capitalize">
                          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold">
                            {pay.recipientType}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-300 max-w-[260px] truncate">{pay.reason}</td>
                        <td className="py-3 pr-4 font-mono-tabular font-bold text-white">
                          {formatCurrencyAmount(pay.amountInr, currency)}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                              pay.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : pay.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {pay.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={pay.status === 'approved'}
                              onClick={() => {
                                play('success');
                                onModeratePayout(pay.id, 'approved');
                                logAction(`Approved payout to ${pay.recipientName} (₹${pay.amountInr})`);
                                onToast(`Approved payout to ${pay.recipientName}`);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-35"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={pay.status === 'rejected'}
                              onClick={() => {
                                play('delete');
                                onModeratePayout(pay.id, 'rejected');
                                logAction(`Rejected payout to ${pay.recipientName}`);
                                onToast(`Rejected payout for ${pay.recipientName}`);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/30 disabled:opacity-35"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'listings' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 p-5 rounded-2xl">
              <div>
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <span>India Cities Dataset Seed</span>
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">All 36 States & UTs</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Import open-licensed districts, towns, and cities into Firestore for searchable location filtering.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  play('success');
                  try {
                    const count = await batchImportIndiaCitiesToFirestore();
                    onToast(`Successfully seeded ${count} cities & districts to Firestore!`);
                  } catch (e: any) {
                    onToast(`City seed failed: ${e?.message || 'Unknown error'}`);
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-cyan-500 font-semibold text-white hover:bg-cyan-400 transition inline-flex items-center gap-2 text-xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>Import Cities Dataset</span>
              </button>
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold">Listing Moderation Queue</h2>
              {opportunities.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-8 text-center space-y-3">
                  <Clock className="w-8 h-8 text-slate-500 mx-auto" />
                  <div className="font-display text-sm font-semibold text-slate-300">No pending or active listings in Firestore</div>
                  <p className="text-xs text-slate-500">Use the city import above or organizers can submit new listings.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {opportunities.map((opp) => (
                    <div
                      key={opp.id}
                      className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-400 uppercase">
                            {opp.category}
                          </span>
                          {opp.verifiedSource && (
                            <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                              <BadgeCheck className="w-3 h-3" />
                              <span>Verified Source</span>
                            </span>
                          )}
                          <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-400 uppercase">
                            {opp.status}
                          </span>
                          <span className="text-xs text-slate-400">Organiser: {opp.organiser.name}</span>
                        </div>
                        <div className="font-display text-sm font-semibold text-white">{opp.title}</div>
                        <div className="text-xs text-slate-400">
                          {opp.city} · Deadline: {opp.deadlineISO?.slice(0, 10)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {opp.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              play('success');
                              onUpdateOpportunityStatus(opp.id, 'approved');
                              logAction(`Approved listing: ${opp.title}`);
                              onToast(`Approved listing "${opp.title}"`);
                            }}
                            className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/30 transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        )}
                        {opp.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => {
                              play('delete');
                              onUpdateOpportunityStatus(opp.id, 'rejected');
                              logAction(`Rejected listing: ${opp.title}`);
                              onToast(`Rejected listing "${opp.title}"`);
                            }}
                            className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 text-xs font-semibold text-rose-400 hover:bg-rose-500/30 transition"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'organisers' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold">Organiser Verification Requests</h2>
            <div className="space-y-3">
              {['CivicLabs India', 'OpenBuilders', 'StudioK', 'Bandra Collective'].map((org, idx) => (
                <div
                  key={org}
                  className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400 font-bold">
                      {org.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-display text-sm font-semibold text-white flex items-center gap-1.5">
                        <span>{org}</span>
                        {idx < 2 && <BadgeCheck className="w-4 h-4 text-cyan-400" />}
                      </div>
                      <div className="text-xs text-slate-400">
                        Status: {idx < 2 ? 'Verified' : 'Pending Verification'}
                      </div>
                    </div>
                  </div>
                  {idx >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        play('success');
                        onVerifyOrganiser(`org-${idx}`);
                        logAction(`Granted verified badge to ${org}`);
                        onToast(`Granted Verified Badge to ${org}!`);
                      }}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 text-xs font-semibold text-white hover:bg-cyan-400 transition"
                    >
                      <BadgeCheck className="w-4 h-4" />
                      <span>Verify Organiser</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-6">
            <h2 className="font-display text-lg font-bold">User Ranks & Points Administration</h2>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <div className="font-display text-base font-bold text-white">
                    {profile.name} (@{profile.username})
                  </div>
                  <div className="text-xs text-slate-400">
                    {profile.email} · Current Rank:{' '}
                    <span className="text-cyan-400 font-bold">{currentRank}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-300">Launch Points (XP):</span>
                  <span className="font-mono-tabular text-lg font-bold text-amber-400">
                    {simulatedPoints} PTS
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    Adjust User Points & Test Rank Progression
                  </span>
                  <span className="font-mono-tabular text-cyan-400 font-bold">
                    {simulatedPoints} / 1200 XP
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1200}
                  step={25}
                  value={simulatedPoints}
                  onChange={(e) => {
                    play('slider');
                    setSimulatedPoints(Number(e.target.value));
                  }}
                  className="w-full accent-cyan-400"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Rookie (0)</span>
                  <span>Apprentice (25)</span>
                  <span>Explorer (90)</span>
                  <span>Commander (380)</span>
                  <span>Legend (800)</span>
                  <span>Cosmic Icon (1000+)</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    play('success');
                    logAction(`Updated user XP to ${simulatedPoints} (Rank: ${currentRank})`);
                    onToast(`Successfully updated user rank to ${currentRank}!`);
                  }}
                  className="min-h-[42px] rounded-xl bg-cyan-500 px-5 text-xs font-semibold text-white hover:bg-cyan-400 transition"
                >
                  Save Rank & Points to Profile
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'controls' && (
          <div className="space-y-6">
            <h2 className="font-display text-lg font-bold">Advanced Platform Controls & Feature Flags</h2>

            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-rose-300">
                    Global Maintenance Mode
                  </h3>
                  <p className="text-xs text-rose-200/80">
                    Lock platform participation and display maintenance banner to all non-admin visitors.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    play(!maintenanceMode ? 'toggleOn' : 'toggleOff');
                    setMaintenanceMode((v) => !v);
                    logAction(`Toggled Maintenance Mode: ${!maintenanceMode ? 'ON' : 'OFF'}`);
                    onToast(`Maintenance Mode is now ${!maintenanceMode ? 'ACTIVE' : 'OFF'}`);
                  }}
                  className={`min-h-[40px] px-5 rounded-xl font-bold text-xs transition ${
                    maintenanceMode
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {maintenanceMode ? 'Maintenance ON' : 'Maintenance OFF'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-4">
              <h3 className="font-display text-base font-bold">Live Feature Flags</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'aiCopilot', label: 'NOVA AI Copilot Assistant', desc: 'Enable generative assistant drawer' },
                  { key: 'soundEngine', label: 'Web Audio Sound Engine', desc: 'Pentatonic cues & ambient loop' },
                  { key: 'pwaSync', label: 'PWA Offline & Cloud Sync', desc: 'Background persistence & sync' },
                  { key: 'betaRegistration', label: 'Beta Event Registrations', desc: 'Early access ticketing flow' },
                ].map((flag) => {
                  const active = featureFlags[flag.key as keyof typeof featureFlags];
                  return (
                    <div
                      key={flag.key}
                      className="rounded-xl border border-white/10 bg-white/5 p-4 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-white text-xs">{flag.label}</div>
                        <div className="text-[11px] text-slate-400">{flag.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          play(active ? 'toggleOff' : 'toggleOn');
                          setFeatureFlags((prev) => ({ ...prev, [flag.key]: !active }));
                          logAction(`Toggled feature flag [${flag.key}] to ${!active}`);
                          onToast(`Feature flag "${flag.label}" set to ${!active ? 'Enabled' : 'Disabled'}`);
                        }}
                        className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold transition ${
                          active ? 'bg-cyan-500 text-white' : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {active ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'reports' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold">Safety, Legal & Abuse Reports</h2>
            {abuseReports.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-8 text-center text-slate-400 space-y-2">
                <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                <div className="font-semibold text-white">No active safety reports</div>
                <p className="text-xs">
                  All platform listings comply with Launchpad community guidelines.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {abuseReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 uppercase">
                          {rep.category}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-slate-400">
                          Target: {rep.targetRef}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                            rep.status === 'reviewed'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {rep.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200">{rep.details}</p>
                    </div>
                    <button
                      type="button"
                      disabled={rep.status === 'reviewed'}
                      onClick={() => {
                        play('success');
                        onResolveAbuseReport?.(rep.id);
                        logAction(`Marked abuse report ${rep.id} as reviewed`);
                      }}
                      className="min-h-[34px] shrink-0 rounded-xl bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-40"
                    >
                      Mark Reviewed
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'announcements' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold">Broadcast Global Announcement</h2>
            <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Announcement Title
                </label>
                <input
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g. Launchpad 3.0 Weekend Hackathon Special"
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-4 text-sm text-white placeholder-white/30 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Message Body
                </label>
                <textarea
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder="Enter broadcast details..."
                  rows={4}
                  className="w-full rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-white placeholder-white/30 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!annTitle.trim() || !annBody.trim()) {
                    play('error');
                    onToast('Please enter title and message body.');
                    return;
                  }
                  play('success');
                  onBroadcastAnnouncement(annTitle.trim(), annBody.trim());
                  logAction(`Broadcasted announcement: ${annTitle.trim()}`);
                  onToast('Broadcast announcement sent to all user inboxes!');
                  setAnnTitle('');
                  setAnnBody('');
                }}
                className="min-h-[46px] rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 hover:brightness-110 transition"
              >
                Broadcast to All Users
              </button>
            </div>
          </div>
        )}

        {tab === 'logs' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">System Audit Logs & Telemetry</h2>
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  setAuditLogs([]);
                  onToast('Audit logs cleared');
                }}
                className="min-h-[36px] rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-300 hover:bg-white/10 transition"
              >
                Clear Logs
              </button>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950 p-4 font-mono text-xs space-y-2 max-h-96 overflow-y-auto">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between border-b border-white/5 pb-2"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-cyan-400 font-bold">[{log.timestamp}]</span>
                    <span className="text-slate-200">{log.action}</span>
                  </div>
                  <span className="text-slate-500 text-[11px]">{log.admin}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

