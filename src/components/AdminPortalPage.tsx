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
  Edit3,
  Flag,
  Lock,
  MapPin,
  Megaphone,
  PlusCircle,
  Save,
  Scale,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Terminal,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { EVENT_TYPES, INTEREST_CATEGORIES } from '../data/categories';
import {
  DEFAULT_ECONOMY_CONFIG,
  formatCurrencyAmount,
  pointsToCurrencyInr,
} from '../data/earningData';
import { resolveIndiaCity } from '../data/indiaCities';
import { useSound } from '../hooks/useSound';
import {
  AbuseReport,
  AdminPlanConfig,
  AdminPromotionItem,
  AdminRealStats,
  AdminRevenueState,
  CityRequest,
  CurrencyCode,
  EconomyConfig,
  EventMode,
  EventType,
  FlaggedActivityItem,
  IndiaCity,
  InterestCategory,
  Opportunity,
  OpportunityStatus,
  OrganiserPlanTier,
  UserProfile,
  UserRank,
  WithdrawalRequest,
} from '../types/launchpad';
import { getUserRank } from '../utils/matching';
import {
  batchImportIndiaCitiesToFirestore,
  fetchAllWalletsTotalPointsForAdmin,
  fetchAuditLogsFromFirestore,
  fetchRealMembersFromFirestore,
  FirestoreMemberRecord,
  logAdminActionToFirestore,
  OpportunityWritePayload,
  setWalletPointsAsAdmin,
} from '../services/firebaseSync';
import { BrandMark } from './BrandMark';
import { IndiaLocationPicker } from './IndiaLocationPicker';

interface AdminPortalPageProps {
  profile: UserProfile;
  authUserUid?: string | null;
  authUserEmail?: string | null;
  isDemoMode?: boolean;
  opportunities: Opportunity[];
  adminRevenue: AdminRevenueState;
  realStats?: AdminRealStats;
  customCities?: IndiaCity[];
  cityRequests?: CityRequest[];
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
  onUpdateOpportunityStatus: (id: string, status: 'approved' | 'rejected', reason?: string) => void;
  onCreateAdminListing?: (payload: OpportunityWritePayload) => Promise<void>;
  onEditOpportunity?: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onDeleteOpportunity?: (id: string) => Promise<void>;
  onModerateCityRequest?: (req: CityRequest, decision: 'approved' | 'rejected') => Promise<void>;
  onCitiesImported?: () => void;
  onVerifyOrganiser: (organiserId: string) => void;
  onBroadcastAnnouncement: (title: string, body: string) => void;
  onAdminUpdateOwnPoints?: (nextPoints: number) => void;
  onToast: (msg: string, options?: { retryLabel?: string; onRetry?: () => void }) => void;
  onExit: () => void;
  demoData: boolean;
  onToggleDemoData: (enabled: boolean) => void;
}

