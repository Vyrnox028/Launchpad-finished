import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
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
  BadgeCheck,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Crown,
  Eye,
  Lock,
  PlusCircle,
  QrCode,
  ScanLine,
  Search,
  ShieldAlert,
  Sparkles,
  Ticket,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { EVENT_TYPES, INTEREST_CATEGORIES } from '../data/categories';
import { resolveIndiaCity } from '../data/indiaCities';
import {
  ORGANISER_PRICING_PLANS,
  OrganiserPricingPlan,
  PAID_CATEGORY_LABELS,
  formatCurrencyAmount,
} from '../data/earningData';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import {
  CurrencyCode,
  EventMode,
  EventType,
  IndiaCity,
  InterestCategory,
  LanguageCode,
  Opportunity,
  OrganiserApplicant,
  OrganiserInvoice,
  OrganiserPlanTier,
  PaidCategory,
  RegistrationRecord,
} from '../types/launchpad';
import { IndiaLocationPicker } from './IndiaLocationPicker';
import { QrCodeSvg } from './QrCodeSvg';

interface OrganiserViewProps {
  opportunities: Opportunity[];
  registrations: RegistrationRecord[];
  language: LanguageCode;
  proUnlocked: boolean;
  organiserPlanTier?: OrganiserPlanTier;
  currency?: CurrencyCode;
  commissionPct?: number;
  organiserInvoices?: OrganiserInvoice[];
  applicants: OrganiserApplicant[];
  savedCount?: number;
  authUserUid?: string | null;
  customCities?: IndiaCity[];
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onRequestMissingCity?: (payload: { name: string; state: string; district: string }) => Promise<boolean> | boolean;
  onUnlockPro: () => void;
  onUpgradePlan?: (tier: OrganiserPlanTier) => void;
  onChangeCurrency?: (currency: CurrencyCode) => void;
  onUpdateApplicantStatus: (applicantId: string, status: 'accepted' | 'rejected') => void;
  onCheckInApplicant: (ticketCodeOrId: string, opportunityId: string) => boolean;
  onCreateOpportunity: (opp: Opportunity, invoice?: OrganiserInvoice) => void;
  onVerifyCustomOrganiser?: (oppId: string) => void;
  onSelectOpportunity: (id: string) => void;
  onToast?: (msg: string) => void;
  demoData?: boolean;
}

type OrganiserTab = 'analytics' | 'applicants' | 'checkin' | 'listings' | 'earnings' | 'pricing';
type ApplicantFilter = 'all' | 'pending' | 'accepted' | 'rejected' | 'checked-in';