export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
  profile,
  authUserUid,
  authUserEmail,
  isDemoMode = false,
  opportunities,
  adminRevenue,
  realStats,
  customCities = [],
  cityRequests = [],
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
  onCreateAdminListing,
  onEditOpportunity,
  onDeleteOpportunity,
  onModerateCityRequest,
  onCitiesImported,
  onVerifyOrganiser,
  onBroadcastAnnouncement,
  onAdminUpdateOwnPoints,
  onToast,
  onExit,
  demoData,
  onToggleDemoData,
}) => {
  const { play } = useSound();
  const isAdmin = profile.role === 'admin' && !isDemoMode;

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

  useEffect(() => {
    const nextPlans = {} as Record<
      OrganiserPlanTier,
      { priceInr: number; featuresText: string; subscribers: number }
    >;
    adminRevenue.plans.forEach((pl: AdminPlanConfig) => {
      nextPlans[pl.id] = {
        priceInr: pl.priceInr,
        featuresText: pl.features.join('\n'),
        subscribers: pl.subscribers,
      };
    });
    setPlanDrafts(nextPlans);

    const nextPromos: Record<string, { priceInr: number; scheduledDate: string }> = {};
    adminRevenue.promotions.forEach((pr) => {
      nextPromos[pr.id] = { priceInr: pr.priceInr, scheduledDate: pr.scheduledDate };
    });
    setPromoDrafts(nextPromos);
  }, [adminRevenue.plans, adminRevenue.promotions]);

  const [liveTotalPointsIssued, setLiveTotalPointsIssued] = useState<number>(0);

  // Listing moderation, rejection reason, editing & Add listing state
  const [listingFilter, setListingFilter] = useState<'all' | OpportunityStatus>('all');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [editingOppId, setEditingOppId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    title: string;
    organiserName: string;
    city: string;
    deadlineDate: string;
    applyLink: string;
    sourceUrl: string;
    contactEmail: string;
    description: string;
  } | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [savingListing, setSavingListing] = useState(false);
  const [newListing, setNewListing] = useState({
    title: '',
    organiserName: '',
    category: 'Tech' as InterestCategory,
    eventType: 'hackathon' as EventType,
    mode: 'in-person' as EventMode,
    city: 'Bengaluru',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    lat: 12.9716,
    lng: 77.5946,
    deadlineDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    applyLink: '',
    sourceUrl: '',
    contactEmail: '',
    isPaid: false,
    paidAmountInr: 0,
    description: '',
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

  const displayedPointsIssued = demoData ? ecoDraft.totalPointsIssued : liveTotalPointsIssued;

  const economyLiabilityStats = useMemo(() => {
    const totalLiabilityInr = pointsToCurrencyInr(
      displayedPointsIssued,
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
  }, [displayedPointsIssued, ecoDraft.pointsPerTenInr, withdrawalRequests, flaggedActivities]);

  // Advanced controls state
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [featureFlags, setFeatureFlags] = useState({
    aiCopilot: true,
    soundEngine: true,
    pwaSync: true,
    betaRegistration: false,
  });
  const [simulatedPoints, setSimulatedPoints] = useState(profile.points);
  const [targetWalletUid, setTargetWalletUid] = useState<string>(authUserUid || '');
  const [firestoreMembers, setFirestoreMembers] = useState<FirestoreMemberRecord[]>([]);
  const [savingWallet, setSavingWallet] = useState(false);
  const currentRank: UserRank = getUserRank(simulatedPoints);

  const [auditLogs, setAuditLogs] = useState<
    { id: string; timestamp: string; action: string; admin: string }[]
  >([]);

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  useEffect(() => {
    if (authUserUid && !targetWalletUid) {
      setTargetWalletUid(authUserUid);
    }
  }, [authUserUid, targetWalletUid]);

  const loadAuditLogs = () => {
    if (!isAdmin) return;
    void fetchAuditLogsFromFirestore()
      .then((logs) => setAuditLogs(logs))
      .catch(() => {
        onToast('Failed to load audit logs from Firestore.', {
          retryLabel: 'Retry',
          onRetry: loadAuditLogs,
        });
      });
  };

  useEffect(() => {
    if (!isAdmin) return;
    loadAuditLogs();
    void fetchRealMembersFromFirestore()
      .then((members) => setFirestoreMembers(members))
      .catch(() => {});
    void fetchAllWalletsTotalPointsForAdmin()
      .then((pts) => setLiveTotalPointsIssued(pts))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const logAction = (action: string) => {
    const adminEmail = authUserEmail || profile.email || 'admin';
    if (isAdmin) {
      void logAdminActionToFirestore(adminEmail, action).catch(() => {
        onToast('Failed to save audit log to Firestore.', {
          retryLabel: 'Retry',
          onRetry: () => logAction(action),
        });
      });
    }
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        action,
        admin: adminEmail,
      },
      ...prev,
    ]);
  };

  useEffect(() => {
    if (!isAdmin) return;
    let timeoutId: number;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        logAction('Admin session timed out due to 15 minutes of inactivity');
        onToast('Admin session timed out due to 15 minutes of inactivity.');
        onExit();
      }, 15 * 60 * 1000);
    };

    const events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, onExit, onToast]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#070B1A] p-4 text-white">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md rounded-3xl border border-rose-500/30 bg-slate-900/90 p-8 shadow-2xl backdrop-blur-xl space-y-6 text-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400 mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="font-display text-xl font-bold">Access Restricted</h1>
          <p className="text-xs text-slate-400">
            The Admin Command Center is accessible only to signed-in users whose Firestore profile role is set to <strong className="text-cyan-400">admin</strong>.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="w-full min-h-[42px] rounded-xl bg-slate-800 text-xs font-semibold text-white hover:bg-slate-700 transition"
          >
            Return to Launchpad
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070B1A] text-slate-100 flex flex-col">
      {demoData && (
        <div className="sticky top-0 z-50 bg-amber-500 text-slate-950 px-6 py-2.5 font-mono text-xs font-bold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>DEMO DATA ACTIVE — SIMULATED METRICS & PREVIEWS</span>
          </div>
          <button
            type="button"
            onClick={() => onToggleDemoData(false)}
            className="rounded bg-slate-950 px-3 py-1 text-white hover:bg-slate-900 transition text-[11px]"
          >
            Turn Off Demo Data
          </button>
        </div>
      )}
      {/* Top Header */}
      <header className="border-b border-white/10 bg-slate-900/80 backdrop-blur-md px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandMark showWordmark={false} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg font-bold">Admin Command Center</h1>
              <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-400 uppercase tracking-wider font-mono-tabular">
                {authUserEmail || profile.email || 'Admin'}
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
            logAction('Exited Admin Command Center');
            onExit();
          }}
          className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
        >
          Exit Admin Center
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
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Firestore Listings</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-cyan-400">
                  {realStats ? realStats.totalListings : opportunities.length}
                </div>
                <p className="text-xs text-slate-400">
                  {realStats
                    ? `${realStats.approvedListings} approved · ${realStats.pendingListings} pending`
                    : (() => {
                        const count = new Set(opportunities.map((o) => o.city).filter(Boolean)).size;
                        return count > 0
                          ? `Active across ${count} ${count === 1 ? 'city' : 'cities'}`
                          : 'No active listings yet';
                      })()}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Registered Users &amp; Cities</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-emerald-400">
                  {realStats ? realStats.totalUsers : firestoreMembers.length}
                </div>
                <p className="text-xs text-slate-400">
                  {realStats
                    ? `${realStats.totalCities} India cities · ${realStats.pendingCityRequests} city request(s)`
                    : `${customCities.length} India cities seeded`}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Issued Liability</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-amber-400">
                  {formatCurrencyAmount(economyLiabilityStats.totalLiabilityInr, currency)}
                </div>
                <p className="text-xs text-slate-400">
                  {displayedPointsIssued.toLocaleString()} pts · {economyLiabilityStats.pendingWithdrawalCount} pending payout(s)
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Open Safety Reports</div>
                <div className="font-display text-3xl font-bold font-mono-tabular text-rose-400">
                  {realStats ? realStats.openReports : abuseReports.filter((r) => r.status === 'open').length}
                </div>
                <p className="text-xs text-slate-400">
                  {economyLiabilityStats.openFlagsCount} abuse flags · {maintenanceMode ? 'Maintenance ON' : 'Healthy'}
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
                  {displayedPointsIssued.toLocaleString()} pts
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
                  Total Earnings
                </div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-emerald-400">
                  {formatCurrencyAmount(revenueStats.totalEarnings, currency)}
                </div>
                <div className="text-[11px] text-slate-400">
                  {revenueStats.totalEarnings > 0
                    ? `${adminRevenue.monthlySeries.length} recorded period(s)`
                    : 'No data yet'}
                </div>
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
                  Event Commission ({ecoDraft.platformCommissionPct}%)
                </div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-violet-400">
                  {formatCurrencyAmount(revenueStats.totalCommission, currency)}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={ecoDraft.platformCommissionPct}
                    onChange={(e) =>
                      setEcoDraft((prev) => ({
                        ...prev,
                        platformCommissionPct: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-16 rounded-lg border border-white/15 bg-slate-950 px-2 py-1 font-mono-tabular text-xs text-white"
                    aria-label="Commission rate percentage"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      play('success');
                      onUpdateEconomyConfig?.(ecoDraft);
                      logAction(`Updated platform commission rate to ${ecoDraft.platformCommissionPct}%`);
                      onToast(`Saved ${ecoDraft.platformCommissionPct}% commission rate to Firestore settings`);
                    }}
                    className="rounded-lg bg-violet-500/25 px-2.5 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/35"
                  >
                    Save Rate
                  </button>
                </div>
              </div>
            </div>

            {/* Monthly Line Chart + Breakdown by Source */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-slate-900/70 p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-white">
                  Monthly Revenue Trend
                </h3>
                {adminRevenue.monthlySeries.length === 0 ? (
                  <div className="h-64 w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-slate-400">
                    <span>No revenue records yet</span>
                    <span className="text-[11px] text-slate-500 mt-1">
                      Chart populates from real Firestore invoices and transactions.
                    </span>
                  </div>
                ) : (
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
                )}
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

              {adminRevenue.promotions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-400">
                  No data yet — sponsored listings and challenges appear here when submitted.
                </div>
              ) : (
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
              )}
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

              {adminRevenue.payouts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-400">
                  No data yet — no payout requests recorded in Firestore.
                </div>
              ) : (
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
              )}
            </div>
          </div>
        )}

        {tab === 'listings' && (
          <div className="space-y-6">
            {/* India Cities Seed */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-white/10 p-5 rounded-2xl">
              <div>
                <h3 className="font-display text-base font-bold text-white flex flex-wrap items-center gap-2">
                  <span>India Cities Dataset Seed</span>
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                    All 36 States &amp; UTs
                  </span>
                  <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300 font-mono-tabular">
                    {realStats ? realStats.totalCities : customCities.length} seeded in Firestore
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Import open-licensed districts, towns, and cities into Firestore for searchable location filtering.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const runSeed = async () => {
                    play('success');
                    try {
                      const count = await batchImportIndiaCitiesToFirestore();
                      logAction(`Seeded ${count} India cities to Firestore`);
                      onToast(`Successfully seeded ${count} cities & districts to Firestore!`);
                      onCitiesImported?.();
                    } catch (e: unknown) {
                      const msg = e instanceof Error ? e.message : 'Unknown error';
                      onToast(`City seed failed: ${msg}`, {
                        retryLabel: 'Retry',
                        onRetry: () => void runSeed(),
                      });
                    }
                  };
                  void runSeed();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-cyan-500 font-semibold text-white hover:bg-cyan-400 transition inline-flex items-center gap-2 text-xs shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Import cities</span>
              </button>
            </div>

            {/* Pending Missing City Requests Queue */}
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-cyan-400" />
                  <span>
                    Pending City Requests ({cityRequests.filter((r) => r.status === 'pending').length})
                  </span>
                </h3>
              </div>
              {cityRequests.filter((r) => r.status === 'pending').length === 0 ? (
                <p className="text-xs text-slate-400">
                  No pending city requests. User requests appear here for Admin review before entering the picker.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {cityRequests
                    .filter((r) => r.status === 'pending')
                    .map((req) => (
                      <div
                        key={req.id}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="text-xs">
                          <div className="font-semibold text-white">
                            {req.name}, {req.state}{' '}
                            <span className="text-slate-400 font-normal">({req.district} district)</span>
                          </div>
                          <div className="text-slate-400 mt-0.5">
                            Requested by {req.requestedByName || req.requestedBy}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              play('success');
                              void onModerateCityRequest?.(req, 'approved');
                              logAction(`Approved missing city request: ${req.name}, ${req.state}`);
                            }}
                            className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/30"
                          >
                            Approve &amp; Add to Cities
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              play('delete');
                              void onModerateCityRequest?.(req, 'rejected');
                              logAction(`Rejected city request: ${req.name}, ${req.state}`);
                            }}
                            className="rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/30"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Admin Add Listing Form */}
            <div className="rounded-2xl border border-cyan-500/30 bg-slate-900/70 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-cyan-400" />
                    <span>Add listing (Admin Verified Source)</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Publishes directly as approved with a Verified source badge.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="min-h-[38px] rounded-xl bg-cyan-500 px-4 text-xs font-semibold text-white hover:bg-cyan-400 transition"
                >
                  {showAddForm ? 'Hide Form' : 'Add listing'}
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newListing.title.trim() || !newListing.organiserName.trim()) {
                      onToast('Title and Organiser Name are required.');
                      return;
                    }
                    if (!/^https?:\/\/.+/i.test(newListing.applyLink) || !/^https?:\/\/.+/i.test(newListing.sourceUrl)) {
                      onToast('Apply link and Source URL must both start with http:// or https://');
                      return;
                    }
                    const submitAdminOpp = async () => {
                      setSavingListing(true);
                      try {
                        const deadlineISO = new Date(`${newListing.deadlineDate}T23:59:00`).toISOString();
                        await onCreateAdminListing?.({
                          title: newListing.title.trim(),
                          organiserName: newListing.organiserName.trim(),
                          category: newListing.category,
                          eventType: newListing.eventType,
                          mode: newListing.mode,
                          city: newListing.mode === 'online' ? 'Online' : newListing.city,
                          state: newListing.mode === 'online' ? undefined : newListing.state,
                          district: newListing.mode === 'online' ? undefined : newListing.district,
                          lat: newListing.mode === 'online' ? 20.5937 : newListing.lat,
                          lng: newListing.mode === 'online' ? 78.9629 : newListing.lng,
                          deadlineISO,
                          applyLink: newListing.applyLink.trim(),
                          sourceUrl: newListing.sourceUrl.trim(),
                          contactEmail: newListing.contactEmail.trim() || undefined,
                          isFree: !newListing.isPaid,
                          isPaidOpportunity: newListing.isPaid,
                          paidAmountInr: newListing.isPaid ? Math.max(0, newListing.paidAmountInr) : 0,
                          description: newListing.description.trim() || newListing.title.trim(),
                        });
                        logAction(`Published admin verified listing: ${newListing.title.trim()}`);
                        setShowAddForm(false);
                        setNewListing((prev) => ({
                          ...prev,
                          title: '',
                          applyLink: '',
                          sourceUrl: '',
                          contactEmail: '',
                          description: '',
                        }));
                      } finally {
                        setSavingListing(false);
                      }
                    };
                    void submitAdminOpp();
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-white/10"
                >
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Title *</label>
                    <input
                      type="text"
                      required
                      value={newListing.title}
                      onChange={(e) => setNewListing((p) => ({ ...p, title: e.target.value }))}
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Organiser *</label>
                    <input
                      type="text"
                      required
                      value={newListing.organiserName}
                      onChange={(e) => setNewListing((p) => ({ ...p, organiserName: e.target.value }))}
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Type</label>
                    <select
                      value={newListing.eventType}
                      onChange={(e) => setNewListing((p) => ({ ...p, eventType: e.target.value as EventType }))}
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    >
                      {EVENT_TYPES.map((et) => (
                        <option key={et.id} value={et.id}>
                          {et.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Category</label>
                    <select
                      value={newListing.category}
                      onChange={(e) => setNewListing((p) => ({ ...p, category: e.target.value as InterestCategory }))}
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    >
                      {INTEREST_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">City or Online</label>
                    <IndiaLocationPicker
                      value={newListing.mode === 'online' ? 'Online' : newListing.city}
                      selectedMode={newListing.mode === 'online' ? 'online' : 'city'}
                      allowAnywhere={false}
                      allowOnline
                      compact
                      customCities={customCities}
                      isAuthenticated={isAdmin}
                      onSelect={(sel) => {
                        if (sel.mode === 'online') {
                          setNewListing((p) => ({ ...p, mode: 'online', city: 'Online' }));
                        } else {
                          setNewListing((p) => ({
                            ...p,
                            mode: 'in-person',
                            city: sel.city,
                            state: sel.state || p.state,
                            district: sel.district || p.district,
                            lat: sel.lat ?? p.lat,
                            lng: sel.lng ?? p.lng,
                          }));
                        }
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Deadline Date *</label>
                    <input
                      type="date"
                      required
                      value={newListing.deadlineDate}
                      onChange={(e) => setNewListing((p) => ({ ...p, deadlineDate: e.target.value }))}
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={newListing.contactEmail}
                      onChange={(e) => setNewListing((p) => ({ ...p, contactEmail: e.target.value }))}
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Apply Link * (https://...)</label>
                    <input
                      type="url"
                      required
                      value={newListing.applyLink}
                      onChange={(e) => setNewListing((p) => ({ ...p, applyLink: e.target.value }))}
                      placeholder="https://..."
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Source URL * (https://...)</label>
                    <input
                      type="url"
                      required
                      value={newListing.sourceUrl}
                      onChange={(e) => setNewListing((p) => ({ ...p, sourceUrl: e.target.value }))}
                      placeholder="https://..."
                      className="w-full min-h-[38px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                    />
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-2 font-semibold text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newListing.isPaid}
                        onChange={(e) => setNewListing((p) => ({ ...p, isPaid: e.target.checked }))}
                        className="h-4 w-4 accent-cyan-400"
                      />
                      <span>Paid Opportunity</span>
                    </label>
                    {newListing.isPaid && (
                      <input
                        type="number"
                        min={0}
                        value={newListing.paidAmountInr}
                        onChange={(e) => setNewListing((p) => ({ ...p, paidAmountInr: Number(e.target.value) || 0 }))}
                        placeholder="Amount ₹"
                        className="w-32 min-h-[36px] rounded-xl border border-white/15 bg-slate-950 px-3 font-mono-tabular text-white"
                      />
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-semibold mb-1">Description *</label>
                    <textarea
                      rows={3}
                      required
                      value={newListing.description}
                      onChange={(e) => setNewListing((p) => ({ ...p, description: e.target.value }))}
                      className="w-full rounded-xl border border-white/15 bg-slate-950 p-3 text-white"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="min-h-[38px] rounded-xl border border-white/15 px-4 text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingListing}
                      className="min-h-[38px] rounded-xl bg-emerald-500 px-5 font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {savingListing ? 'Publishing...' : 'Publish Verified Listing'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Listing Moderation Queue */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">Listing Moderation Queue</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'pending', 'approved', 'rejected', 'expired'] as const).map((statusKey) => (
                    <button
                      key={statusKey}
                      type="button"
                      onClick={() => setListingFilter(statusKey)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                        listingFilter === statusKey
                          ? 'bg-cyan-500 text-white'
                          : 'bg-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {statusKey}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const filtered = opportunities.filter((o) =>
                  listingFilter === 'all' ? true : (o.status || 'pending') === listingFilter
                );
                if (filtered.length === 0) {
                  return (
                    <div className="rounded-2xl border border-white/10 bg-slate-900/40 p-8 text-center space-y-3">
                      <Clock className="w-8 h-8 text-slate-500 mx-auto" />
                      <div className="font-display text-sm font-semibold text-slate-300">
                        No {listingFilter === 'all' ? '' : listingFilter} listings in Firestore
                      </div>
                      <p className="text-xs text-slate-500">
                        Use the &ldquo;Add listing&rdquo; button above or wait for organisers to submit opportunities.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {filtered.map((opp) => (
                      <div
                        key={opp.id}
                        className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-400 uppercase">
                                {opp.category}
                              </span>
                              {opp.verifiedSource && (
                                <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                                  <BadgeCheck className="w-3 h-3" />
                                  <span>Verified source</span>
                                </span>
                              )}
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  opp.status === 'approved'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : opp.status === 'rejected'
                                      ? 'bg-rose-500/20 text-rose-400'
                                      : 'bg-amber-500/20 text-amber-400'
                                }`}
                              >
                                {opp.status || 'pending'}
                              </span>
                              <span className="text-xs text-slate-400">Organiser: {opp.organiser.name}</span>
                            </div>
                            <div className="font-display text-sm font-semibold text-white">{opp.title}</div>
                            <div className="text-xs text-slate-400">
                              {opp.city} · Deadline: {opp.deadlineISO?.slice(0, 10)}
                              {opp.sourceUrl && (
                                <>
                                  {' · '}
                                  <a
                                    href={opp.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-cyan-400 hover:underline"
                                  >
                                    Source URL
                                  </a>
                                </>
                              )}
                            </div>
                            {opp.status === 'rejected' && opp.rejectionReason && (
                              <div className="text-xs text-rose-400">
                                Reason: {opp.rejectionReason}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {opp.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => {
                                  play('success');
                                  onUpdateOpportunityStatus(opp.id, 'approved');
                                  logAction(`Approved listing: ${opp.title}`);
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/30 transition"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            )}
                            {opp.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(rejectingId === opp.id ? null : opp.id);
                                  setRejectReason('');
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 text-xs font-semibold text-rose-400 hover:bg-rose-500/30 transition"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (editingOppId === opp.id) {
                                  setEditingOppId(null);
                                  setEditDraft(null);
                                } else {
                                  setEditingOppId(opp.id);
                                  setEditDraft({
                                    title: opp.title,
                                    organiserName: opp.organiser.name,
                                    city: opp.city,
                                    deadlineDate: opp.deadlineISO?.slice(0, 10) || '',
                                    applyLink: opp.applyLink || '',
                                    sourceUrl: opp.sourceUrl || '',
                                    contactEmail: opp.contactEmail || '',
                                    description: opp.description,
                                  });
                                }
                              }}
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 text-xs font-semibold text-slate-200 hover:bg-white/20 transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            {onDeleteOpportunity && (
                              <button
                                type="button"
                                onClick={() => {
                                  play('delete');
                                  void onDeleteOpportunity(opp.id);
                                  logAction(`Deleted listing: ${opp.title}`);
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/25 transition"
                                aria-label={`Delete ${opp.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {rejectingId === opp.id && (
                          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
                            <input
                              type="text"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Enter rejection reason sent to the organiser..."
                              className="flex-1 min-h-[36px] rounded-xl border border-rose-500/40 bg-slate-950 px-3 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const reason = rejectReason.trim() || 'Incomplete or unverified details';
                                play('delete');
                                onUpdateOpportunityStatus(opp.id, 'rejected', reason);
                                logAction(`Rejected listing "${opp.title}" (${reason})`);
                                setRejectingId(null);
                                setRejectReason('');
                              }}
                              className="min-h-[36px] rounded-xl bg-rose-500 px-4 text-xs font-bold text-white"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        )}

                        {editingOppId === opp.id && editDraft && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-white/10 text-xs">
                            <input
                              type="text"
                              value={editDraft.title}
                              onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                              placeholder="Title"
                              className="min-h-[36px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                            />
                            <input
                              type="text"
                              value={editDraft.organiserName}
                              onChange={(e) => setEditDraft({ ...editDraft, organiserName: e.target.value })}
                              placeholder="Organiser"
                              className="min-h-[36px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                            />
                            <input
                              type="text"
                              value={editDraft.city}
                              onChange={(e) => setEditDraft({ ...editDraft, city: e.target.value })}
                              placeholder="City or Online"
                              className="min-h-[36px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                            />
                            <input
                              type="date"
                              value={editDraft.deadlineDate}
                              onChange={(e) => setEditDraft({ ...editDraft, deadlineDate: e.target.value })}
                              className="min-h-[36px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                            />
                            <input
                              type="url"
                              value={editDraft.applyLink}
                              onChange={(e) => setEditDraft({ ...editDraft, applyLink: e.target.value })}
                              placeholder="Apply Link"
                              className="min-h-[36px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                            />
                            <input
                              type="url"
                              value={editDraft.sourceUrl}
                              onChange={(e) => setEditDraft({ ...editDraft, sourceUrl: e.target.value })}
                              placeholder="Source URL"
                              className="min-h-[36px] rounded-xl border border-white/15 bg-slate-950 px-3 text-white"
                            />
                            <textarea
                              rows={2}
                              value={editDraft.description}
                              onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                              placeholder="Description"
                              className="sm:col-span-2 rounded-xl border border-white/15 bg-slate-950 p-2.5 text-white"
                            />
                            <div className="sm:col-span-2 flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingOppId(null);
                                  setEditDraft(null);
                                }}
                                className="min-h-[34px] rounded-xl border border-white/15 px-3 text-slate-300"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const cityMatch =
                                    editDraft.city.toLowerCase() !== 'online'
                                      ? resolveIndiaCity(editDraft.city, customCities)
                                      : undefined;
                                  void onEditOpportunity?.(opp.id, {
                                    title: editDraft.title.trim(),
                                    organiserName: editDraft.organiserName.trim(),
                                    city: editDraft.city.trim(),
                                    state: cityMatch?.state,
                                    district: cityMatch?.district,
                                    deadlineISO: editDraft.deadlineDate
                                      ? new Date(`${editDraft.deadlineDate}T23:59:00`).toISOString()
                                      : opp.deadlineISO,
                                    applyLink: editDraft.applyLink.trim() || undefined,
                                    sourceUrl: editDraft.sourceUrl.trim() || undefined,
                                    contactEmail: editDraft.contactEmail.trim() || undefined,
                                    description: editDraft.description.trim(),
                                  });
                                  logAction(`Edited listing "${editDraft.title.trim()}"`);
                                  setEditingOppId(null);
                                  setEditDraft(null);
                                }}
                                className="min-h-[34px] rounded-xl bg-cyan-500 px-4 font-semibold text-white"
                              >
                                Save Changes
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {tab === 'organisers' && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold">Organiser Verification Queue</h2>
            {(() => {
              const orgMap = new Map<
                string,
                { id: string; name: string; city: string; verified: boolean; count: number }
              >();
              opportunities.forEach((o) => {
                const key = o.organiser.name.trim() || o.organiser.id;
                const existing = orgMap.get(key);
                if (existing) {
                  existing.count += 1;
                  if (o.organiser.verified || o.verifiedSource) existing.verified = true;
                } else {
                  orgMap.set(key, {
                    id: o.organiser.id,
                    name: o.organiser.name,
                    city: o.city,
                    verified: Boolean(o.organiser.verified || o.verifiedSource),
                    count: 1,
                  });
                }
              });
              const orgList = Array.from(orgMap.values());
              if (orgList.length === 0) {
                return (
                  <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-8 text-center text-xs text-slate-400">
                    No organisers registered yet. Real organisers appear here once they submit listings.
                  </div>
                );
              }
              return (
                <div className="space-y-3">
                  {orgList.map((org) => (
                    <div
                      key={org.name}
                      className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400 font-bold">
                          {org.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-display text-sm font-semibold text-white flex items-center gap-1.5">
                            <span>{org.name}</span>
                            {org.verified && <BadgeCheck className="w-4 h-4 text-cyan-400" />}
                          </div>
                          <div className="text-xs text-slate-400">
                            {org.city} · {org.count} listing(s) · Status:{' '}
                            {org.verified ? 'Verified' : 'Pending Verification'}
                          </div>
                        </div>
                      </div>
                      {!org.verified && (
                        <button
                          type="button"
                          onClick={() => {
                            play('success');
                            onVerifyOrganiser(org.id);
                            logAction(`Granted verified badge to ${org.name}`);
                            onToast(`Granted Verified Badge to ${org.name}!`);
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
              );
            })()}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-6">
            <h2 className="font-display text-lg font-bold">User Wallets, Ranks & Points Administration</h2>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <div className="font-display text-base font-bold text-white">
                    {profile.name} (@{profile.username})
                  </div>
                  <div className="text-xs text-slate-400">
                    {profile.email} · Target Rank:{' '}
                    <span className="text-cyan-400 font-bold">{currentRank}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-300">Wallet Points:</span>
                  <span className="font-mono-tabular text-lg font-bold text-amber-400">
                    {simulatedPoints} PTS
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Select User Account
                  </label>
                  <select
                    value={targetWalletUid}
                    onChange={(e) => setTargetWalletUid(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-white/15 bg-slate-950 px-3 text-xs text-white"
                  >
                    {authUserUid && (
                      <option value={authUserUid}>
                        My Account ({authUserEmail || authUserUid})
                      </option>
                    )}
                    {firestoreMembers
                      .filter((m) => m.uid !== authUserUid)
                      .map((m) => (
                        <option key={m.uid} value={m.uid}>
                          {m.name} (@{m.username}) — {m.uid.slice(0, 8)}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Or Enter User UID Directly
                  </label>
                  <input
                    type="text"
                    value={targetWalletUid}
                    onChange={(e) => setTargetWalletUid(e.target.value.trim())}
                    placeholder="Firebase UID"
                    className="w-full min-h-[40px] rounded-xl border border-white/15 bg-slate-950 px-3 font-mono-tabular text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    Adjust User Wallet Points (Admin Override)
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
                  disabled={savingWallet || !targetWalletUid}
                  onClick={() => {
                    const saveWallet = async () => {
                      if (!targetWalletUid) return;
                      setSavingWallet(true);
                      try {
                        const savedPts = await setWalletPointsAsAdmin(
                          targetWalletUid,
                          simulatedPoints,
                          currentRank
                        );
                        play('success');
                        if (targetWalletUid === authUserUid) {
                          onAdminUpdateOwnPoints?.(savedPts);
                        }
                        logAction(
                          `Adjusted wallet for ${targetWalletUid} to ${savedPts} pts (Rank: ${currentRank})`
                        );
                        onToast(`Updated wallet to ${savedPts} pts (${currentRank})!`);
                      } catch {
                        play('error');
                        onToast('Failed to update wallet in Firestore.', {
                          retryLabel: 'Retry',
                          onRetry: () => void saveWallet(),
                        });
                      } finally {
                        setSavingWallet(false);
                      }
                    };
                    void saveWallet();
                  }}
                  className="min-h-[42px] rounded-xl bg-cyan-500 px-5 text-xs font-semibold text-white hover:bg-cyan-400 transition disabled:opacity-50"
                >
                  {savingWallet ? 'Saving Wallet...' : 'Save Wallet & Rank to Firestore'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'controls' && (
          <div className="space-y-6">
            <h2 className="font-display text-lg font-bold">Advanced Platform Controls & Feature Flags</h2>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-amber-300">
                    Demo Data Toggle (Off by default)
                  </h3>
                  <p className="text-xs text-amber-200/80">
                    When ON, display simulated figures across Admin Revenue, Organiser Studio and Leaderboards. Never mixes real and demo numbers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    play(!demoData ? 'toggleOn' : 'toggleOff');
                    onToggleDemoData(!demoData);
                    logAction(`Toggled Demo Data: ${!demoData ? 'ON' : 'OFF'}`);
                    onToast(`Demo Data is now ${!demoData ? 'ACTIVE' : 'OFF'}`);
                  }}
                  className={`min-h-[40px] px-5 rounded-xl font-bold text-xs transition ${
                    demoData
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {demoData ? 'Demo Data ON' : 'Demo Data OFF'}
                </button>
              </div>
            </div>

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
                  { key: 'pwaSync', label: 'Cloud Sync', desc: 'Firestore account & ledger persistence' },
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
              <h2 className="font-display text-lg font-bold">Admin Audit Logs</h2>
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