export const OrganiserView: React.FC<OrganiserViewProps> = ({
  opportunities,
  registrations,
  language,
  proUnlocked,
  organiserPlanTier = proUnlocked ? 'pro' : 'free',
  currency = 'INR',
  commissionPct = 10,
  organiserInvoices = [],
  applicants,
  savedCount = 0,
  authUserUid,
  customCities = [],
  isAuthenticated = false,
  onRequireAuth,
  onRequestMissingCity,
  onUnlockPro,
  onUpgradePlan,
  onChangeCurrency,
  onUpdateApplicantStatus,
  onCheckInApplicant,
  onCreateOpportunity,
  onSelectOpportunity,
  onToast,
  demoData = false,
}) => {
  const { themeDef } = useSettings();
  const { play } = useSound();

  const [activeTab, setActiveTab] = useState<OrganiserTab>('analytics');
  const [showForm, setShowForm] = useState(false);
  const [localCurrency, setLocalCurrency] = useState<CurrencyCode>(currency);
  const effectiveCurrency = onChangeCurrency ? currency : localCurrency;
  const [checkoutPlan, setCheckoutPlan] = useState<OrganiserPricingPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'invoice'>('upi');
  const [paymentHandle, setPaymentHandle] = useState('collective@okaxis');

  // Applicant Manager filters
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<ApplicantFilter>('all');

  // QR Check-In state
  const [selectedCheckInOppId, setSelectedCheckInOppId] = useState<string>(
    () => opportunities[0]?.id || 'opp-blr-ai-hack'
  );
  const [scanInput, setScanInput] = useState('');
  const [lastScanned, setLastScanned] = useState<{
    name: string;
    ticketCode: string;
    success: boolean;
    message: string;
  } | null>(null);

  // Post Opportunity form state
  const [orgName, setOrgName] = useState('Aurora Makers Chapter');
  const [orgBio] = useState(
    'Community-run builder collective hosting weekend design & engineering workshops.'
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<InterestCategory>('Tech');
  const [eventType, setEventType] = useState<EventType>('workshop');
  const [mode, setMode] = useState<EventMode>('in-person');
  const [city, setCity] = useState('Bengaluru');
  const [venue, setVenue] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [priceLabel, setPriceLabel] = useState('Free');
  const [isPaidRewardListing, setIsPaidRewardListing] = useState(false);
  const [paidCategory, setPaidCategory] = useState<PaidCategory>('paid-gig');
  const [escrowBudgetInr, setEscrowBudgetInr] = useState<number>(2500);
  const [totalSpots, setTotalSpots] = useState(60);
  const [skillsInput, setSkillsInput] = useState('React, Figma');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [deadlineDate, setDeadlineDate] = useState(
    () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [applyLink, setApplyLink] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<OrganiserInvoice | null>(null);

  // Organiser's managed listings = strictly creator's real listings (unless demoData is ON)
  const managedListings = useMemo(() => {
    const owned = opportunities.filter(
      (o) =>
        (authUserUid && (o.createdBy === authUserUid || o.organiser.id === authUserUid)) ||
        Boolean(o.isUserCreated)
    );
    if (!demoData) return owned;
    const map = new Map<string, Opportunity>();
    [...owned, ...opportunities.slice(0, 4)].forEach((o) => map.set(o.id, o));
    return Array.from(map.values());
  }, [opportunities, authUserUid, demoData]);

  // Merge seeded applicants + live user registrations so RSVPs immediately show in Applicant Manager & Check-In
  const combinedApplicants = useMemo<OrganiserApplicant[]>(() => {
    const existingCodes = new Set(applicants.map((a) => a.ticketCode));
    const userApps: OrganiserApplicant[] = registrations
      .filter((r) => r.status !== 'cancelled')
      .map((r) => ({
        id: `reg-app-${r.id}`,
        opportunityId: r.opportunityId,
        opportunityTitle: r.opportunityTitle,
        name: r.sharedFields.name,
        email: r.sharedFields.email,
        phone: r.sharedFields.phone,
        city: r.sharedFields.city,
        skills: r.sharedFields.skills,
        status: 'accepted' as const,
        checkedIn: r.status === 'completed',
        ticketCode: r.ticketCode || `LP-${r.id.slice(-5).toUpperCase()}`,
        appliedAtISO: r.registeredAtISO,
        priorityBoosted: r.priorityBoosted,
      }))
      .filter((ua) => !existingCodes.has(ua.ticketCode));

    return [...userApps, ...applicants];
  }, [applicants, registrations]);

  // Live KPI metrics
  const totalViews = useMemo(
    () => managedListings.reduce((acc, o) => acc + o.viewsCount, 0),
    [managedListings]
  );
  const totalSaves = useMemo(() => {
    if (!demoData) return savedCount;
    return (
      managedListings.reduce((acc, o, idx) => acc + Math.round(o.viewsCount * (0.19 + idx * 0.02)), 0) +
      savedCount
    );
  }, [managedListings, savedCount, demoData]);
  const totalApplicants = useMemo(
    () =>
      managedListings.reduce((acc, o) => acc + o.registeredCount, 0) + combinedApplicants.length,
    [managedListings, combinedApplicants.length]
  );
  const attendanceRatePct = useMemo(() => {
    const activePool = combinedApplicants.filter((a) => a.status !== 'rejected');
    if (activePool.length === 0) return 0;
    const checkedInCount = activePool.filter((a) => a.checkedIn).length;
    return Math.round((checkedInCount / activePool.length) * 100);
  }, [combinedApplicants]);

  // 7-day line chart data (empty state unless Demo Data is enabled)
  const sevenDayTrendData = useMemo(() => {
    if (!demoData) return [];
    const baseViews = Math.max(240, Math.round(totalViews / 14));
    const baseSaves = Math.max(45, Math.round(totalSaves / 14));
    const baseApps = Math.max(18, Math.round(totalApplicants / 14));
    const factors = [0.72, 0.85, 0.91, 1.05, 1.18, 1.34, 1.28];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((day, idx) => ({
      day,
      Views: Math.round(baseViews * factors[idx]),
      Saves: Math.round(baseSaves * factors[idx]),
      Applicants: Math.round(baseApps * factors[idx]) + (idx === 6 ? combinedApplicants.length % 7 : 0),
    }));
  }, [demoData, totalViews, totalSaves, totalApplicants, combinedApplicants.length]);

  // Top-listing bar chart data
  const topListingBarData = useMemo(() => {
    return managedListings.slice(0, 5).map((opp, idx) => ({
      name: opp.title.length > 16 ? `${opp.title.slice(0, 15)}…` : opp.title,
      Views: opp.viewsCount,
      ...(demoData ? { Saves: Math.round(opp.viewsCount * (0.18 + idx * 0.02)) } : {}),
      Applicants: opp.registeredCount,
    }));
  }, [managedListings, demoData]);

  // Filtered Applicant Manager list
  const filteredApplicants = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return combinedApplicants.filter((app) => {
      if (appStatusFilter === 'checked-in' && !app.checkedIn) return false;
      if (
        appStatusFilter !== 'all' &&
        appStatusFilter !== 'checked-in' &&
        app.status !== appStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${app.name} ${app.opportunityTitle} ${app.city} ${app.ticketCode} ${app.skills.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [combinedApplicants, appSearch, appStatusFilter]);

  const checkInEvent = useMemo(
    () =>
      managedListings.find((o) => o.id === selectedCheckInOppId) ||
      opportunities.find((o) => o.id === selectedCheckInOppId) ||
      managedListings[0] ||
      opportunities[0],
    [managedListings, opportunities, selectedCheckInOppId]
  );

  const checkInRoster = useMemo(() => {
    if (!checkInEvent) return [];
    const matching = combinedApplicants.filter((a) => a.opportunityId === checkInEvent.id);
    return matching.length > 0 ? matching : combinedApplicants.slice(0, 4);
  }, [combinedApplicants, checkInEvent]);

  const handleScanCheckIn = (codeOrId: string, oppId: string, expectedName?: string) => {
    const trimmed = codeOrId.trim();
    if (!trimmed) return;
    const matched = combinedApplicants.find(
      (a) =>
        a.id === trimmed ||
        a.ticketCode.toLowerCase() === trimmed.toLowerCase()
    );
    const ok = onCheckInApplicant(trimmed, oppId);
    if (ok) {
      play('badge');
      setLastScanned({
        name: expectedName || matched?.name || 'Verified Attendee',
        ticketCode: matched?.ticketCode || trimmed.toUpperCase(),
        success: true,
        message: 'Checked in! Attendance updated & +35 Launch Points awarded.',
      });
      setScanInput('');
    } else {
      play('warning');
      setLastScanned({
        name: expectedName || 'Unknown Pass',
        ticketCode: trimmed.toUpperCase(),
        success: false,
        message: 'No matching ticket code found. Try LP-AIH-102 or click Quick Scan below.',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || (!summary.trim() && !description.trim())) {
      setFormError('Title and description/summary are required.');
      return;
    }
    const cleanApply = applyLink.trim();
    const cleanSource = sourceUrl.trim();
    if (!/^https?:\/\/.+/i.test(cleanApply) || !/^https?:\/\/.+/i.test(cleanSource)) {
      setFormError('Both Official Apply Link and Source URL must be valid http:// or https:// links.');
      return;
    }
    if (!deadlineDate) {
      setFormError('Please specify an application deadline date.');
      return;
    }

    const effectiveCity = mode === 'online' ? 'Online' : city || 'Bengaluru';
    const cityObj = effectiveCity !== 'Online' ? resolveIndiaCity(effectiveCity, customCities) : undefined;
    const now = Date.now();
    const cleanBudget = isPaidRewardListing ? Math.max(200, Math.round(escrowBudgetInr)) : 0;
    const commissionInr = Math.round((cleanBudget * commissionPct) / 100);
    const totalChargedInr = cleanBudget + commissionInr;
    const deadlineISO = new Date(`${deadlineDate}T23:59:00`).toISOString();

    const opp: Opportunity = {
      id: `opp-${now.toString(36)}`,
      title: title.trim(),
      summary: summary.trim() || description.trim().slice(0, 140),
      description: description.trim() || summary.trim(),
      category,
      eventType,
      mode,
      city: effectiveCity,
      state: cityObj?.state,
      district: cityObj?.district,
      venue: mode === 'online' ? 'Online Live Session' : venue.trim() || `${effectiveCity} Community Hub`,
      lat: cityObj?.lat ?? 20.5937,
      lng: cityObj?.lng ?? 78.9629,
      dateISO: deadlineISO,
      deadlineISO,
      postedAtISO: new Date(now).toISOString(),
      applyLink: cleanApply,
      sourceUrl: cleanSource,
      contactEmail: contactEmail.trim() || undefined,
      status: 'pending',
      verifiedSource: false,
      createdBy: authUserUid || undefined,
      isFree,
      priceLabel: isPaidRewardListing
        ? `Paid ${formatCurrencyAmount(cleanBudget, effectiveCurrency)}`
        : isFree
        ? 'Free'
        : priceLabel || '₹299',
      isPaidOpportunity: isPaidRewardListing,
      paidAmountInr: isPaidRewardListing ? cleanBudget : undefined,
      paidCategory: isPaidRewardListing ? paidCategory : undefined,
      paymentStatus: isPaidRewardListing ? 'Escrow Funded' : undefined,
      escrowBudgetInr: isPaidRewardListing ? cleanBudget : undefined,
      commissionPct: isPaidRewardListing ? commissionPct : undefined,
      requiredSkills: skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: ['Open to curious learners'],
      learningTips: {},
      totalSpots: Math.max(5, totalSpots),
      registeredCount: 0,
      viewsCount: 0,
      beginnerFriendly: true,
      organiser: {
        id: authUserUid || `org-${now.toString(36)}`,
        name: orgName.trim() || 'Community Organiser',
        verified: false,
        verificationStatus: 'pending',
        rating: 5.0,
        pastEventsCount: 1,
        bio: orgBio.trim(),
        city: effectiveCity,
        website: cleanSource,
      },
      isUserCreated: true,
    };

    const createdInvoice: OrganiserInvoice | undefined = isPaidRewardListing
      ? {
          id: `INV-LP-${now.toString().slice(-6)}`,
          opportunityId: opp.id,
          opportunityTitle: opp.title,
          budgetInr: cleanBudget,
          commissionPct,
          commissionInr,
          totalChargedInr,
          status: 'escrowed',
          createdAtISO: new Date(now).toISOString(),
        }
      : undefined;

    play('success');
    onCreateOpportunity(opp, createdInvoice);
    setTitle('');
    setSummary('');
    setDescription('');
    setVenue('');
    setApplyLink('');
    setSourceUrl('');
    setContactEmail('');
    setFormError(null);
    setShowForm(false);
    setActiveTab(createdInvoice ? 'earnings' : 'listings');
  };

  const escrowTotals = useMemo(() => {
    const spent = organiserInvoices.reduce((acc, inv) => acc + inv.totalChargedInr, 0);
    const escrowed = organiserInvoices
      .filter((inv) => inv.status === 'escrowed')
      .reduce((acc, inv) => acc + inv.budgetInr, 0);
    const commissionPaid = organiserInvoices.reduce((acc, inv) => acc + inv.commissionInr, 0);
    return { spent, escrowed, commissionPaid };
  }, [organiserInvoices]);

  return (
    <div className="space-y-7 pb-10">
      {demoData && (
        <div className="sticky top-0 z-50 bg-amber-500 text-slate-950 px-6 py-2.5 font-mono text-xs font-bold flex items-center justify-between shadow-lg rounded-2xl">
          <span>DEMO DATA ACTIVE — SIMULATED INVOICES & STATS</span>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t(language, 'organiserStudio')}
            </h1>
            {organiserPlanTier === 'institution' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#22D3EE]/25 to-[#7C3AED]/25 border border-[#22D3EE]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#0891B2] dark:text-[#22D3EE]">
                <Crown className="w-3 h-3" />
                <span>Institution Plan Active</span>
              </span>
            ) : proUnlocked || organiserPlanTier === 'pro' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FACC15]/25 to-[#F97316]/25 border border-[#FACC15]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] dark:text-[#FACC15]">
                <Crown className="w-3 h-3" />
                <span>Pro Analytics Active</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/5 border border-slate-900/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-900/70 dark:bg-white/10 dark:border-white/15 dark:text-[#94A3B8]">
                <Crown className="w-3 h-3 text-[#FACC15]" />
                <span>Starter Plan</span>
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-900/70 dark:text-[#94A3B8]">
            Manage listings, review privacy-consented applicants, run QR check-ins, and track event velocity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            play('tap');
            setShowForm((v) => !v);
          }}
          className="aurora-cta-bg min-h-[44px] inline-flex items-center gap-2 rounded-2xl px-5 text-xs font-semibold text-white shadow-md whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{showForm ? 'Close Form' : t(language, 'postOpportunity')}</span>
        </button>
      </div>

      {/* Post Opportunity Form with Verification-Pending Flow */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="glass-surface rounded-3xl border border-[#7C3AED]/30 bg-white/90 p-5 sm:p-7 backdrop-blur-xl dark:border-[#22D3EE]/30 dark:bg-slate-900/70 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Submit Opportunity for Verification
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CA8A04] dark:text-[#FACC15]">
              <Clock className="w-3.5 h-3.5" />
              New listings enter Verification Pending
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Organiser / Collective Name
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Opportunity Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Zero-to-Prototype Design Jam"
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InterestCategory)}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
              >
                {INTEREST_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Format
              </label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et.id} value={et.id}>
                    {et.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8] mb-1.5">
                Location (India City / Online) &amp; Format Mode
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-start">
                <div className="flex-1">
                  <IndiaLocationPicker
                    value={mode === 'online' ? 'Online' : city}
                    selectedMode={mode === 'online' ? 'online' : 'city'}
                    allowAnywhere={false}
                    allowOnline
                    compact
                    customCities={customCities}
                    isAuthenticated={isAuthenticated}
                    onRequireAuth={onRequireAuth}
                    onRequestMissingCity={onRequestMissingCity}
                    onSelect={(sel) => {
                      if (sel.mode === 'online') {
                        setMode('online');
                        setCity('Online');
                      } else {
                        setMode('in-person');
                        setCity(sel.city);
                      }
                    }}
                  />
                </div>
                <select
                  value={mode}
                  onChange={(e) => {
                    const nextMode = e.target.value as EventMode;
                    setMode(nextMode);
                    if (nextMode === 'online') {
                      setCity('Online');
                    } else if (city === 'Online') {
                      setCity('Bengaluru');
                    }
                  }}
                  className="min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="in-person">In-person</option>
                  <option value="online">Online</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Deadline Date *
              </label>
              <input
                type="date"
                required
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Contact Email (optional)
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="organiser@domain.in"
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Official Apply Link * (https://...)
              </label>
              <input
                type="url"
                required
                value={applyLink}
                onChange={(e) => setApplyLink(e.target.value)}
                placeholder="https://example.org/apply"
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Official Source / Verification URL * (https://...)
              </label>
              <input
                type="url"
                required
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://example.org/announcement"
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Venue / Link Label
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder={mode === 'online' ? 'Zoom / Live Stream' : 'Koramangala Makerspace'}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  Spots
                </label>
                <input
                  type="number"
                  min={5}
                  max={1000}
                  value={totalSpots}
                  onChange={(e) => setTotalSpots(Number(e.target.value))}
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                />
              </div>
              <label className="inline-flex min-h-[42px] items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFree}
                  onChange={(e) => {
                    setIsFree(e.target.checked);
                    if (e.target.checked) setPriceLabel('Free');
                  }}
                  className="h-4 w-4 accent-[#0EA5E9]"
                />
                <span>Free entry</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              One-line Summary
            </label>
            <input
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="A crisp pitch explaining who should join and what they will build."
              className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
              Full Details &amp; Organiser Bio
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Schedule, mentorship, and what participants walk away with..."
              className="mt-1.5 w-full rounded-xl border border-slate-900/15 bg-white p-3 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-500">
              {formError}
            </div>
          )}

          {/* Paid Bounty / Escrow Funding Toggle */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer text-[#0F172A] dark:text-[#F8FAFC]">
                <input
                  type="checkbox"
                  checked={isPaidRewardListing}
                  onChange={(e) => setIsPaidRewardListing(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span>Fund Paid Opportunity Escrow (Gigs, Internships, Bounties, UGC & Grants)</span>
              </label>
              <span className="text-[11px] font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300">
                Platform commission: {commissionPct}%
              </span>
            </div>

            {isPaidRewardListing && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                <div>
                  <label className="block font-semibold text-slate-900/75 dark:text-[#94A3B8] mb-1">
                    Paid Category
                  </label>
                  <select
                    value={paidCategory}
                    onChange={(e) => setPaidCategory(e.target.value as PaidCategory)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-2.5 dark:border-white/15 dark:bg-[#0F172A]"
                  >
                    {(Object.keys(PAID_CATEGORY_LABELS) as PaidCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {PAID_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-900/75 dark:text-[#94A3B8] mb-1">
                    Participant Budget (INR ₹)
                  </label>
                  <input
                    type="number"
                    min={200}
                    step={100}
                    value={escrowBudgetInr}
                    onChange={(e) => setEscrowBudgetInr(Math.max(200, Number(e.target.value)))}
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 font-mono-tabular dark:border-white/15 dark:bg-white/5"
                  />
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-white/80 p-2.5 dark:bg-white/[0.04]">
                  <div className="opacity-65">Total Mock Escrow Charge</div>
                  <div className="font-mono-tabular text-sm font-bold text-emerald-600 dark:text-emerald-300">
                    {formatCurrencyAmount(
                      escrowBudgetInr + Math.round((escrowBudgetInr * commissionPct) / 100),
                      effectiveCurrency
                    )}
                  </div>
                  <div className="text-[10px] opacity-65">
                    Includes {formatCurrencyAmount(Math.round((escrowBudgetInr * commissionPct) / 100), effectiveCurrency)} ({commissionPct}%) fee
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="aurora-cta-bg min-h-[46px] rounded-xl px-6 text-sm font-semibold text-white shadow-md"
          >
            {isPaidRewardListing
              ? `Mock Fund Escrow & Submit Listing`
              : 'Submit Listing (Verification Pending)'}
          </button>
        </form>
      )}

      {/* 4 KPI Summary Cards (Views, Saves, Applicants, Attendance Rate) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
            <Eye className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>Total Views</span>
          </div>
          <div className="mt-1 font-display font-mono-tabular text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {totalViews.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#2DD4BF]">
            {demoData ? '+18% vs last 7d (Demo)' : 'Tracked listing views'}
          </div>
        </div>

        <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
            <Bookmark className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>Saves</span>
          </div>
          <div className="mt-1 font-display font-mono-tabular text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {totalSaves.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#CA8A04] dark:text-[#FACC15]">
            {Math.round((totalSaves / Math.max(1, totalViews)) * 100)}% save-through
          </div>
        </div>

        <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
            <Users className="w-3.5 h-3.5 text-[#EC4899]" />
            <span>Applicants</span>
          </div>
          <div className="mt-1 font-display font-mono-tabular text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {totalApplicants.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] font-medium text-slate-900/60 dark:text-[#94A3B8]">
            {combinedApplicants.filter((a) => a.status === 'pending').length} pending review
          </div>
        </div>

        <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
            <UserCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Attendance Rate</span>
          </div>
          <div className="mt-1 font-display font-mono-tabular text-2xl sm:text-3xl font-bold text-[#0D9488] dark:text-[#2DD4BF]">
            {attendanceRatePct}%
          </div>
          <div className="mt-1 text-[11px] font-medium text-slate-900/60 dark:text-[#94A3B8]">
            {combinedApplicants.filter((a) => a.checkedIn).length} QR checked in
          </div>
        </div>
      </div>

      {/* Organiser Workspace Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800/80">
        {(
          [
            { id: 'analytics', label: 'Analytics Dashboard', icon: <Crown className="w-3.5 h-3.5 text-[#FACC15]" /> },
            {
              id: 'applicants',
              label: `Applicant Manager (${combinedApplicants.length})`,
              icon: <Users className="w-3.5 h-3.5" />,
            },
            { id: 'checkin', label: 'QR Check-In', icon: <ScanLine className="w-3.5 h-3.5 text-[#2DD4BF]" /> },
            {
              id: 'listings',
              label: `Listings (${managedListings.length})`,
              icon: <BadgeCheck className="w-3.5 h-3.5" />,
            },
            {
              id: 'earnings',
              label: `Earnings & Escrow (${organiserInvoices.length})`,
              icon: <Wallet className="w-3.5 h-3.5 text-emerald-400" />,
            },
            {
              id: 'pricing',
              label: 'Pricing & Plans',
              icon: <CreditCard className="w-3.5 h-3.5 text-[#22D3EE]" />,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              play('tabSwitch');
              setActiveTab(tab.id);
            }}
            className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-transparent aurora-cta-bg text-white shadow-sm'
                : 'border-slate-200/90 bg-white/80 text-[#0F172A] hover:border-[#22D3EE]/50 dark:border-slate-800/90 dark:bg-slate-900/60 dark:text-[#94A3B8]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: ANALYTICS DASHBOARD (With Premium Badge + Blurred Gate) */}
      {activeTab === 'analytics' && (
        <section className="glass-surface relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Advanced Organiser Analytics
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FACC15]/25 to-[#F97316]/25 border border-[#FACC15]/45 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] dark:text-[#FACC15]">
                  <Crown className="w-3 h-3" />
                  <span>Premium</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                7-day conversion funnel & top-performing listings benchmark.
              </p>
            </div>
            {proUnlocked && (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#2DD4BF]/12 px-3 py-1.5 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Organiser Pro Unlocked</span>
              </span>
            )}
          </div>

          <div className="relative">
            <div
              className={`grid grid-cols-1 lg:grid-cols-2 gap-6 transition-all duration-500 ${
                !proUnlocked ? 'blur-md pointer-events-none select-none opacity-60' : ''
              }`}
            >
              {/* 7-Day Line Chart */}
              <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  7-Day Funnel Velocity (Views · Saves · Applicants)
                </h3>
                {sevenDayTrendData.length === 0 ? (
                  <div className="mt-3 h-64 w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 text-xs text-slate-900/60 dark:border-white/15 dark:text-[#94A3B8]">
                    <span>No 7-day funnel history recorded yet</span>
                    <span className="mt-1 text-[11px] opacity-75">
                      Real view &amp; applicant totals update automatically from Firestore activity.
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={sevenDayTrendData} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#070B14',
                            borderColor: 'rgba(255,255,255,0.15)',
                            borderRadius: '12px',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Line
                          type="monotone"
                          dataKey="Views"
                          stroke={themeDef.defaultAccent}
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="Saves"
                          stroke="#FACC15"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="Applicants"
                          stroke="#2DD4BF"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Top-Listing Bar Chart */}
              <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Top Listings Performance
                </h3>
                {topListingBarData.length === 0 ? (
                  <div className="mt-3 h-64 w-full flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 text-xs text-slate-900/60 dark:border-white/15 dark:text-[#94A3B8]">
                    <span>No listings submitted yet</span>
                  </div>
                ) : (
                  <div className="mt-3 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topListingBarData} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#070B14',
                            borderColor: 'rgba(255,255,255,0.15)',
                            borderRadius: '12px',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Bar dataKey="Views" fill={themeDef.defaultAccent} radius={[5, 5, 0, 0]} />
                        {demoData && <Bar dataKey="Saves" fill="#EC4899" radius={[5, 5, 0, 0]} />}
                        <Bar dataKey="Applicants" fill="#2DD4BF" radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Blurred Upgrade Gate Overlay */}
            {!proUnlocked && (
              <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
                <div className="max-w-md w-full rounded-3xl border border-[#FACC15]/45 bg-[#070B14]/92 p-6 text-center text-white shadow-2xl backdrop-blur-xl space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FACC15] to-[#F97316] text-slate-950 shadow-lg">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#FACC15]/15 px-3 py-0.5 text-[11px] font-bold text-[#FACC15]">
                    <Sparkles className="w-3 h-3" />
                    <span>Premium Organiser Insights</span>
                  </div>
                  <h3 className="font-display text-lg font-bold">
                    Unlock 7-Day Trend & Top-Listing Analytics
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Inspect daily view-to-save funnels, compare listing conversion rates, and optimize event timing with Organiser Pro.
                  </p>
                  <button
                    type="button"
                    onClick={onUnlockPro}
                    className="aurora-cta-bg mt-2 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold text-white shadow-lg hover:brightness-110 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Upgrade to Organiser Pro (Free Instant Unlock)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: APPLICANT MANAGER */}
      {activeTab === 'applicants' && (
        <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#2DD4BF]" />
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Applicant Manager
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                Review applicants, filter by status, and accept or reject submissions. Withheld contact fields stay protected.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-900/45 dark:text-[#94A3B8]" />
              <input
                type="search"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Search name, skill, event, ticket..."
                className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white pl-9 pr-3 text-xs text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${combinedApplicants.length})` },
                { id: 'pending', label: 'Pending' },
                { id: 'accepted', label: 'Accepted' },
                { id: 'rejected', label: 'Rejected' },
                { id: 'checked-in', label: 'Checked In' },
              ] as { id: ApplicantFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  play('tap');
                  setAppStatusFilter(f.id);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  appStatusFilter === f.id
                    ? 'aurora-cta-bg text-white'
                    : 'border border-slate-200/80 bg-white/70 text-[#0F172A] dark:border-white/10 dark:bg-white/5 dark:text-[#94A3B8]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredApplicants.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300/80 p-8 text-center text-xs text-slate-900/60 dark:border-white/15 dark:text-[#94A3B8]">
              No applicants match the current search and status filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/90 text-slate-900/60 dark:border-slate-800/90 dark:text-[#94A3B8]">
                    <th className="py-2.5 pr-4">Applicant</th>
                    <th className="py-2.5 pr-4">Opportunity</th>
                    <th className="py-2.5 pr-4">Consented Contact</th>
                    <th className="py-2.5 pr-4">Skills</th>
                    <th className="py-2.5 pr-4">Ticket</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/10 dark:divide-white/10">
                  {filteredApplicants.map((app) => (
                    <tr key={app.id} className="text-[#0F172A] dark:text-slate-200">
                      <td className="py-3 pr-4">
                        <div className="font-semibold">
                          {app.name}
                          {app.priorityBoosted && (
                            <span className="ml-1.5 rounded bg-[#FACC15]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#FACC15]">
                              Priority
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] opacity-65">{app.city}</div>
                      </td>
                      <td className="py-3 pr-4 max-w-[200px]">
                        <div className="truncate font-medium">{app.opportunityTitle}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <div>{app.email || <span className="opacity-50">Email withheld</span>}</div>
                        <div className="text-[11px] opacity-70">
                          {app.phone || <span className="opacity-60">Phone withheld</span>}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {app.skills.slice(0, 3).map((sk) => (
                            <span
                              key={sk}
                              className="rounded-md bg-slate-900/5 px-1.5 py-0.5 text-[10px] font-medium dark:bg-white/10"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular font-semibold">
                        {app.ticketCode}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                              app.status === 'accepted'
                                ? 'bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                                : app.status === 'rejected'
                                ? 'bg-rose-500/15 text-rose-500'
                                : 'bg-[#FACC15]/20 text-[#B45309] dark:text-[#FACC15]'
                            }`}
                          >
                            {app.status}
                          </span>
                          {app.checkedIn && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#2DD4BF]">
                              <CheckCircle2 className="w-3 h-3" />
                              Checked in
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={app.status === 'accepted'}
                            onClick={() => {
                              play('success');
                              onUpdateApplicantStatus(app.id, 'accepted');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0D9488] px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-35 whitespace-nowrap"
                          >
                            <Check className="w-3 h-3" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            disabled={app.status === 'rejected'}
                            onClick={() => {
                              play('tap');
                              onUpdateApplicantStatus(app.id, 'rejected');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-500 disabled:opacity-35 whitespace-nowrap"
                          >
                            <X className="w-3 h-3" />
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
        </section>
      )}

      {/* TAB 3: QR CHECK-IN */}
      {activeTab === 'checkin' && checkInEvent && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Generated Event QR Code Pass */}
          <div className="lg:col-span-5 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#22D3EE]" />
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Event QR Check-In Pass
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
                Select Event
              </label>
              <select
                value={checkInEvent.id}
                onChange={(e) => {
                  play('tap');
                  setSelectedCheckInOppId(e.target.value);
                  setLastScanned(null);
                }}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs font-semibold text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
              >
                {managedListings.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {opp.title} ({opp.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-slate-200/90 bg-white p-5 dark:border-white/15">
              <QrCodeSvg
                value={`LAUNCHPAD-CHECKIN:${checkInEvent.id}:${checkInEvent.organiser.id}`}
                size={156}
              />
              <div className="mt-3 text-center">
                <div className="font-display text-sm font-bold text-[#0F172A]">
                  {checkInEvent.title}
                </div>
                <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-600">
                  CHECKIN-ID: {checkInEvent.id.toUpperCase()}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                play('tap');
                const payload = `LAUNCHPAD-CHECKIN:${checkInEvent.id}`;
                try {
                  await navigator.clipboard.writeText(payload);
                } catch {
                  // ignored
                }
                onToast?.('Copied event QR check-in payload');
              }}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-900/15 bg-white px-4 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Check-In QR Payload</span>
            </button>
          </div>

          {/* Right: Scan to Check In Terminal */}
          <div className="lg:col-span-7 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScanLine className="w-5 h-5 text-[#2DD4BF]" />
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Scan to Check In
                </h2>
              </div>
              <span className="rounded-full bg-[#2DD4BF]/15 px-3 py-0.5 font-mono-tabular text-[11px] font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                +35 Launch Points per check-in
              </span>
            </div>

            <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
              Scan a participant QR ticket or enter a ticket code below to mark attendance and award Launch Points immediately.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScanCheckIn(scanInput, checkInEvent.id);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <Ticket className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#22D3EE]" />
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Enter ticket code (e.g. LP-AIH-102)"
                  className="w-full min-h-[44px] rounded-xl border border-slate-900/15 bg-white pl-9 pr-3 font-mono-tabular text-xs text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
                />
              </div>
              <button
                type="submit"
                disabled={!scanInput.trim()}
                className="aurora-cta-bg min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-xs font-semibold text-white disabled:opacity-45 whitespace-nowrap"
              >
                <ScanLine className="w-4 h-4" />
                <span>Verify & Check In</span>
              </button>
            </form>

            {lastScanned && (
              <div
                className={`rounded-2xl border p-3.5 text-xs flex items-center justify-between gap-3 ${
                  lastScanned.success
                    ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#0D9488] dark:text-[#2DD4BF]'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                }`}
              >
                <div>
                  <div className="font-bold">
                    {lastScanned.name} · <span className="font-mono-tabular">{lastScanned.ticketCode}</span>
                  </div>
                  <div className="mt-0.5 opacity-90">{lastScanned.message}</div>
                </div>
                {lastScanned.success && <CheckCircle2 className="w-5 h-5 shrink-0" />}
              </div>
            )}

            {/* Quick-Scan Attendee Roster */}
            <div className="space-y-2.5 pt-2">
              <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Attendee Passes Ready to Scan
              </div>
              <div className="space-y-2">
                {checkInRoster.map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/75 p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div>
                      <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {att.name}
                      </div>
                      <div className="mt-0.5 font-mono-tabular text-[11px] opacity-70">
                        {att.ticketCode} · {att.city}
                      </div>
                    </div>

                    {att.checkedIn ? (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-[#2DD4BF]/15 px-3 py-1.5 font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Checked In</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleScanCheckIn(att.ticketCode, att.opportunityId, att.name)}
                        className="aurora-cta-bg inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold text-white hover:brightness-110 transition whitespace-nowrap"
                      >
                        <ScanLine className="w-3.5 h-3.5" />
                        <span>Scan to Check In (+35 pts)</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: MANAGED LISTINGS & MODERATION STATUS */}
      {activeTab === 'listings' && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Managed Opportunities
          </h2>
          {managedListings.length === 0 ? (
            <div className="glass-surface rounded-2xl border border-dashed border-slate-300/80 p-8 text-center text-xs text-slate-900/65 dark:border-white/15 dark:text-[#94A3B8]">
              You have not submitted any opportunities yet. Click &ldquo;{t(language, 'postOpportunity')}&rdquo; above to submit a listing for Admin approval.
            </div>
          ) : (
            <div className="space-y-3">
              {managedListings.map((opp) => {
                const modStatus = opp.status || 'pending';
                return (
                  <div
                    key={opp.id}
                    className="glass-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/70"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            play('cardOpen');
                            onSelectOpportunity(opp.id);
                          }}
                          className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:underline text-left"
                        >
                          {opp.title}
                        </button>
                        {modStatus === 'approved' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approved
                          </span>
                        ) : modStatus === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-500">
                            <X className="w-3.5 h-3.5" />
                            Rejected
                          </span>
                        ) : modStatus === 'expired' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2.5 py-0.5 text-xs font-semibold text-slate-500 dark:text-slate-300">
                            <Clock className="w-3.5 h-3.5" />
                            Expired
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FACC15]/20 px-2.5 py-0.5 text-xs font-semibold text-[#CA8A04] dark:text-[#FACC15]">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Pending approval
                          </span>
                        )}
                        {opp.verifiedSource && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                            <BadgeCheck className="w-4 h-4" />
                            Verified source
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                        {opp.city} · {opp.category} ·{' '}
                        <span className="font-mono-tabular">
                          {opp.registeredCount}/{opp.totalSpots} registered
                        </span>{' '}
                        · <span className="font-mono-tabular">{opp.viewsCount} views</span>
                      </div>
                      {modStatus === 'rejected' && opp.rejectionReason && (
                        <div className="mt-1.5 rounded-xl bg-rose-500/10 px-3 py-1.5 text-xs text-rose-500">
                          <strong>Rejection reason:</strong> {opp.rejectionReason}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4.5: ORGANISER EARNINGS, ESCROW & INVOICES */}
      {activeTab === 'earnings' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
              <div className="text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
                Total Budget & Escrow Spent
              </div>
              <div className="mt-1 font-display font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {formatCurrencyAmount(escrowTotals.spent, effectiveCurrency)}
              </div>
              <div className="mt-1 text-[11px] opacity-65">Includes {commissionPct}% platform commission</div>
            </div>

            <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
              <div className="text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
                Active Escrow Held
              </div>
              <div className="mt-1 font-display font-mono-tabular text-2xl font-bold text-[#0891B2] dark:text-[#22D3EE]">
                {formatCurrencyAmount(escrowTotals.escrowed, effectiveCurrency)}
              </div>
              <div className="mt-1 text-[11px] opacity-65">Released upon deliverable approval</div>
            </div>

            <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
              <div className="text-xs font-semibold text-slate-900/65 dark:text-[#94A3B8]">
                Platform Commission ({commissionPct}%)
              </div>
              <div className="mt-1 font-display font-mono-tabular text-2xl font-bold text-emerald-600 dark:text-emerald-300">
                {formatCurrencyAmount(escrowTotals.commissionPaid, effectiveCurrency)}
              </div>
              <div className="mt-1 text-[11px] opacity-65">Covers escrow protection & verification</div>
            </div>
          </div>

          <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Escrow & Commission Invoices
                </h2>
                <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                  Itemized tax & commission records for every funded paid opportunity.
                </p>
              </div>
            </div>

            {organiserInvoices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300/80 p-8 text-center text-xs text-slate-900/60 dark:border-white/15 dark:text-[#94A3B8]">
                No paid escrow invoices yet. Enable Escrow Funding when posting a paid opportunity.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/90 text-slate-900/60 dark:border-slate-800/90 dark:text-[#94A3B8]">
                      <th className="py-2.5 pr-4">Invoice ID</th>
                      <th className="py-2.5 pr-4">Opportunity</th>
                      <th className="py-2.5 pr-4">Budget</th>
                      <th className="py-2.5 pr-4">Commission</th>
                      <th className="py-2.5 pr-4">Total Charged</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/10 dark:divide-white/10">
                    {organiserInvoices.map((inv) => (
                      <tr key={inv.id} className="text-[#0F172A] dark:text-slate-200">
                        <td className="py-3 pr-4 font-mono-tabular font-bold">{inv.id}</td>
                        <td className="py-3 pr-4 font-medium max-w-[220px] truncate">{inv.opportunityTitle}</td>
                        <td className="py-3 pr-4 font-mono-tabular">
                          {formatCurrencyAmount(inv.budgetInr, effectiveCurrency)}
                        </td>
                        <td className="py-3 pr-4 font-mono-tabular">
                          {formatCurrencyAmount(inv.commissionInr, effectiveCurrency)} ({inv.commissionPct}%)
                        </td>
                        <td className="py-3 pr-4 font-mono-tabular font-bold">
                          {formatCurrencyAmount(inv.totalChargedInr, effectiveCurrency)}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                              inv.status === 'released'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : inv.status === 'refunded'
                                ? 'bg-rose-500/15 text-rose-500'
                                : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              play('tap');
                              setSelectedInvoice(inv);
                            }}
                            className="rounded-lg border border-slate-900/15 px-3 py-1.5 text-[11px] font-semibold hover:border-[#22D3EE] dark:border-white/15"
                          >
                            View Invoice
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {selectedInvoice && (
            <div className="rounded-2xl border border-[#22D3EE]/35 bg-white/95 p-5 dark:bg-slate-900/90 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div className="font-display text-sm font-bold">
                  Tax & Escrow Invoice · {selectedInvoice.id}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      window.print();
                    }}
                    className="rounded-lg bg-[#0D9488] px-3 py-1 font-semibold text-white"
                  >
                    Print / Save PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedInvoice(null)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 dark:border-white/15"
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <div>
                  <span className="opacity-65">Listing:</span>{' '}
                  <strong>{selectedInvoice.opportunityTitle}</strong>
                </div>
                <div>
                  <span className="opacity-65">Escrow Budget:</span>{' '}
                  <strong className="font-mono-tabular">
                    {formatCurrencyAmount(selectedInvoice.budgetInr, effectiveCurrency)}
                  </strong>
                </div>
                <div>
                  <span className="opacity-65">Platform Fee ({selectedInvoice.commissionPct}%):</span>{' '}
                  <strong className="font-mono-tabular">
                    {formatCurrencyAmount(selectedInvoice.commissionInr, effectiveCurrency)}
                  </strong>
                </div>
                <div>
                  <span className="opacity-65">Total Paid:</span>{' '}
                  <strong className="font-mono-tabular text-emerald-500">
                    {formatCurrencyAmount(selectedInvoice.totalChargedInr, effectiveCurrency)}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 5: INDEPENDENT ORGANISER PRICING & MOCK CHECKOUT */}
      {activeTab === 'pricing' && (
        <section className="space-y-6">
          <div className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/70">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Organiser Studio Plans
              </h2>
              <p className="mt-0.5 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                Self-serve plans for collectives, hackathons, and university chapters. Upgrade anytime with instant activation.
              </p>
            </div>

            <div
              role="group"
              aria-label="Organiser pricing currency"
              className="inline-flex rounded-xl border border-slate-200/90 bg-white p-1 dark:border-white/15 dark:bg-slate-950"
            >
              {(['INR', 'USD'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    play('tabSwitch');
                    if (onChangeCurrency) onChangeCurrency(code);
                    else setLocalCurrency(code);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    effectiveCurrency === code
                      ? 'aurora-cta-bg text-white shadow-sm'
                      : 'text-slate-900/65 dark:text-[#94A3B8]'
                  }`}
                >
                  {code === 'INR' ? 'INR ₹' : 'USD $'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ORGANISER_PRICING_PLANS.map((plan) => {
              const isCurrent =
                organiserPlanTier === plan.id ||
                (organiserPlanTier === 'free' && proUnlocked && plan.id === 'pro');
              const isFreePlan = plan.monthlyPriceInr === 0;

              return (
                <div
                  key={plan.id}
                  className={`glass-surface flex flex-col justify-between rounded-3xl border p-6 transition ${
                    plan.highlight
                      ? 'border-[#22D3EE] bg-white/95 shadow-lg dark:border-[#22D3EE]/60 dark:bg-slate-900/85'
                      : 'border-slate-200/90 bg-white/85 dark:border-slate-800/90 dark:bg-slate-900/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {plan.name}
                      </h3>
                      {plan.highlight && (
                        <span className="rounded-full bg-[#22D3EE]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#0891B2] dark:text-[#22D3EE]">
                          Popular
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                      {plan.audience}
                    </p>

                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="font-display font-mono-tabular text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {isFreePlan
                          ? 'Free'
                          : formatCurrencyAmount(plan.monthlyPriceInr, effectiveCurrency)}
                      </span>
                      {!isFreePlan && (
                        <span className="text-xs text-slate-900/60 dark:text-[#94A3B8]">
                          / month
                        </span>
                      )}
                    </div>

                    <ul className="mt-5 space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-white/10">
                      {plan.limits.map((lim) => (
                        <li
                          key={lim}
                          className="flex items-start gap-2 text-xs text-slate-900/80 dark:text-slate-300"
                        >
                          <Check className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                          <span>{lim}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6">
                    {isCurrent ? (
                      <div className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#2DD4BF]/15 text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Active Plan</span>
                      </div>
                    ) : isFreePlan ? (
                      <button
                        type="button"
                        onClick={() => {
                          play('tap');
                          onUpgradePlan?.('free');
                        }}
                        className="min-h-[42px] w-full rounded-xl border border-slate-900/15 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:text-[#F8FAFC]"
                      >
                        Switch to Starter
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          play('modalOpen');
                          setCheckoutPlan(plan);
                        }}
                        className="aurora-cta-bg min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-md hover:brightness-110 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{plan.ctaLabel}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Mock Payment Upgrade Checkout Modal */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="org-checkout-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-[#F8FAFC] p-6 shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#22D3EE]">
                  <CreditCard className="w-3.5 h-3.5" />
                  Mock Checkout
                </span>
                <h2
                  id="org-checkout-title"
                  className="mt-1 font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Upgrade to {checkoutPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="rounded-full p-1.5 text-slate-900/60 hover:bg-slate-900/5 dark:text-[#94A3B8]"
                aria-label="Close checkout"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 text-xs dark:border-white/10 dark:bg-white/[0.04] flex items-center justify-between">
              <div>
                <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {checkoutPlan.name} (Monthly)
                </div>
                <div className="opacity-65">Instant Pro analytics & unlimited listings</div>
              </div>
              <div className="font-display font-mono-tabular text-lg font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                {formatCurrencyAmount(checkoutPlan.monthlyPriceInr, effectiveCurrency)}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Select Payment Method
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'upi', label: 'UPI', icon: <Wallet className="w-3.5 h-3.5" /> },
                    { id: 'card', label: 'Card', icon: <CreditCard className="w-3.5 h-3.5" /> },
                    { id: 'invoice', label: 'Invoice', icon: <BadgeCheck className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      play('tap');
                      setPaymentMethod(m.id);
                      setPaymentHandle(
                        m.id === 'upi'
                          ? 'collective@okaxis'
                          : m.id === 'card'
                          ? '•••• •••• •••• 4242'
                          : 'PO-2026-CAMPUS'
                      );
                    }}
                    className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition ${
                      paymentMethod === m.id
                        ? 'border-[#22D3EE] bg-[#22D3EE]/12 text-[#0891B2] dark:text-[#22D3EE]'
                        : 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-white/5'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                {paymentMethod === 'upi'
                  ? 'Mock UPI ID'
                  : paymentMethod === 'card'
                  ? 'Mock Card Reference'
                  : 'Institution PO Number'}
              </label>
              <input
                type="text"
                value={paymentHandle}
                onChange={(e) => setPaymentHandle(e.target.value)}
                className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 font-mono-tabular text-xs text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="min-h-[42px] flex-1 rounded-xl border border-slate-900/15 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:text-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = checkoutPlan;
                  setCheckoutPlan(null);
                  if (onUpgradePlan) {
                    onUpgradePlan(chosen.id);
                  } else {
                    onUnlockPro();
                  }
                  onToast?.(
                    `Mock payment approved! ${chosen.name} is now active.`
                  );
                }}
                className="aurora-cta-bg min-h-[42px] flex-1 rounded-xl px-4 text-xs font-bold text-white shadow-md hover:brightness-110"
              >
                Pay {formatCurrencyAmount(checkoutPlan.monthlyPriceInr, effectiveCurrency)} & Upgrade
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
