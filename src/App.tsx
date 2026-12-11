import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  Award,
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck,
  Coins,
  Command,
  Compass,
  FileText,
  Flame,
  FolderKanban,
  Gift,
  GitCompare,
  Globe,
  HelpCircle,
  Home,
  Inbox,
  LogIn,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageSquareHeart,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { AnimatedSplash } from './components/AnimatedSplash';
import { AuroraBackdrop } from './components/AuroraBackdrop';
import { AuthGateScreen } from './components/AuthGateScreen';
import { BrandMark } from './components/BrandMark';
import { ComboAndSparkleOverlay } from './components/ComboAndSparkleOverlay';
import { CommandPalette } from './components/CommandPalette';
import { CopilotDrawer } from './components/CopilotDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreView } from './components/ExploreView';
import { FeedView } from './components/FeedView';
import { LandingWelcome } from './components/LandingWelcome';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OpportunityDetailsModal } from './components/OpportunityDetailsModal';
import { OrganiserView } from './components/OrganiserView';
import { PerksModal } from './components/PerksModal';
import { ProfileView } from './components/ProfileView';
import {
  CookieConsentBanner,
  FloatingFeedbackAndPWABar,
} from './components/PWAAndTrustBar';
import { RocketCursorTrail } from './components/RocketCursorTrail';
import { SavedView } from './components/SavedView';
import { ShortcutsModal } from './components/ShortcutsModal';
import {
  CompareModal,
  InfoModal,
  NotificationsModal,
  OfflineBanner,
} from './components/UtilityModals';
import { WhatsNewModal } from './components/WhatsNewModal';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { BADGE_DEFINITIONS, LAUNCH_PERKS } from './data/categories';
import {
  DEFAULT_ECONOMY_CONFIG,
  DEMO_ADMIN_REVENUE,
  DEMO_FLAGGED_ACTIVITY,
  DEMO_ORGANISER_INVOICES,
  DEMO_WITHDRAWAL_REQUESTS,
  EMPTY_ADMIN_REVENUE,
  INITIAL_AMBASSADOR_APPLICATION,
  pointsToCurrencyInr,
} from './data/earningData';
import { DEMO_ORGANISER_APPLICANTS } from './data/socialData';
import { auth, testFirestoreConnection } from './firebase';
import { useSound } from './hooks/useSound';
import { t } from './i18n/translations';
import {
  awardPointsToUserWallet,
  createOpportunityInFirestore,
  createUserNotificationInFirestore,
  deleteOpportunityInFirestore,
  fetchAllOpportunitiesForAdmin,
  fetchApprovedOpportunities,
  fetchCitiesFromFirestore,
  fetchCityRequestsFromFirestore,
  fetchEconomyConfigFromFirestore,
  fetchFlaggedActivityForAdmin,
  fetchInvoicesFromFirestore,
  fetchOrganiserOpportunities,
  fetchRealAdminRevenueData,
  fetchRealAdminStats,
  fetchReportsForAdmin,
  fetchUserCityAlerts,
  fetchUserNotificationsFromFirestore,
  fetchWithdrawalsForAdmin,
  isOpportunityExpired,
  markAllUserNotificationsReadInFirestore,
  moderateAdminPromotionInFirestore,
  moderateCityRequestInFirestore,
  moderateOpportunityInFirestore,
  OpportunityWritePayload,
  saveAdminPlanConfigToFirestore,
  saveEconomyConfigToFirestore,
  saveMentorBookingToFirestore,
  saveOrganiserInvoiceToFirestore,
  saveWalletTransactionToFirestore,
  submitAbuseReportToFirestore,
  submitCityRequestToFirestore,
  submitFeedbackToFirestore,
  syncUserProfileToFirestore,
  toggleCityAlertInFirestore,
  updateFlagStatusInFirestore,
  updateReportStatusInFirestore,
  updateWithdrawalStatusInFirestore,
} from './services/firebaseSync';
import {
  AbuseReport,
  ActivePage,
  AdminPromotionItem,
  AdminRealStats,
  AllSettings,
  AmbassadorApplication,
  AppState,
  CityAlert,
  CityRequest,
  CurrencyCode,
  DailyChallengeItem,
  DeadlineReminderLead,
  EconomyConfig,
  FeedbackSubmission,
  IndiaCity,
  LegalSectionId,
  MentorBooking,
  Opportunity,
  OrganiserInfo,
  OrganiserInvoice,
  OrganiserPlanTier,
  PerkId,
  RedeemedCoupon,
  RegistrationRecord,
  RewardStoreItem,
  SavedCollectionId,
  SavedFilterPreset,
  UserProfile,
  UserRole,
  WalletTransaction,
} from './types/launchpad';
import { CertificateModal } from './components/CertificateModal';
import { trackEvent } from './utils/analytics';
import { scoreOpportunity, getUserRank } from './utils/matching';
import { getOrCreateDeviceId } from './utils/security';
import { DEFAULT_APP_STATE, storageRepository } from './utils/storage';

// Lazy-load secondary Launchpad 2.0 pages
const CalendarPage = lazy(() =>
  import('./components/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const MyEventsPage = lazy(() =>
  import('./components/MyEventsPage').then((m) => ({ default: m.MyEventsPage }))
);
const CollectionsPage = lazy(() =>
  import('./components/CollectionsPage').then((m) => ({ default: m.CollectionsPage }))
);
const CommunitiesPage = lazy(() =>
  import('./components/CommunitiesPage').then((m) => ({ default: m.CommunitiesPage }))
);
const OrganisersDirectoryPage = lazy(() =>
  import('./components/OrganisersDirectoryPage').then((m) => ({
    default: m.OrganisersDirectoryPage,
  }))
);
const LeaderboardPage = lazy(() =>
  import('./components/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage }))
);
const InboxPage = lazy(() =>
  import('./components/InboxPage').then((m) => ({ default: m.InboxPage }))
);
const ComparePage = lazy(() =>
  import('./components/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const ResourcesPage = lazy(() =>
  import('./components/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const HelpCenterPage = lazy(() =>
  import('./components/HelpAndFeedbackPages').then((m) => ({ default: m.HelpCenterPage }))
);
const FeedbackPage = lazy(() =>
  import('./components/HelpAndFeedbackPages').then((m) => ({ default: m.FeedbackPage }))
);
const LegalPage = lazy(() =>
  import('./components/HelpAndFeedbackPages').then((m) => ({ default: m.LegalPage }))
);
const NotFoundPage = lazy(() =>
  import('./components/HelpAndFeedbackPages').then((m) => ({ default: m.NotFoundPage }))
);
const AdminPortalPage = lazy(() =>
  import('./components/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage }))
);
const PortfolioPage = lazy(() =>
  import('./components/PortfolioPage').then((m) => ({ default: m.PortfolioPage }))
);
const WalletPage = lazy(() =>
  import('./components/WalletPage').then((m) => ({ default: m.WalletPage }))
);
const RewardsStorePage = lazy(() =>
  import('./components/RewardsStorePage').then((m) => ({ default: m.RewardsStorePage }))
);
const AmbassadorPage = lazy(() =>
  import('./components/AmbassadorPage').then((m) => ({ default: m.AmbassadorPage }))
);
const CityPage = lazy(() =>
  import('./components/CityPage').then((m) => ({ default: m.CityPage }))
);

function AppShell({
  state,
  setState,
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}) {
  const { settings, resolvedTheme, toggleDaybreakWithReveal, setThemeWithReveal } = useSettings();
  const { play, toggleMute } = useSound();

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [enteredSession, setEnteredSession] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalSectionId>('privacy');

  const [splashActive, setSplashActive] = useState(() => !sessionStorage.getItem('lp3_splash_seen'));
  const [onboardingScreen, setOnboardingScreen] = useState<'welcome' | 'wizard' | 'app'>(() =>
    state.profile.onboardingComplete ? 'app' : 'welcome'
  );
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string | null>(null);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [perksOpen, setPerksOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'how' | 'safety' | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    undoId?: string;
    retryLabel?: string;
    onRetry?: () => void;
  } | null>(null);
  const [sharedOppIds, setSharedOppIds] = useState<string[]>([]);
  const [referralAwarded, setReferralAwarded] = useState(false);
  const [selectedCertificateReg, setSelectedCertificateReg] = useState<RegistrationRecord | null>(null);
  const [sharedPortfolioUser, setSharedPortfolioUser] = useState<string | null>(null);
  const [streakPopoverOpen, setStreakPopoverOpen] = useState(false);
  const [adminDemoData, setAdminDemoData] = useState(false);
  const [customCities, setCustomCities] = useState<IndiaCity[]>([]);
  const [organiserOpportunities, setOrganiserOpportunities] = useState<Opportunity[]>([]);
  const [adminOpportunities, setAdminOpportunities] = useState<Opportunity[]>([]);
  const [realAdminStats, setRealAdminStats] = useState<AdminRealStats | undefined>(undefined);
  const [cityRequests, setCityRequests] = useState<CityRequest[]>([]);
  const [cityAlerts, setCityAlerts] = useState<CityAlert[]>([]);
  const [selectedCityHub, setSelectedCityHub] = useState<{ cityName: string; stateName?: string } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const gChordTimerRef = useRef<number | null>(null);
  const gChordActiveRef = useRef(false);
  const prevLevelRef = useRef(Math.floor(state.profile.points / 100) + 1);
  const lastWalletAwardAtRef = useRef<number>(0);
  const pendingRefCodeRef = useRef<string | null>(null);

  const showToast = useCallback(
    (
      message: string,
      undoIdOrOptions?: string | { undoId?: string; retryLabel?: string; onRetry?: () => void }
    ) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      const opts =
        typeof undoIdOrOptions === 'string'
          ? { undoId: undoIdOrOptions }
          : undoIdOrOptions || {};
      setToast({ message, ...opts });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, opts.onRetry ? 8000 : 3600);
    },
    []
  );

  const loadEconomyConfig = useCallback(() => {
    if (!firebaseUser) return;
    void fetchEconomyConfigFromFirestore()
      .then((cfg) => {
        setState((prev) => ({ ...prev, economyConfig: cfg }));
      })
      .catch(() => {
        showToast('Could not load economy settings from Firestore.', {
          retryLabel: 'Retry',
          onRetry: loadEconomyConfig,
        });
      });
  }, [firebaseUser, setState, showToast]);

  const loadAdminWorkspaceData = useCallback(() => {
    if (!firebaseUser || state.profile.role !== 'admin') return;
    void Promise.all([
      fetchRealAdminRevenueData(),
      fetchAllOpportunitiesForAdmin(),
      fetchRealAdminStats(),
      fetchReportsForAdmin(),
      fetchWithdrawalsForAdmin(),
      fetchFlaggedActivityForAdmin(),
      fetchInvoicesFromFirestore(true),
      fetchCityRequestsFromFirestore(true),
    ])
      .then(([rev, allOpps, stats, reports, withdrawals, flags, invoices, cReqs]) => {
        setAdminOpportunities(allOpps);
        setRealAdminStats(stats);
        setCityRequests(cReqs);
        setState((prev) => ({
          ...prev,
          adminRevenue: rev,
          abuseReports: reports,
          withdrawalRequests: withdrawals,
          flaggedActivities: flags,
          organiserInvoices: invoices,
        }));
      })
      .catch(() => {
        showToast('Could not load admin workspace data from Firestore.', {
          retryLabel: 'Retry',
          onRetry: loadAdminWorkspaceData,
        });
      });
  }, [firebaseUser, state.profile.role, setState, showToast]);

  useEffect(() => {
    void fetchCitiesFromFirestore()
      .then((cities) => setCustomCities(cities))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      loadEconomyConfig();
      void Promise.all([
        fetchUserNotificationsFromFirestore(firebaseUser.uid),
        fetchUserCityAlerts(firebaseUser.uid),
        fetchOrganiserOpportunities(firebaseUser.uid),
        fetchCityRequestsFromFirestore(false, firebaseUser.uid),
        fetchInvoicesFromFirestore(false, firebaseUser.uid),
      ])
        .then(([notifs, alerts, orgOpps, myCityReqs, myInvoices]) => {
          setCityAlerts(alerts);
          setOrganiserOpportunities(orgOpps);
          setCityRequests((prev) => (state.profile.role === 'admin' ? prev : myCityReqs));
          setState((prev) => {
            const seenNotifs = new Set(notifs.map((n) => n.id));
            const mergedNotifs = [
              ...notifs,
              ...prev.notifications.filter((n) => !seenNotifs.has(n.id)),
            ];
            return {
              ...prev,
              notifications: mergedNotifs,
              organiserInvoices:
                state.profile.role === 'admin' ? prev.organiserInvoices : myInvoices,
            };
          });
        })
        .catch(() => undefined);
    } else {
      setCityAlerts([]);
      setOrganiserOpportunities([]);
      setAdminOpportunities([]);
      setRealAdminStats(undefined);
    }
  }, [firebaseUser, loadEconomyConfig, setState, state.profile.role]);

  useEffect(() => {
    if (firebaseUser && state.profile.role === 'admin') {
      loadAdminWorkspaceData();
    }
  }, [firebaseUser, state.profile.role, loadAdminWorkspaceData]);

  const reducedMotion =
    settings.animations.motionLevel !== 'full' || settings.accessibility.reducedMotion;
  const confettiEnabled = settings.animations.confetti && !reducedMotion;

  // Firebase Auth listener & automatic Firestore sync
  useEffect(() => {
    const syncWithRetry = (user: FirebaseUser, profileSnapshot: UserProfile) => {
      void syncUserProfileToFirestore(user, profileSnapshot)
        .then((synced) => {
          setState((p) => ({
            ...p,
            profile: {
              ...p.profile,
              role: synced.role,
              points: synced.points,
              rank: synced.rank || getUserRank(synced.points),
              dailyEarnedPts: synced.dailyPoints,
              lastAccrualDate: synced.dailyDate,
            },
          }));
        })
        .catch(() => {
          showToast('Could not sync your profile with Firestore.', {
            retryLabel: 'Retry',
            onRetry: () => syncWithRetry(user, profileSnapshot),
          });
        });
    };

    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setEnteredSession(true);
        void testFirestoreConnection();
        setState((prev) => {
          const safeRole: UserRole =
            prev.profile.role === 'organiser' ? 'organiser' : 'user';
          const nextProfile: UserProfile = {
            ...prev.profile,
            name: user.displayName || prev.profile.name,
            email: user.email || prev.profile.email,
            role: safeRole,
            deviceId: prev.profile.deviceId || getOrCreateDeviceId(),
          };
          syncWithRetry(user, nextProfile);
          return {
            ...prev,
            demoMode: false,
            profile: nextProfile,
          };
        });
      } else {
        setState((prev) =>
          prev.profile.role === 'admin'
            ? { ...prev, profile: { ...prev.profile, role: 'user' } }
            : prev
        );
      }
    });
    return () => unsub();
  }, [setState, showToast]);

  // Dynamic page titles & meta descriptions for SEO
  useEffect(() => {
    const titles: Record<ActivePage, string> = {
      home: 'Launchpad — Opportunity Discovery & Rewards',
      explore: 'Discover Paid Gigs, Bounties & Events | Launchpad',
      calendar: 'Opportunity Calendar | Launchpad',
      teams: 'Teams | Launchpad',
      'my-events': 'My Events & QR Passes | Launchpad',
      collections: 'Collection Boards | Launchpad',
      saved: 'Saved Opportunities | Launchpad',
      communities: 'Builder Communities | Launchpad',
      organisers: 'Verified Organisers | Launchpad',
      leaderboard: 'Leaderboards & Daily Challenges | Launchpad',
      inbox: 'Organiser Inbox | Launchpad',
      compare: 'Compare Opportunities | Launchpad',
      resources: 'Skill Resources | Launchpad',
      wallet: 'Wallet, Earnings & Withdrawals | Launchpad',
      rewards: 'Rewards Store | Launchpad',
      ambassador: 'Campus & City Ambassador Program | Launchpad',
      admin: 'Admin Command Center | Launchpad',
      help: 'Help Center | Launchpad',
      feedback: 'Product Feedback | Launchpad',
      legal: 'Legal, Privacy, Refunds & Trust | Launchpad',
      profile: 'Builder Profile & Privacy Vault | Launchpad',
      portfolio: 'Public Portfolio | Launchpad',
      organiser: 'Organiser Studio, Escrow & Analytics | Launchpad',
      settings: 'Settings & Sound Lab | Launchpad',
      city: 'City Local Hub & Opportunities | Launchpad',
      'not-found': 'Page Not Found | Launchpad',
    };
    document.title = titles[activePage] || 'Launchpad — Opportunity Discovery';
  }, [activePage]);

  // Support URL deep-links: ?opportunity=, ?portfolio=, ?cert=, ?ref=, ?page=
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oppId = params.get('opportunity');
    const portfolioUser = params.get('portfolio');
    const certParam = params.get('cert');
    const refParam = params.get('ref');
    const pageParam = params.get('page') as ActivePage | null;

    if (pageParam && ['explore', 'wallet', 'organiser', 'legal', 'help', 'leaderboard'].includes(pageParam)) {
      setEnteredSession(true);
      setOnboardingScreen('app');
      setActivePage(pageParam);
    }

    if (oppId) {
      setEnteredSession(true);
      setOnboardingScreen('app');
      setSelectedOpportunityId(oppId);
    }

    if (portfolioUser) {
      setEnteredSession(true);
      setOnboardingScreen('app');
      setActivePage('portfolio');
      setSharedPortfolioUser(portfolioUser);
    }

    if (certParam) {
      const matchedReg = state.registrations.find(
        (r) =>
          (r.certificateId && r.certificateId.toLowerCase() === certParam.toLowerCase()) ||
          (r.ticketCode && r.ticketCode.toLowerCase() === certParam.toLowerCase())
      );
      if (matchedReg) {
        setEnteredSession(true);
        setOnboardingScreen('app');
        setActivePage('portfolio');
        setSelectedCertificateReg(matchedReg);
      }
    }

    if (refParam) {
      pendingRefCodeRef.current = refParam;
    }
    // Run once on mount for URL deep-links
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Celebrate every level-up automatically with confetti + levelUp sound (respecting Settings)
  useEffect(() => {
    const nextLevel = Math.floor(state.profile.points / 100) + 1;
    if (nextLevel > prevLevelRef.current) {
      play('levelUp');
      if (confettiEnabled) {
        confetti({
          particleCount: 95,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#7C3AED', '#22D3EE', '#2DD4BF', '#FACC15', '#EC4899'],
        });
      }
      showToast(`Level Up! Welcome to Level ${nextLevel} Explorer`);
    }
    prevLevelRef.current = nextLevel;
  }, [state.profile.points, confettiEnabled, play, showToast]);

  const navigateTo = useCallback(
    (page: ActivePage) => {
      setActivePage(page);
      setMobileMoreOpen(false);
      setStreakPopoverOpen(false);
      trackEvent(`navigate_${page}`, 'discovery');
      play('warp');
    },
    [play]
  );

  const openLegalSection = useCallback(
    (section: LegalSectionId) => {
      setLegalTab(section);
      setEnteredSession(true);
      setOnboardingScreen('app');
      navigateTo('legal');
    },
    [navigateTo]
  );

  // Global keyboard shortcuts (Cmd+K, ?, M, /, Esc, G+Key)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        play('modalOpen');
        setCommandPaletteOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setShortcutsOpen(false);
        setNotificationsOpen(false);
        setCompareOpen(false);
        setPerksOpen(false);
        setInfoModal(null);
        setMobileMoreOpen(false);
        setCopilotOpen(false);
        setSelectedOpportunityId(null);
        setSelectedCertificateReg(null);
        return;
      }

      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === '?') {
        e.preventDefault();
        play('modalOpen');
        setShortcutsOpen((v) => !v);
        return;
      }

      if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        toggleMute();
        showToast(settings.sound.muted ? 'Sound Engine unmuted' : 'Sound Engine muted');
        return;
      }

      if (e.key === '/' && onboardingScreen === 'app') {
        e.preventDefault();
        setActivePage('explore');
        window.setTimeout(() => {
          document.getElementById('explore-search-input')?.focus();
        }, 120);
        return;
      }

      if (onboardingScreen !== 'app') return;

      if (gChordActiveRef.current) {
        gChordActiveRef.current = false;
        if (gChordTimerRef.current) window.clearTimeout(gChordTimerRef.current);
        const k = e.key.toLowerCase();
        if (k === 'h') navigateTo('home');
        else if (k === 'e') navigateTo('explore');
        else if (k === 'c') navigateTo('calendar');
        else if (k === 'i') navigateTo('inbox');
        else if (k === 'p') navigateTo('profile');
        else if (k === 's') navigateTo('settings');
        return;
      }

      if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey) {
        gChordActiveRef.current = true;
        if (gChordTimerRef.current) window.clearTimeout(gChordTimerRef.current);
        gChordTimerRef.current = window.setTimeout(() => {
          gChordActiveRef.current = false;
        }, 900);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onboardingScreen, play, toggleMute, settings.sound.muted, showToast, navigateTo]);

  const [firestoreOpportunities, setFirestoreOpportunities] = useState<Opportunity[]>([]);
  const [loadingOpportunities, setLoadingOpportunities] = useState(true);

  const loadApprovedOpportunities = useCallback(() => {
    setLoadingOpportunities(true);
    void fetchApprovedOpportunities()
      .then((opps) => {
        if (opps) setFirestoreOpportunities(opps);
      })
      .catch(() => {
        showToast('Failed to load opportunities from Firestore.', {
          retryLabel: 'Retry',
          onRetry: loadApprovedOpportunities,
        });
      })
      .finally(() => {
        setLoadingOpportunities(false);
      });
  }, [showToast]);

  useEffect(() => {
    loadApprovedOpportunities();
  }, [firebaseUser, loadApprovedOpportunities]);

  // Explore & Feed strictly use real Firestore approved, non-expired listings only
  const allOpportunities = useMemo(() => {
    const approvedReal = firestoreOpportunities.filter(
      (o) => (o.status === undefined || o.status === 'approved') && !isOpportunityExpired(o)
    );
    const regCounts = new Map<string, number>();
    state.registrations.forEach((r) => {
      if (r.status !== 'cancelled') {
        regCounts.set(r.opportunityId, (regCounts.get(r.opportunityId) || 0) + 1);
      }
    });
    return approvedReal.map((o) => ({
      ...o,
      registeredCount: (o.registeredCount || 0) + (regCounts.get(o.id) || 0),
    }));
  }, [firestoreOpportunities, state.registrations]);

  const allMatches = useMemo(() => {
    const dismissed = new Set(state.dismissedIds);
    return allOpportunities
      .filter((o) => !dismissed.has(o.id))
      .map((opp) => scoreOpportunity(opp, state.profile))
      .sort((a, b) => b.score - a.score);
  }, [allOpportunities, state.profile, state.dismissedIds]);

  const allMatchesUnfiltered = useMemo(
    () => allOpportunities.map((opp) => scoreOpportunity(opp, state.profile)),
    [allOpportunities, state.profile]
  );

  const selectedMatch = useMemo(() => {
    if (!selectedOpportunityId) return null;
    const found = allMatchesUnfiltered.find((m) => m.opportunity.id === selectedOpportunityId);
    if (found) return found;
    const fallbackOpp =
      organiserOpportunities.find((o) => o.id === selectedOpportunityId) ||
      adminOpportunities.find((o) => o.id === selectedOpportunityId) ||
      state.customOpportunities.find((o) => o.id === selectedOpportunityId);
    return fallbackOpp ? scoreOpportunity(fallbackOpp, state.profile) : null;
  }, [
    selectedOpportunityId,
    allMatchesUnfiltered,
    organiserOpportunities,
    adminOpportunities,
    state.customOpportunities,
    state.profile,
  ]);

  const compareMatches = useMemo(() => {
    return state.compareIds
      .map((id) => allMatchesUnfiltered.find((m) => m.opportunity.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [state.compareIds, allMatchesUnfiltered]);

  const unreadNotifications = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const unreadMessages = useMemo(
    () => state.inboxThreads.reduce((acc, th) => acc + th.unreadCount, 0),
    [state.inboxThreads]
  );

  const advanceDailyChallenges = (
    list: DailyChallengeItem[] | undefined,
    actionType: DailyChallengeItem['actionType'],
    delta = 1
  ): DailyChallengeItem[] =>
    (list || []).map((dc) =>
      dc.actionType === actionType && !dc.claimed
        ? { ...dc, progress: Math.min(dc.target, dc.progress + delta) }
        : dc
    );

  const handleOpenOpportunity = (id: string) => {
    play('cardOpen');
    setSelectedOpportunityId(id);
    setState((prev) => ({
      ...prev,
      recentlyViewedIds: [id, ...prev.recentlyViewedIds.filter((x) => x !== id)].slice(0, 14),
      dailyChallenges: advanceDailyChallenges(prev.dailyChallenges, 'explore', 1),
    }));
  };

  const makeTx = useCallback(
    (
      type: 'earn' | 'spend',
      category: WalletTransaction['category'],
      title: string,
      amountPoints: number,
      meta?: string,
      status: WalletTransaction['status'] = 'available'
    ): WalletTransaction => {
      const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;
      return {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        status,
        category,
        title,
        amountPoints: type === 'spend' ? -Math.abs(amountPoints) : Math.abs(amountPoints),
        amountInr: pointsToCurrencyInr(Math.abs(amountPoints), eco.pointsPerTenInr),
        timestampISO: new Date().toISOString(),
        meta,
      };
    },
    [state.economyConfig]
  );

  // Unified point-award gateway: enforces max 50/write, 10s cooldown, 150/day cap & syncs wallets/{uid}
  const awardLaunchPoints = useCallback(
    ({
      requestedPoints,
      category,
      title,
      meta,
      explicitBadge,
      toastPrefix,
    }: {
      requestedPoints: number;
      category: WalletTransaction['category'];
      title: string;
      meta?: string;
      explicitBadge?: string;
      toastPrefix?: string;
    }) => {
      const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;
      const todayKey = new Date().toISOString().slice(0, 10);
      const monthKey = todayKey.slice(0, 7);

      if (state.profile.accountFrozen) {
        showToast('Account earning privileges are under review.');
        return;
      }

      const DAILY_CAP = 150;
      const MAX_PER_WRITE = 50;

      const dailyUsed =
        state.profile.lastAccrualDate === todayKey ? state.profile.dailyEarnedPts || 0 : 0;
      const monthlyUsed =
        state.profile.lastAccrualMonth === monthKey ? state.profile.monthlyEarnedPts || 0 : 0;

      if (dailyUsed >= DAILY_CAP) {
        if (explicitBadge) {
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              unlockedBadges: Array.from(new Set([...prev.profile.unlockedBadges, explicitBadge])),
            },
          }));
        }
        showToast('Daily limit reached');
        return;
      }

      const remainingDaily = Math.max(0, DAILY_CAP - dailyUsed);
      const monthlyRemaining = Math.max(0, (eco.monthlyActivityCapPts || 3000) - monthlyUsed);
      const cappedDelta = Math.max(
        0,
        Math.min(MAX_PER_WRITE, Math.round(requestedPoints), remainingDaily, monthlyRemaining)
      );

      if (cappedDelta <= 0) {
        showToast('Daily limit reached');
        return;
      }

      const commitLocalAward = (
        granted: number,
        serverTotal?: number,
        serverDaily?: number,
        serverDate?: string,
        isCappedAfter?: boolean
      ) => {
        const tx =
          granted > 0 ? makeTx('earn', category, title, granted, meta, 'available') : null;
        let unlockedNewBadge: string | null = null;

        setState((prev) => {
          const currentEco = prev.economyConfig || DEFAULT_ECONOMY_CONFIG;
          const nextPoints =
            typeof serverTotal === 'number' ? serverTotal : prev.profile.points + granted;
          const nextDailyPts =
            typeof serverDaily === 'number'
              ? serverDaily
              : (prev.profile.lastAccrualDate === todayKey
                  ? prev.profile.dailyEarnedPts || 0
                  : 0) + granted;
          const nextDailyDate = serverDate || todayKey;

          const badgeSet = new Set(prev.profile.unlockedBadges);
          if (explicitBadge && !badgeSet.has(explicitBadge)) {
            badgeSet.add(explicitBadge);
            unlockedNewBadge = explicitBadge;
          }
          for (const b of BADGE_DEFINITIONS) {
            if (nextPoints >= b.pointsRequired && !badgeSet.has(b.id)) {
              badgeSet.add(b.id);
              unlockedNewBadge = b.id;
            }
          }

          return {
            ...prev,
            profile: {
              ...prev.profile,
              points: nextPoints,
              rank: getUserRank(nextPoints),
              unlockedBadges: Array.from(badgeSet),
              dailyEarnedPts: nextDailyPts,
              monthlyEarnedPts:
                (prev.profile.lastAccrualMonth === monthKey
                  ? prev.profile.monthlyEarnedPts || 0
                  : 0) + granted,
              lastAccrualDate: nextDailyDate,
              lastAccrualMonth: monthKey,
            },
            economyConfig: {
              ...currentEco,
              totalPointsIssued: (currentEco.totalPointsIssued || 0) + granted,
            },
            walletTransactions: tx
              ? [tx, ...(prev.walletTransactions || [])]
              : prev.walletTransactions,
          };
        });

        if (unlockedNewBadge && confettiEnabled) {
          confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
          play('badge');
        }

        if (tx && firebaseUser && !state.demoMode) {
          const saveTx = () => {
            void saveWalletTransactionToFirestore(firebaseUser.uid, tx).catch(() => {
              showToast('Failed to save wallet transaction.', {
                retryLabel: 'Retry',
                onRetry: saveTx,
              });
            });
          };
          saveTx();
        }

        if (isCappedAfter || (typeof serverDaily === 'number' && serverDaily >= DAILY_CAP)) {
          showToast(
            toastPrefix
              ? `${toastPrefix} (+${granted} pts · Daily limit reached)`
              : 'Daily limit reached'
          );
        } else if (toastPrefix) {
          showToast(`${toastPrefix} (+${granted} pts)`);
        } else {
          showToast(`+${granted} Launch Points!`);
        }
      };

      const nowMs = Date.now();
      if (nowMs - lastWalletAwardAtRef.current < 10000) {
        showToast('Please wait 10 seconds between point awards');
        return;
      }

      if (firebaseUser && !state.demoMode) {
        const submitAward = () => {
          void awardPointsToUserWallet(firebaseUser.uid, cappedDelta)
            .then((res) => {
              if (res.success && res.pointsGranted > 0) {
                lastWalletAwardAtRef.current = Date.now();
                commitLocalAward(
                  res.pointsGranted,
                  res.newTotalPoints,
                  res.dailyPoints,
                  res.dailyDate,
                  res.capped
                );
              } else {
                if (typeof res.newTotalPoints === 'number') {
                  setState((prev) => ({
                    ...prev,
                    profile: {
                      ...prev.profile,
                      points: res.newTotalPoints!,
                      rank: getUserRank(res.newTotalPoints!),
                      dailyEarnedPts: res.dailyPoints ?? prev.profile.dailyEarnedPts,
                      lastAccrualDate: res.dailyDate || prev.profile.lastAccrualDate,
                    },
                  }));
                }
                showToast(res.capped ? 'Daily limit reached' : res.message);
              }
            })
            .catch(() => {
              showToast('Failed to update wallet points in Firestore.', {
                retryLabel: 'Retry',
                onRetry: submitAward,
              });
            });
        };
        submitAward();
      } else {
        lastWalletAwardAtRef.current = nowMs;
        const nextDaily = dailyUsed + cappedDelta;
        commitLocalAward(cappedDelta, undefined, nextDaily, todayKey, nextDaily >= DAILY_CAP);
      }
    },
    [
      confettiEnabled,
      firebaseUser,
      makeTx,
      play,
      setState,
      showToast,
      state.demoMode,
      state.economyConfig,
      state.profile.accountFrozen,
      state.profile.dailyEarnedPts,
      state.profile.lastAccrualDate,
      state.profile.lastAccrualMonth,
      state.profile.monthlyEarnedPts,
    ]
  );

  // Process URL ?ref= invite bonus once auth/session is ready via the unified point gateway
  useEffect(() => {
    const refCode = pendingRefCodeRef.current;
    if (!refCode || !authReady) return;
    if (!firebaseUser && !state.demoMode) return;

    const seenRefKey = `lp3_ref_claimed_${refCode}`;
    pendingRefCodeRef.current = null;
    if (sessionStorage.getItem(seenRefKey)) return;
    sessionStorage.setItem(seenRefKey, '1');

    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif-ref-${Date.now()}`,
          type: 'badge',
          title: 'Referral Invite Applied!',
          body: `Welcome via invite code ${refCode}.`,
          timestampISO: new Date().toISOString(),
          read: false,
        },
        ...prev.notifications,
      ],
    }));

    awardLaunchPoints({
      requestedPoints: 50,
      category: 'referral',
      title: `Referral Invite Bonus (${refCode})`,
      meta: 'Invite code',
      toastPrefix: 'Referral bonus applied!',
    });
  }, [authReady, firebaseUser, state.demoMode, setState, awardLaunchPoints]);

  const handleToggleSave = (id: string) => {
    const exists = state.savedIds.includes(id);
    const nextSaved = exists
      ? state.savedIds.filter((x) => x !== id)
      : [id, ...state.savedIds];
    const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;

    setState((prev) => ({
      ...prev,
      savedIds: nextSaved,
      challenges: prev.challenges.map((ch) =>
        ch.id === 'chal-explorer'
          ? { ...ch, progress: Math.max(ch.progress, nextSaved.length) }
          : ch
      ),
      dailyChallenges: exists
        ? prev.dailyChallenges
        : advanceDailyChallenges(prev.dailyChallenges, 'save', 1),
    }));

    if (exists) {
      showToast('Removed from Saved');
      return;
    }

    awardLaunchPoints({
      requestedPoints: eco.missionMinPts,
      category: 'mission',
      title: 'Saved an opportunity',
      meta: 'Discovery mission',
      explicitBadge: nextSaved.length >= 3 ? 'explorer' : undefined,
      toastPrefix: 'Saved!',
    });
  };

  const handleAssignCollection = (id: string, collection: SavedCollectionId) => {
    setState((prev) => ({
      ...prev,
      savedCollections: { ...prev.savedCollections, [id]: collection },
    }));
    showToast('Updated collection');
  };

  const handleToggleCompare = (id: string) => {
    setState((prev) => {
      const exists = prev.compareIds.includes(id);
      if (exists) {
        return { ...prev, compareIds: prev.compareIds.filter((x) => x !== id) };
      }
      if (prev.compareIds.length >= 4) {
        play('warning');
        showToast('You can compare up to 4 opportunities at once');
        return prev;
      }
      showToast('Added to Compare');
      return { ...prev, compareIds: [...prev.compareIds, id] };
    });
  };

  const handleDismiss = (id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedIds: [...prev.dismissedIds, id],
    }));
    showToast('Opportunity hidden from feed', id);
  };

  const handleUndoDismiss = (id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedIds: prev.dismissedIds.filter((x) => x !== id),
    }));
    setToast(null);
  };

  const handleRegister = (record: RegistrationRecord, spentPointsForPriority = 0) => {
    if (
      state.registrations.some(
        (r) => r.opportunityId === record.opportunityId && r.status !== 'cancelled'
      )
    ) {
      return;
    }

    setState((prev) => {
      if (
        prev.registrations.some(
          (r) => r.opportunityId === record.opportunityId && r.status !== 'cancelled'
        )
      ) {
        return prev;
      }

      let baseProfile = prev.profile;
      if (record.priorityBoosted) {
        if (baseProfile.priorityPassBalance > 0) {
          baseProfile = {
            ...baseProfile,
            priorityPassBalance: baseProfile.priorityPassBalance - 1,
          };
        } else if (spentPointsForPriority > 0 && baseProfile.points >= spentPointsForPriority) {
          baseProfile = {
            ...baseProfile,
            points: baseProfile.points - spentPointsForPriority,
          };
        }
      }

      const enrichedRecord: RegistrationRecord = {
        ...record,
        status: 'upcoming',
        ticketCode: record.ticketCode || `LP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      };
      const newNotif = {
        id: `notif-reg-${Date.now()}`,
        type: 'registration' as const,
        title: `Registration confirmed: ${record.opportunityTitle}`,
        body: record.priorityBoosted
          ? 'Priority pass applied! Your consented privacy details were shared with the organiser.'
          : 'Your privacy preferences were applied. Open My Events for your QR check-in pass.',
        timestampISO: new Date().toISOString(),
        read: false,
        opportunityId: record.opportunityId,
      };
      const nextChallenges = prev.challenges.map((ch) =>
        ch.id === 'chal-commit' ? { ...ch, progress: ch.progress + 1 } : ch
      );
      return {
        ...prev,
        registrations: [enrichedRecord, ...prev.registrations],
        profile: baseProfile,
        notifications: [newNotif, ...prev.notifications],
        challenges: nextChallenges,
        dailyChallenges: advanceDailyChallenges(prev.dailyChallenges, 'apply', 1),
      };
    });

    awardLaunchPoints({
      requestedPoints: 40,
      category: 'attendance',
      title: `Registered: ${record.opportunityTitle}`,
      meta: 'Event RSVP',
      explicitBadge: 'action-taker',
      toastPrefix: `Registered: ${record.opportunityTitle}`,
    });
  };

  const handleCancelRegistration = (regId: string) => {
    setState((prev) => ({
      ...prev,
      registrations: prev.registrations.map((r) =>
        r.id === regId ? { ...r, status: 'cancelled' } : r
      ),
    }));
    showToast('Registration cancelled');
  };

  const handleCompleteRegistration = (regId: string) => {
    const existing = state.registrations.find((r) => r.id === regId);
    if (!existing || existing.status === 'completed') return;

    const matchedOpp = allOpportunities.find((o) => o.id === existing.opportunityId);
    const certId =
      existing.certificateId ||
      `LP-CERT-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now()
        .toString()
        .slice(-4)}`;
    const completedRecord: RegistrationRecord = {
      ...existing,
      status: 'completed',
      completedAtISO: new Date().toISOString(),
      certificateId: certId,
      organiserName: existing.organiserName || matchedOpp?.organiser.name,
    };

    const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;

    setState((prev) => ({
      ...prev,
      registrations: prev.registrations.map((r) =>
        r.id === regId ? completedRecord : r
      ),
      notifications: [
        {
          id: `notif-cert-${Date.now()}`,
          type: 'badge',
          title: `Verified Certificate Unlocked: ${existing.opportunityTitle}`,
          body: `Credential ${certId} is now live on your Public Portfolio.`,
          timestampISO: new Date().toISOString(),
          read: false,
          opportunityId: existing.opportunityId,
        },
        ...prev.notifications,
      ],
    }));

    awardLaunchPoints({
      requestedPoints: eco.eventAttendancePts,
      category: 'attendance',
      title: `Event Attendance: ${existing.opportunityTitle}`,
      meta: `Verified cert ${certId}`,
      toastPrefix: `Completed! Certificate ${certId} unlocked`,
    });

    play('badge');
    if (confettiEnabled) {
      confetti({
        particleCount: 65,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#22D3EE', '#7C3AED', '#2DD4BF', '#FACC15'],
      });
    }
    trackEvent('opportunity_completed', 'economy', { opportunityId: existing.opportunityId });
    setSelectedCertificateReg(completedRecord);
  };

  const handleClaimDailyCheckIn = () => {
    const todayKey = new Date().toISOString().slice(0, 10);
    if (state.profile.lastCheckInDate === todayKey) return;

    const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;
    const nextStreak = state.profile.streakDays + 1;
    const claimedMilestones = state.profile.streakMilestonesClaimed || [];
    const milestoneRewards: { days: number; bonus: number }[] = [
      { days: 3, bonus: 15 },
      { days: 7, bonus: 30 },
      { days: 30, bonus: 50 },
    ];
    let milestoneBonus = 0;
    const newlyClaimed: number[] = [];
    for (const m of milestoneRewards) {
      if (nextStreak >= m.days && !claimedMilestones.includes(m.days)) {
        milestoneBonus += m.bonus;
        newlyClaimed.push(m.days);
      }
    }

    const rawAward = Math.min(50, eco.dailyLoginPts + milestoneBonus);

    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        lastCheckInDate: todayKey,
        streakDays: nextStreak,
        streakMilestonesClaimed: [...claimedMilestones, ...newlyClaimed],
      },
      notifications:
        milestoneBonus > 0
          ? [
              {
                id: `notif-streak-${Date.now()}`,
                type: 'badge',
                title: `${nextStreak}-Day Streak Milestone Bonus!`,
                body: `Consistency pays off! You unlocked ${newlyClaimed.join(', ')}-day streak bonus points.`,
                timestampISO: new Date().toISOString(),
                read: false,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
    }));

    play(nextStreak >= 30 ? 'streak30' : nextStreak >= 7 ? 'streak7' : 'streak3');
    if (confettiEnabled) {
      confetti({
        particleCount: milestoneBonus > 0 ? 75 : 40,
        spread: 65,
        origin: { y: 0.7 },
      });
    }

    awardLaunchPoints({
      requestedPoints: rawAward,
      category: 'streak',
      title:
        milestoneBonus > 0
          ? `${nextStreak}-Day Launch Streak Milestone`
          : `Daily Login Check-In (${nextStreak}d streak)`,
      meta: 'Streak bonus',
      toastPrefix: `Daily login claimed! (${nextStreak}d streak)`,
    });
  };

  const handleSetDeadlineReminder = (oppId: string, lead: DeadlineReminderLead) => {
    const opp = allOpportunities.find((o) => o.id === oppId);
    const label = lead === '1d' ? '1 day before' : '1 hour before';
    setState((prev) => ({
      ...prev,
      deadlineReminders: { ...(prev.deadlineReminders || {}), [oppId]: lead },
      dailyChallenges: advanceDailyChallenges(prev.dailyChallenges, 'remind', 1),
      notifications: [
        {
          id: `notif-rem-${Date.now()}`,
          type: 'reminder',
          title: `Reminder active (${label})`,
          body: opp
            ? `We'll remind you ${label} the deadline for ${opp.title}.`
            : `Deadline reminder saved (${label}).`,
          timestampISO: new Date().toISOString(),
          read: false,
          opportunityId: oppId,
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Reminder set for ${label} deadline`);
  };

  const handleClaimDailyChallenge = (dailyId: string) => {
    const target = (state.dailyChallenges || []).find((d) => d.id === dailyId);
    if (!target || target.claimed || target.progress < target.target) return;

    setState((prev) => ({
      ...prev,
      dailyChallenges: (prev.dailyChallenges || []).map((d) =>
        d.id === dailyId ? { ...d, claimed: true } : d
      ),
    }));

    play('badge');
    if (confettiEnabled) {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.65 },
        colors: ['#F97316', '#FACC15', '#2DD4BF', '#22D3EE'],
      });
    }

    awardLaunchPoints({
      requestedPoints: target.rewardPoints,
      category: 'mission',
      title: `Daily Challenge: ${target.title}`,
      meta: 'Daily task',
      toastPrefix: 'Daily challenge completed!',
    });
  };

  const handleUnlockOrganiserPro = () => {
    setState((prev) => ({
      ...prev,
      organiserProUnlocked: true,
      organiserPlanTier: prev.organiserPlanTier === 'institution' ? 'institution' : 'pro',
    }));
    play('levelUp');
    if (confettiEnabled) {
      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FACC15', '#F97316', '#22D3EE', '#7C3AED'],
      });
    }
    showToast('Organiser Pro Analytics unlocked!');
  };

  const handleUpgradeOrganiserPlan = (tier: OrganiserPlanTier) => {
    setState((prev) => ({
      ...prev,
      organiserPlanTier: tier,
      organiserProUnlocked: tier !== 'free',
    }));
    if (tier !== 'free') {
      play('levelUp');
      if (confettiEnabled) {
        confetti({
          particleCount: 80,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#22D3EE', '#7C3AED', '#2DD4BF', '#FACC15'],
        });
      }
    } else {
      play('tap');
    }
  };

  const handleUpdateApplicantStatus = (applicantId: string, status: 'accepted' | 'rejected') => {
    setState((prev) => {
      const list = prev.organiserApplicants || [];
      return {
        ...prev,
        organiserApplicants: list.map((a) => (a.id === applicantId ? { ...a, status } : a)),
      };
    });
    showToast(`Applicant marked ${status}`);
  };

  const handleCheckInApplicant = (ticketCodeOrId: string, opportunityId: string): boolean => {
    const query = ticketCodeOrId.trim().toLowerCase();
    const list = state.organiserApplicants || [];
    const matchedApp = list.find(
      (a) =>
        a.id.toLowerCase() === query ||
        a.ticketCode.toLowerCase() === query
    );

    const matchedReg = !matchedApp
      ? state.registrations.find(
          (r) =>
            r.status !== 'cancelled' &&
            ((r.ticketCode && r.ticketCode.toLowerCase() === query) ||
              `reg-app-${r.id}`.toLowerCase() === query)
        )
      : undefined;

    if (!matchedApp && !matchedReg) {
      return false;
    }

    setState((prev) => {
      const currentList = prev.organiserApplicants || [];
      let nextApplicants = currentList;
      let nextRegistrations = prev.registrations;

      if (matchedApp) {
        nextApplicants = currentList.map((a) =>
          a.id === matchedApp.id ? { ...a, checkedIn: true, status: 'accepted' } : a
        );
      } else if (matchedReg) {
        nextRegistrations = prev.registrations.map((r) =>
          r.id === matchedReg.id ? { ...r, status: 'completed', completedAtISO: new Date().toISOString() } : r
        );
        nextApplicants = [
          {
            id: `reg-app-${matchedReg.id}`,
            opportunityId: matchedReg.opportunityId || opportunityId,
            opportunityTitle: matchedReg.opportunityTitle,
            name: matchedReg.sharedFields.name,
            email: matchedReg.sharedFields.email,
            phone: matchedReg.sharedFields.phone,
            city: matchedReg.sharedFields.city,
            skills: matchedReg.sharedFields.skills,
            status: 'accepted',
            checkedIn: true,
            ticketCode: matchedReg.ticketCode || ticketCodeOrId.toUpperCase(),
            appliedAtISO: matchedReg.registeredAtISO,
            priorityBoosted: matchedReg.priorityBoosted,
          },
          ...currentList,
        ];
      }

      return {
        ...prev,
        organiserApplicants: nextApplicants,
        registrations: nextRegistrations,
      };
    });

    if (confettiEnabled) {
      confetti({
        particleCount: 60,
        spread: 65,
        origin: { y: 0.65 },
        colors: ['#2DD4BF', '#22D3EE', '#FACC15'],
      });
    }
    const attendeeName = matchedApp?.name || matchedReg?.sharedFields.name || 'Attendee';
    awardLaunchPoints({
      requestedPoints: 35,
      category: 'attendance',
      title: 'QR Check-In Verified',
      meta: 'Event attendance',
      toastPrefix: `${attendeeName} checked in via QR!`,
    });
    return true;
  };

  const handleRedeemPerk = (perkId: PerkId) => {
    const perk = LAUNCH_PERKS.find((p) => p.id === perkId);
    if (!perk) return;

    setState((prev) => {
      const alreadyOwned = !perk.repeatable && prev.profile.redeemedPerks.includes(perkId);
      if (alreadyOwned) {
        showToast(`${perk.name} is already active on your account`);
        return prev;
      }
      if (prev.profile.points < perk.cost) {
        play('warning');
        showToast(`Need ${perk.cost - prev.profile.points} more Launch Points`);
        return prev;
      }

      const nextRedeemed = perk.repeatable
        ? prev.profile.redeemedPerks
        : Array.from(new Set([...prev.profile.redeemedPerks, perkId]));

      const nextPassBalance =
        perkId === 'priority-pass'
          ? prev.profile.priorityPassBalance + 1
          : prev.profile.priorityPassBalance;

      play('badge');
      if (confettiEnabled) {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.65 },
          colors: ['#7C3AED', '#22D3EE', '#FACC15', '#2DD4BF'],
        });
      }
      showToast(`Unlocked ${perk.name}! (-${perk.cost} pts)`);

      return {
        ...prev,
        profile: {
          ...prev.profile,
          points: prev.profile.points - perk.cost,
          redeemedPerks: nextRedeemed,
          priorityPassBalance: nextPassBalance,
        },
        walletTransactions: [
          makeTx('spend', 'reward', `Unlocked Perk: ${perk.name}`, perk.cost, 'Perks vault'),
          ...(prev.walletTransactions || []),
        ],
      };
    });
  };

  const handleChangeCurrency = (currency: CurrencyCode) => {
    setState((prev) => ({ ...prev, currency }));
  };

  const handleRedeemReward = (item: RewardStoreItem) => {
    if (state.profile.points < item.costPoints) {
      play('warning');
      showToast(`Need ${item.costPoints - state.profile.points} more Launch Points`);
      return;
    }

    let createdCouponCode: string | null = null;

    setState((prev) => {
      if (prev.profile.points < item.costPoints) return prev;
      const nextPoints = prev.profile.points - item.costPoints;
      const nextUnlockedThemes =
        item.category === 'theme' && item.themeId
          ? Array.from(new Set([...(prev.profile.unlockedThemes || []), item.themeId]))
          : prev.profile.unlockedThemes;
      const nextUnlockedFrames =
        item.category === 'frame' && item.frameId
          ? Array.from(new Set([...(prev.profile.unlockedFrames || []), item.frameId]))
          : prev.profile.unlockedFrames;
      const nextActiveFrame =
        item.category === 'frame' && item.frameId
          ? item.frameId
          : prev.profile.activeAvatarFrame;
      const nextStoreCerts =
        item.category === 'certificate' && item.certificateTitle
          ? Array.from(new Set([...(prev.profile.unlockedStoreCerts || []), item.certificateTitle]))
          : prev.profile.unlockedStoreCerts;

      let nextCoupons: RedeemedCoupon[] = prev.redeemedCoupons || [];
      if (item.category === 'coupon') {
        createdCouponCode = `${item.couponCodePrefix || 'LP'}-${Math.random()
          .toString(36)
          .slice(2, 6)
          .toUpperCase()}`;
        nextCoupons = [
          {
            id: `cpn-${Date.now()}`,
            itemId: item.id,
            title: item.title,
            partnerName: item.partnerName || 'Launchpad Partner',
            code: createdCouponCode,
            redeemedAtISO: new Date().toISOString(),
          },
          ...nextCoupons,
        ];
      }

      return {
        ...prev,
        profile: {
          ...prev.profile,
          points: nextPoints,
          rank: getUserRank(nextPoints),
          unlockedThemes: nextUnlockedThemes,
          unlockedFrames: nextUnlockedFrames,
          activeAvatarFrame: nextActiveFrame,
          unlockedStoreCerts: nextStoreCerts,
        },
        redeemedRewardIds: Array.from(new Set([...(prev.redeemedRewardIds || []), item.id])),
        redeemedCoupons: nextCoupons,
        walletTransactions: [
          makeTx(
            'spend',
            'reward',
            `Redeemed: ${item.title}`,
            item.costPoints,
            createdCouponCode ? `Code ${createdCouponCode}` : 'Rewards Store'
          ),
          ...(prev.walletTransactions || []),
        ],
      };
    });

    if (item.category === 'theme' && item.themeId) {
      setThemeWithReveal(item.themeId);
    }

    play('levelUp');
    if (confettiEnabled) {
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.62 },
        colors: ['#FACC15', '#22D3EE', '#2DD4BF', '#EC4899', '#7C3AED'],
      });
    }

    showToast(
      createdCouponCode
        ? `Unlocked ${item.title}! Promo code: ${createdCouponCode}`
        : `Unlocked & applied ${item.title}! (-${item.costPoints} pts)`
    );
  };

  const handleApplyUnlockedReward = (item: RewardStoreItem) => {
    if (item.category === 'theme' && item.themeId) {
      setThemeWithReveal(item.themeId);
      play('success');
      showToast(`Applied ${item.title}`);
    } else if (item.category === 'frame' && item.frameId) {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, activeAvatarFrame: item.frameId },
      }));
      play('success');
      showToast(`Equipped ${item.title}`);
    }
  };

  const handleSubmitAmbassador = (
    data: Omit<AmbassadorApplication, 'status' | 'submittedAtISO'>
  ) => {
    const submittedAtISO = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      ambassadorApplication: {
        ...data,
        status: 'approved',
        submittedAtISO,
      },
      notifications: [
        {
          id: `notif-amb-${Date.now()}`,
          type: 'badge',
          title: `Ambassador Activated: ${data.tier}!`,
          body: `Welcome aboard for ${data.collegeOrOrg} (${data.city}).`,
          timestampISO: submittedAtISO,
          read: false,
        },
        ...prev.notifications,
      ],
    }));

    play('levelUp');
    if (confettiEnabled) {
      confetti({
        particleCount: 80,
        spread: 72,
        origin: { y: 0.6 },
        colors: ['#7C3AED', '#22D3EE', '#FACC15', '#2DD4BF'],
      });
    }
    awardLaunchPoints({
      requestedPoints: 50,
      category: 'ambassador',
      title: `Joined Ambassador Program (${data.tier})`,
      meta: data.collegeOrOrg,
      explicitBadge: 'community-star',
      toastPrefix: `Ambassador track activated (${data.tier})!`,
    });
  };

  const handleUpdateAdminPlan = (
    planId: OrganiserPlanTier,
    patch: { priceInr: number; features: string[]; subscribers: number }
  ) => {
    const current = state.adminRevenue || EMPTY_ADMIN_REVENUE;
    const nextPlans = current.plans.map((pl) =>
      pl.id === planId
        ? {
            ...pl,
            priceInr: patch.priceInr,
            features: patch.features,
            subscribers: patch.subscribers,
          }
        : pl
    );
    setState((prev) => ({
      ...prev,
      adminRevenue: {
        ...(prev.adminRevenue || EMPTY_ADMIN_REVENUE),
        plans: nextPlans,
      },
    }));
    if (firebaseUser && state.profile.role === 'admin' && !state.demoMode) {
      void saveAdminPlanConfigToFirestore(nextPlans).catch(() => {
        showToast('Failed to save plan settings to Firestore.', {
          retryLabel: 'Retry',
          onRetry: () => handleUpdateAdminPlan(planId, patch),
        });
      });
    }
  };

  const handleUpdateAdminPromotion = (
    promoId: string,
    patch: { status?: AdminPromotionItem['status']; priceInr?: number; scheduledDate?: string }
  ) => {
    setState((prev) => {
      const current = prev.adminRevenue || EMPTY_ADMIN_REVENUE;
      return {
        ...prev,
        adminRevenue: {
          ...current,
          promotions: current.promotions.map((pr) =>
            pr.id === promoId ? { ...pr, ...patch } : pr
          ),
        },
      };
    });
    if (firebaseUser && state.profile.role === 'admin' && !state.demoMode) {
      void moderateAdminPromotionInFirestore(promoId, patch).catch(() => {
        showToast('Failed to update promotion in Firestore.', {
          retryLabel: 'Retry',
          onRetry: () => handleUpdateAdminPromotion(promoId, patch),
        });
      });
    }
  };

  const handleModeratePayout = (payoutId: string, status: 'approved' | 'rejected') => {
    setState((prev) => {
      const current = prev.adminRevenue || EMPTY_ADMIN_REVENUE;
      return {
        ...prev,
        adminRevenue: {
          ...current,
          payouts: current.payouts.map((pay) =>
            pay.id === payoutId ? { ...pay, status } : pay
          ),
        },
      };
    });
    if (firebaseUser && state.profile.role === 'admin' && !state.demoMode) {
      void updateWithdrawalStatusInFirestore(payoutId, status).catch(() => {
        showToast('Failed to update payout status in Firestore.');
      });
    }
  };

  const handleShareSuccess = (oppId: string) => {
    if (sharedOppIds.includes(oppId)) return;
    setSharedOppIds((prev) => [...prev, oppId]);
    awardLaunchPoints({
      requestedPoints: 10,
      category: 'mission',
      title: 'Shared Launchpad opportunity',
      meta: 'Community share',
      toastPrefix: 'Opportunity shared!',
    });
  };

  const handleReferralCopied = () => {
    if (referralAwarded) {
      showToast('Referral invite link copied!');
      return;
    }
    setReferralAwarded(true);
    awardLaunchPoints({
      requestedPoints: 10,
      category: 'referral',
      title: 'Shared Launchpad invite link',
      meta: 'Invite action',
      explicitBadge: 'community-star',
      toastPrefix: 'Invite link copied!',
    });
  };

  const handleFriendJoinedReferral = (customFriend?: string) => {
    const sampleFriends = [
      { name: 'Ananya Verma', city: 'Mumbai' },
      { name: 'Vikram Nair', city: 'Hyderabad' },
      { name: 'Sanya Kapoor', city: 'Delhi NCR' },
      { name: 'Dev Joshi', city: 'Pune' },
      { name: 'Ishaan Rao', city: 'Bengaluru' },
    ];
    const currentCount =
      state.profile.referralCount ?? state.profile.referralHistory?.length ?? 0;
    const picked = sampleFriends[currentCount % sampleFriends.length];
    const friendName = customFriend || picked.name;
    const friendCity = picked.city;
    const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;
    const bonusPts = eco.referralBonusPts || 100;

    setState((prev) => {
      const prevCount = prev.profile.referralCount ?? prev.profile.referralHistory?.length ?? 0;
      const entryId = `ref-${Date.now()}`;
      const newEntry = {
        id: entryId,
        friendName,
        city: friendCity,
        joinedAtISO: new Date().toISOString(),
        bonusPoints: bonusPts,
        status: 'pending' as const,
        completedFirstOpportunity: false,
      };

      const pendingTx = makeTx(
        'earn',
        'referral',
        `Referral Pending: ${friendName} joined (awaits 1st completion)`,
        bonusPts,
        'Pending 1st opportunity',
        'pending'
      );

      const existingFlags = prev.flaggedActivities || [];
      const shouldWarnDevice = prevCount >= 3;
      const nextFlags = shouldWarnDevice
        ? [
            {
              id: `flag-${Date.now()}`,
              userId: firebaseUser?.uid || 'demo-user',
              userName: prev.profile.name,
              deviceId: prev.profile.deviceId || getOrCreateDeviceId(),
              reason: `Multiple referrals (${prevCount + 1}) observed from matching device fingerprint`,
              severity: 'medium' as const,
              status: 'open' as const,
              flaggedAtISO: new Date().toISOString(),
            },
            ...existingFlags.filter((f) => f.deviceId !== (prev.profile.deviceId || getOrCreateDeviceId())),
          ]
        : existingFlags;

      return {
        ...prev,
        profile: {
          ...prev.profile,
          pendingPoints: (prev.profile.pendingPoints || 0) + bonusPts,
          referralCount: prevCount + 1,
          referralHistory: [newEntry, ...(prev.profile.referralHistory || [])],
        },
        flaggedActivities: nextFlags,
        walletTransactions: [pendingTx, ...(prev.walletTransactions || [])],
        notifications: [
          {
            id: `notif-refjoin-${Date.now()}`,
            type: 'badge',
            title: `${friendName} joined via your invite (+${bonusPts} pts pending)`,
            body: `Your +${bonusPts} pts unlock as soon as ${friendName} completes their first opportunity.`,
            timestampISO: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });

    play('notification');
    showToast(`${friendName} joined! +${bonusPts} pts added to Pending until 1st completion.`);
  };

  const handleCompleteReferralFirstOpp = (referralId: string) => {
    const targetRef = (state.profile.referralHistory || []).find((r) => r.id === referralId);
    if (!targetRef || targetRef.status === 'completed') return;

    const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;
    const rewardPts = Math.min(50, targetRef.bonusPoints || eco.referralBonusPts || 50);

    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        pendingPoints: Math.max(0, (prev.profile.pendingPoints || 0) - (targetRef.bonusPoints || rewardPts)),
        referralHistory: (prev.profile.referralHistory || []).map((r) =>
          r.id === referralId
            ? { ...r, status: 'completed', completedFirstOpportunity: true }
            : r
        ),
      },
    }));

    play('levelUp');
    if (confettiEnabled) {
      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#2DD4BF', '#22D3EE', '#FACC15'],
      });
    }
    awardLaunchPoints({
      requestedPoints: rewardPts,
      category: 'referral',
      title: `Referral Unlocked: ${targetRef.friendName} completed 1st opportunity`,
      meta: 'Verified 1st completion',
      explicitBadge: 'community-star',
      toastPrefix: `Verified! ${targetRef.friendName} unlocked`,
    });
  };

  const handleRequestWithdrawal = (_req: {
    points: number;
    method: 'UPI' | 'Bank Transfer';
    destination: string;
  }) => {
    play('warning');
    showToast('Cash withdrawals are currently disabled.');
  };

  const handleUpdateProfileWithBonus = (next: UserProfile) => {
    const eco = state.economyConfig || DEFAULT_ECONOMY_CONFIG;
    const profileCompleteNow =
      next.bio.trim().length > 12 &&
      next.skills.length >= 3 &&
      Boolean(next.city) &&
      Boolean(next.college && next.college.trim().length > 2);

    const shouldAwardBonus =
      profileCompleteNow && !next.profileBonusClaimed && !state.profile.accountFrozen;

    setState((prev) => ({
      ...prev,
      profile: shouldAwardBonus ? { ...next, profileBonusClaimed: true } : next,
    }));

    if (shouldAwardBonus) {
      const bonusPts = Math.min(50, eco.profileCompletedPts || 50);
      play('levelUp');
      if (confettiEnabled) {
        confetti({ particleCount: 60, spread: 68, origin: { y: 0.65 } });
      }
      awardLaunchPoints({
        requestedPoints: bonusPts,
        category: 'profile',
        title: 'Completed Profile Verification Bonus (One-Time)',
        meta: 'Profile bonus',
        explicitBadge: 'community-star',
        toastPrefix: 'Profile 100% complete!',
      });
    }
  };

  const handleBookMentorSession = (opp: Opportunity, slotLabel: string) => {
    const amountInr = opp.paidAmountInr || opp.priceAmount || 799;
    const booking: MentorBooking = {
      id: `book-${Date.now()}`,
      opportunityId: opp.id,
      title: opp.title,
      mentorName: opp.mentorSessionMeta?.mentorName || opp.organiser.name,
      slotLabel,
      amountInr,
      status: 'confirmed',
      bookedAtISO: new Date().toISOString(),
    };
    if (firebaseUser && !state.demoMode) {
      const saveBooking = () => {
        void saveMentorBookingToFirestore(firebaseUser.uid, booking).catch(() => {
          showToast('Failed to save mentor booking to Firestore.', {
            retryLabel: 'Retry',
            onRetry: saveBooking,
          });
        });
      };
      saveBooking();
    }
    setState((prev) => ({
      ...prev,
      mentorBookings: [booking, ...(prev.mentorBookings || [])],
    }));
    trackEvent('mentor_session_booked', 'booking', { opportunityId: opp.id, amountInr });
    play('levelUp');
    if (confettiEnabled) {
      confetti({ particleCount: 55, spread: 65, origin: { y: 0.65 } });
    }
    showToast(`Mentor session booked for ${slotLabel}!`);
  };

  const handleRescheduleMentorBooking = (bookingId: string, newSlotLabel: string) => {
    let updatedBooking: MentorBooking | undefined;
    setState((prev) => {
      const nextList = (prev.mentorBookings || []).map((b) =>
        b.id === bookingId
          ? { ...b, slotLabel: newSlotLabel, status: 'rescheduled' as const }
          : b
      );
      updatedBooking = nextList.find((b) => b.id === bookingId);
      return { ...prev, mentorBookings: nextList };
    });
    if (updatedBooking && firebaseUser && !state.demoMode) {
      const bookingToSave = updatedBooking;
      const saveReschedule = () => {
        void saveMentorBookingToFirestore(firebaseUser.uid, bookingToSave).catch(() => {
          showToast('Failed to update booking in Firestore.', {
            retryLabel: 'Retry',
            onRetry: saveReschedule,
          });
        });
      };
      saveReschedule();
    }
    trackEvent('mentor_session_rescheduled', 'booking', { bookingId });
    play('success');
    showToast(`Session rescheduled to ${newSlotLabel}`);
  };

  const handleUpdateEconomyConfig = (config: EconomyConfig) => {
    setState((prev) => ({ ...prev, economyConfig: config }));
    if (firebaseUser && !state.demoMode) {
      const saveCfg = () => {
        void saveEconomyConfigToFirestore(config).catch(() => {
          showToast('Failed to save economy settings to Firestore.', {
            retryLabel: 'Retry',
            onRetry: saveCfg,
          });
        });
      };
      saveCfg();
    }
  };

  const handleModerateWithdrawal = (withdrawalId: string, status: 'approved' | 'rejected') => {
    setState((prev) => {
      const list = prev.withdrawalRequests || [];
      const target = list.find((w) => w.id === withdrawalId);
      let nextProfile = prev.profile;
      if (
        status === 'rejected' &&
        target &&
        target.status !== 'rejected' &&
        (target.userId === (firebaseUser?.uid || 'demo-user') || target.userName === prev.profile.name)
      ) {
        nextProfile = {
          ...prev.profile,
          points: prev.profile.points + target.points,
          withdrawnPoints: Math.max(0, (prev.profile.withdrawnPoints || 0) - target.points),
        };
      }
      return {
        ...prev,
        profile: nextProfile,
        withdrawalRequests: list.map((w) =>
          w.id === withdrawalId ? { ...w, status } : w
        ),
      };
    });
    if (firebaseUser && state.profile.role === 'admin' && !state.demoMode) {
      void updateWithdrawalStatusInFirestore(withdrawalId, status).catch(() => {
        showToast('Failed to update withdrawal status in Firestore.');
      });
    }
    showToast(`Withdrawal ${withdrawalId} marked ${status}`);
  };

  const handleModerateFlagged = (flagId: string, status: 'cleared' | 'frozen') => {
    setState((prev) => {
      const list = prev.flaggedActivities || [];
      const target = list.find((f) => f.id === flagId);
      const matchesCurrentDevice =
        target &&
        (target.deviceId === (prev.profile.deviceId || getOrCreateDeviceId()) ||
          target.userId === (firebaseUser?.uid || 'demo-user'));
      return {
        ...prev,
        profile: matchesCurrentDevice
          ? { ...prev.profile, accountFrozen: status === 'frozen' }
          : prev.profile,
        flaggedActivities: list.map((f) => (f.id === flagId ? { ...f, status } : f)),
      };
    });
    if (firebaseUser && state.profile.role === 'admin' && !state.demoMode) {
      void updateFlagStatusInFirestore(flagId, status).catch(() => {
        showToast('Failed to update security flag in Firestore.');
      });
    }
    showToast(
      status === 'frozen'
        ? 'Account flagged & earning privileges frozen'
        : 'Abuse flag cleared'
    );
  };

  const handleSubmitAbuseReport = (report: AbuseReport) => {
    setState((prev) => ({
      ...prev,
      abuseReports: [report, ...(prev.abuseReports || [])],
    }));
    if (firebaseUser && !state.demoMode) {
      const saveRep = () => {
        void submitAbuseReportToFirestore(firebaseUser.uid, report).catch(() => {
          showToast('Failed to submit abuse report to Firestore.', {
            retryLabel: 'Retry',
            onRetry: saveRep,
          });
        });
      };
      saveRep();
    }
  };

  const handleReportListing = (id: string, reason: string) => {
    const opp =
      allOpportunities.find((o) => o.id === id) ||
      organiserOpportunities.find((o) => o.id === id);
    const rep: AbuseReport = {
      id: `rep-${Date.now()}`,
      opportunityId: id,
      targetRef: opp ? `${opp.title} (${id})` : id,
      category: 'Listing Report',
      details: reason,
      status: 'open',
      createdAtISO: new Date().toISOString(),
    };
    handleSubmitAbuseReport(rep);
    setState((prev) => ({
      ...prev,
      reportedIds: Array.from(new Set([...prev.reportedIds, id])),
    }));
    showToast(`Report submitted (${reason}). Thank you for keeping Launchpad safe.`);
  };

  const handleSurpriseMe = () => {
    if (allMatches.length === 0) return;
    const pool = allMatches.slice(0, Math.min(10, allMatches.length));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    handleOpenOpportunity(pick.opportunity.id);
  };

  const handleCreateOpportunity = (opp: Opportunity, invoice?: OrganiserInvoice) => {
    if (!firebaseUser || state.demoMode) {
      showToast('Sign in to publish listings to Firestore for moderation.');
      setEnteredSession(false);
      return;
    }
    const payload: OpportunityWritePayload = {
      id: opp.id,
      title: opp.title,
      summary: opp.summary,
      description: opp.description,
      category: opp.category,
      eventType: opp.eventType,
      mode: opp.mode,
      city: opp.city,
      state: opp.state,
      district: opp.district,
      venue: opp.venue,
      lat: opp.lat,
      lng: opp.lng,
      dateISO: opp.dateISO,
      deadlineISO: opp.deadlineISO,
      applyLink: opp.applyLink || opp.sourceUrl || '',
      sourceUrl: opp.sourceUrl || opp.applyLink || '',
      contactEmail: opp.contactEmail,
      organiserName: opp.organiser.name,
      isFree: opp.isFree,
      priceLabel: opp.priceLabel,
      isPaidOpportunity: opp.isPaidOpportunity,
      paidCategory: opp.paidCategory,
      paidAmountInr: opp.paidAmountInr,
      escrowBudgetInr: opp.escrowBudgetInr,
      commissionPct: opp.commissionPct,
      paymentStatus: opp.paymentStatus,
      requiredSkills: opp.requiredSkills,
      totalSpots: opp.totalSpots,
    };

    const submitListing = () => {
      void createOpportunityInFirestore(firebaseUser.uid, payload, { isAdminDirect: false })
        .then((createdOpp) => {
          setOrganiserOpportunities((prev) => [createdOpp, ...prev]);
          setState((prev) => ({
            ...prev,
            customOpportunities: [createdOpp, ...prev.customOpportunities],
            organiserInvoices: invoice
              ? [invoice, ...(prev.organiserInvoices || [])]
              : prev.organiserInvoices || [],
          }));
          if (invoice) {
            void saveOrganiserInvoiceToFirestore(firebaseUser.uid, invoice).catch(() => {
              showToast('Listing submitted, but failed to save invoice to Firestore.');
            });
            trackEvent('escrow_listing_created', 'escrow', {
              budgetInr: invoice.budgetInr,
              commissionInr: invoice.commissionInr,
            });
          }
          showToast(
            invoice
              ? `Listing submitted for Admin approval with ₹${invoice.budgetInr.toLocaleString()} escrow!`
              : 'Listing submitted! Status: Pending approval.'
          );
        })
        .catch(() => {
          showToast('Failed to submit listing to Firestore.', {
            retryLabel: 'Retry',
            onRetry: submitListing,
          });
        });
    };
    submitListing();
  };

  const handleCreateAdminListing = async (payload: OpportunityWritePayload) => {
    if (!firebaseUser || state.profile.role !== 'admin') return;
    try {
      const created = await createOpportunityInFirestore(firebaseUser.uid, payload, {
        isAdminDirect: true,
      });
      setAdminOpportunities((prev) => [created, ...prev]);
      setFirestoreOpportunities((prev) => [created, ...prev]);
      void fetchRealAdminStats().then(setRealAdminStats).catch(() => undefined);
      showToast(`Published "${created.title}" with Verified source badge.`);
    } catch {
      showToast('Failed to create listing in Firestore.', {
        retryLabel: 'Retry',
        onRetry: () => {
          void handleCreateAdminListing(payload);
        },
      });
    }
  };

  const handleUpdateOpportunityStatus = (
    id: string,
    status: 'approved' | 'rejected',
    reason?: string
  ) => {
    if (!firebaseUser || state.profile.role !== 'admin') return;
    const targetOpp =
      adminOpportunities.find((o) => o.id === id) ||
      organiserOpportunities.find((o) => o.id === id) ||
      firestoreOpportunities.find((o) => o.id === id);

    void moderateOpportunityInFirestore(id, {
      status,
      rejectionReason: status === 'rejected' ? reason || 'Did not meet listing verification guidelines' : '',
      verifiedSource: status === 'approved',
    })
      .then(() => {
        setAdminOpportunities((prev) =>
          prev.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status,
                  rejectionReason: status === 'rejected' ? reason : undefined,
                  verifiedSource: status === 'approved',
                }
              : o
          )
        );
        setOrganiserOpportunities((prev) =>
          prev.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status,
                  rejectionReason: status === 'rejected' ? reason : undefined,
                  verifiedSource: status === 'approved',
                }
              : o
          )
        );
        loadApprovedOpportunities();
        void fetchRealAdminStats().then(setRealAdminStats).catch(() => undefined);

        if (targetOpp?.createdBy) {
          void createUserNotificationInFirestore(targetOpp.createdBy, {
            type: status === 'approved' ? 'badge' : 'reminder',
            title:
              status === 'approved'
                ? `Listing Approved: ${targetOpp.title}`
                : `Listing Rejected: ${targetOpp.title}`,
            body:
              status === 'approved'
                ? 'Your opportunity passed verification and is now live on Launchpad Explore.'
                : `Reason: ${reason || 'Please review your links/details and resubmit.'}`,
            opportunityId: id,
          }).catch(() => undefined);
        }

        showToast(
          status === 'approved'
            ? `Approved "${targetOpp?.title || id}" — now live in Explore.`
            : `Rejected "${targetOpp?.title || id}".`
        );
      })
      .catch(() => {
        showToast('Failed to update listing status in Firestore.', {
          retryLabel: 'Retry',
          onRetry: () => handleUpdateOpportunityStatus(id, status, reason),
        });
      });
  };

  const handleEditOpportunity = async (id: string, patch: Record<string, unknown>) => {
    try {
      await moderateOpportunityInFirestore(id, patch);
      setAdminOpportunities((prev) =>
        prev.map((o) => (o.id === id ? { ...o, ...(patch as Partial<Opportunity>) } : o))
      );
      loadApprovedOpportunities();
      showToast('Listing updated in Firestore.');
    } catch {
      showToast('Failed to save listing edits.');
    }
  };

  const handleDeleteOpportunity = async (id: string) => {
    try {
      await deleteOpportunityInFirestore(id);
      setAdminOpportunities((prev) => prev.filter((o) => o.id !== id));
      setFirestoreOpportunities((prev) => prev.filter((o) => o.id !== id));
      setOrganiserOpportunities((prev) => prev.filter((o) => o.id !== id));
      void fetchRealAdminStats().then(setRealAdminStats).catch(() => undefined);
      showToast('Listing deleted from Firestore.');
    } catch {
      showToast('Failed to delete listing.');
    }
  };

  const handleRequestMissingCity = async (payload: {
    name: string;
    state: string;
    district: string;
  }): Promise<boolean> => {
    if (!firebaseUser || state.demoMode) {
      showToast('Please sign in to request a missing city.');
      setEnteredSession(false);
      return false;
    }
    try {
      const req = await submitCityRequestToFirestore(
        firebaseUser.uid,
        state.profile.name,
        payload
      );
      setCityRequests((prev) => [req, ...prev]);
      showToast(`Requested "${payload.name}, ${payload.state}". Admin will review shortly.`);
      return true;
    } catch {
      showToast('Could not submit city request. Please try again.');
      return false;
    }
  };

  const handleModerateCityRequest = async (
    req: CityRequest,
    decision: 'approved' | 'rejected'
  ) => {
    try {
      const addedCity = await moderateCityRequestInFirestore(req, decision);
      setCityRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: decision } : r))
      );
      if (addedCity) {
        setCustomCities((prev) => [addedCity, ...prev.filter((c) => c.id !== addedCity.id)]);
      }
      void fetchRealAdminStats().then(setRealAdminStats).catch(() => undefined);
      showToast(
        decision === 'approved'
          ? `Approved & added "${req.name}, ${req.state}" to cities directory.`
          : `Rejected city request "${req.name}".`
      );
    } catch {
      showToast('Failed to moderate city request in Firestore.');
    }
  };

  const handleOpenCityPage = (cityName: string, stateName?: string) => {
    setSelectedCityHub({ cityName, stateName });
    navigateTo('city');
  };

  const handleToggleCityAlert = async (cityName: string, stateName?: string) => {
    if (!firebaseUser || state.demoMode) {
      showToast('Sign in to subscribe to city opportunity alerts.');
      setEnteredSession(false);
      return;
    }
    try {
      const res = await toggleCityAlertInFirestore(
        firebaseUser.uid,
        firebaseUser.email || state.profile.email || 'member@launchpad.app',
        cityName,
        stateName
      );
      if (res.subscribed && res.alert) {
        setCityAlerts((prev) => [res.alert!, ...prev]);
        showToast(`Alerts enabled for ${cityName}!`);
      } else {
        setCityAlerts((prev) =>
          prev.filter((a) => a.city.toLowerCase() !== cityName.toLowerCase())
        );
        showToast(`Alerts disabled for ${cityName}.`);
      }
    } catch {
      showToast('Failed to update city alert preference.');
    }
  };

  const handleVerifyCustomOrganiser = (oppId: string) => {
    setState((prev) => ({
      ...prev,
      customOpportunities: prev.customOpportunities.map((o) =>
        o.id === oppId
          ? {
              ...o,
              organiser: { ...o.organiser, verified: true, verificationStatus: 'verified' },
            }
          : o
      ),
    }));
    showToast('Organiser verified! Listing now carries the Verified badge.');
  };

  const handleCreateBoard = (name: string, description: string, accent: string) => {
    setState((prev) => ({
      ...prev,
      collectionBoards: [
        {
          id: `board-${Date.now()}`,
          name,
          description,
          accent,
          opportunityIds: [],
          createdAtISO: new Date().toISOString(),
        },
        ...prev.collectionBoards,
      ],
    }));
    showToast(`Created board "${name}"`);
  };

  const handleDeleteBoard = (boardId: string) => {
    setState((prev) => ({
      ...prev,
      collectionBoards: prev.collectionBoards.filter((b) => b.id !== boardId),
    }));
    showToast('Board deleted');
  };

  const handleAddToBoard = (boardId: string, oppId: string) => {
    setState((prev) => ({
      ...prev,
      collectionBoards: prev.collectionBoards.map((b) =>
        b.id === boardId && !b.opportunityIds.includes(oppId)
          ? { ...b, opportunityIds: [oppId, ...b.opportunityIds] }
          : b
      ),
    }));
    showToast('Added to Collection Board');
  };

  const handleRemoveFromBoard = (boardId: string, oppId: string) => {
    setState((prev) => ({
      ...prev,
      collectionBoards: prev.collectionBoards.map((b) =>
        b.id === boardId
          ? { ...b, opportunityIds: b.opportunityIds.filter((x) => x !== oppId) }
          : b
      ),
    }));
  };

  const handleSendMessage = (threadId: string, text: string) => {
    const userMsg = {
      id: `m-${Date.now()}`,
      sender: 'user' as const,
      text,
      timestampISO: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      inboxThreads: prev.inboxThreads.map((th) =>
        th.id === threadId ? { ...th, messages: [...th.messages, userMsg] } : th
      ),
    }));

    // Realistic organiser reply after ~1.1s
    window.setTimeout(() => {
      play('notification');
      setState((prev) => ({
        ...prev,
        inboxThreads: prev.inboxThreads.map((th) =>
          th.id === threadId
            ? {
                ...th,
                messages: [
                  ...th.messages,
                  {
                    id: `m-reply-${Date.now()}`,
                    sender: 'organiser',
                    text: `Thanks for reaching out! Our team reviewed your note ("${text.slice(0, 48)}${text.length > 48 ? '...' : ''}") — beginner tracks & accessible seating are fully supported. See you there!`,
                    timestampISO: new Date().toISOString(),
                  },
                ],
              }
            : th
        ),
      }));
    }, 1150);
  };

  const handleOpenInboxForOrganiser = (organiser: OrganiserInfo, oppTitle: string, initialMsg?: string) => {
    setState((prev) => {
      const existing = prev.inboxThreads.find((th) => th.organiserId === organiser.id);
      if (existing) {
        if (!initialMsg) return prev;
        return {
          ...prev,
          inboxThreads: prev.inboxThreads.map((th) =>
            th.id === existing.id
              ? {
                  ...th,
                  messages: [
                    ...th.messages,
                    {
                      id: `m-${Date.now()}`,
                      sender: 'user',
                      text: initialMsg,
                      timestampISO: new Date().toISOString(),
                    },
                  ],
                }
              : th
          ),
        };
      }
      return {
        ...prev,
        inboxThreads: [
          {
            id: `thread-${Date.now()}`,
            organiserId: organiser.id,
            organiserName: organiser.name,
            opportunityTitle: oppTitle,
            unreadCount: 0,
            messages: initialMsg
              ? [
                  {
                    id: `m-${Date.now()}`,
                    sender: 'user',
                    text: initialMsg,
                    timestampISO: new Date().toISOString(),
                  },
                ]
              : [
                  {
                    id: `m-init-${Date.now()}`,
                    sender: 'organiser',
                    text: `Hi! Feel free to ask ${organiser.name} anything about ${oppTitle}.`,
                    timestampISO: new Date().toISOString(),
                  },
                ],
          },
          ...prev.inboxThreads,
        ],
      };
    });
    setSelectedOpportunityId(null);
    navigateTo('inbox');
    if (initialMsg) showToast(`Sent note to ${organiser.name}`);
  };

  const handleClaimChallenge = (challengeId: string) => {
    const target = state.challenges.find((c) => c.id === challengeId);
    if (!target || target.claimed || target.progress < target.target) return;

    setState((prev) => ({
      ...prev,
      challenges: prev.challenges.map((c) =>
        c.id === challengeId ? { ...c, claimed: true } : c
      ),
    }));

    if (confettiEnabled) {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.65 } });
    }
    awardLaunchPoints({
      requestedPoints: target.rewardPoints,
      category: 'mission',
      title: `Quest Completed: ${target.title}`,
      meta: 'Mission quest',
      toastPrefix: 'Quest claimed!',
    });
  };

  const handleExportUserData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `launchpad-profile-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded full Launchpad JSON export');
  };

  const handleClearHistory = () => {
    setState((prev) => ({
      ...prev,
      recentlyViewedIds: [],
      dismissedIds: [],
    }));
    showToast('Cleared browsing & dismissed history');
  };

  const handleDeleteAccount = () => {
    const fresh = storageRepository.resetState();
    setState(fresh);
    setOnboardingScreen('welcome');
    setActivePage('home');
    showToast('All local Launchpad data cleared');
  };

  const handleCompleteOnboarding = (updatedProfile: UserProfile) => {
    setState((prev) => ({ ...prev, profile: updatedProfile }));
    setOnboardingScreen('app');
    setActivePage('home');
    if (confettiEnabled) {
      confetti({ particleCount: 70, spread: 75, origin: { y: 0.6 } });
    }
  };

  const handleQuickPreview = () => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, onboardingComplete: true },
    }));
    setOnboardingScreen('app');
    setActivePage('home');
  };

  // Global overlays active on every screen (Auth, Welcome, Onboarding, App)
  const globalVisuals = (
    <>
      {splashActive && (
        <AnimatedSplash forceShow={true} onComplete={() => setSplashActive(false)} />
      )}
      <AuroraBackdrop />
      <RocketCursorTrail />
      <ComboAndSparkleOverlay />
    </>
  );

  // Auth Gate: first screen allows Google/Email Sign-In OR instant Demo Mode
  if (authReady && !firebaseUser && !enteredSession) {
    return (
      <>
        {globalVisuals}
        <AuthGateScreen
          onEnterDemoMode={(role: Extract<UserRole, 'user' | 'organiser'>) => {
            setState((prev) => ({
              ...prev,
              demoMode: true,
              profile: { ...prev.profile, role, onboardingComplete: true },
            }));
            setEnteredSession(true);
            setOnboardingScreen('app');
            setActivePage(role === 'organiser' ? 'organiser' : 'home');
            showToast(`Entered Demo Mode (${role === 'organiser' ? 'Organiser' : 'Builder'})`);
          }}
          onAuthComplete={(role, displayName) => {
            const safeRole: UserRole = role === 'organiser' ? 'organiser' : 'user';
            setState((prev) => ({
              ...prev,
              demoMode: false,
              profile: {
                ...prev.profile,
                role: prev.profile.role === 'admin' ? 'admin' : safeRole,
                name: displayName || prev.profile.name,
                onboardingComplete: true,
              },
            }));
            setEnteredSession(true);
            setOnboardingScreen('app');
            setActivePage(safeRole === 'organiser' ? 'organiser' : 'home');
          }}
          onOpenLegal={() => openLegalSection('privacy')}
        />
      </>
    );
  }

  if (onboardingScreen === 'welcome') {
    return (
      <>
        {globalVisuals}
        <LandingWelcome
          language={state.language}
          onToggleLanguage={() =>
            setState((p) => ({ ...p, language: p.language === 'en' ? 'hi' : 'en' }))
          }
          onStartOnboarding={() => setOnboardingScreen('wizard')}
          onQuickPreview={handleQuickPreview}
        />
      </>
    );
  }

  if (onboardingScreen === 'wizard') {
    return (
      <>
        {globalVisuals}
        <OnboardingFlow
          initialProfile={state.profile}
          language={state.language}
          customCities={customCities}
          isAuthenticated={Boolean(firebaseUser && !state.demoMode)}
          onRequireAuth={() => setEnteredSession(false)}
          onRequestMissingCity={handleRequestMissingCity}
          onComplete={handleCompleteOnboarding}
          onBackToWelcome={() => setOnboardingScreen('welcome')}
        />
      </>
    );
  }

  const navGroups: {
    group: string;
    items: { id: ActivePage; label: string; icon: React.ReactNode; badge?: number }[];
  }[] = [
    {
      group: 'Discover',
      items: [
        { id: 'home', label: t(state.language, 'navHome'), icon: <Home className="w-4 h-4" /> },
        { id: 'explore', label: t(state.language, 'navExplore'), icon: <Compass className="w-4 h-4" /> },
        { id: 'city', label: 'City Hub', icon: <MapPin className="w-4 h-4" /> },
        { id: 'calendar', label: t(state.language, 'navCalendar'), icon: <Calendar className="w-4 h-4" /> },
        { id: 'compare', label: t(state.language, 'navCompare'), icon: <GitCompare className="w-4 h-4" />, badge: state.compareIds.length || undefined },
        { id: 'resources', label: t(state.language, 'navResources'), icon: <BookOpen className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Social',
      items: [
        { id: 'communities', label: t(state.language, 'navCommunities'), icon: <Users className="w-4 h-4" /> },
        { id: 'organisers', label: t(state.language, 'navOrganisers'), icon: <Building2 className="w-4 h-4" /> },
        { id: 'leaderboard', label: t(state.language, 'navLeaderboard'), icon: <Trophy className="w-4 h-4" /> },
        { id: 'ambassador', label: t(state.language, 'navAmbassador'), icon: <Megaphone className="w-4 h-4" /> },
        { id: 'inbox', label: t(state.language, 'navInbox'), icon: <Inbox className="w-4 h-4" />, badge: unreadMessages || undefined },
      ],
    },
    {
      group: 'Workspace',
      items: [
        { id: 'my-events', label: t(state.language, 'navMyEvents'), icon: <CalendarCheck className="w-4 h-4" /> },
        { id: 'saved', label: t(state.language, 'navSaved'), icon: <Bookmark className="w-4 h-4" /> },
        { id: 'collections', label: t(state.language, 'navCollections'), icon: <FolderKanban className="w-4 h-4" /> },
        { id: 'wallet', label: t(state.language, 'navWallet'), icon: <Wallet className="w-4 h-4" /> },
        { id: 'rewards', label: t(state.language, 'navRewards'), icon: <Gift className="w-4 h-4" /> },
        { id: 'organiser', label: t(state.language, 'navOrganiser'), icon: <Briefcase className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Account & Support',
      items: [
        { id: 'portfolio', label: t(state.language, 'navPortfolio'), icon: <Globe className="w-4 h-4" /> },
        { id: 'profile', label: t(state.language, 'navProfile'), icon: <User className="w-4 h-4" /> },
        { id: 'settings', label: t(state.language, 'navSettings'), icon: <Settings className="w-4 h-4" /> },
        { id: 'help', label: t(state.language, 'navHelp'), icon: <HelpCircle className="w-4 h-4" /> },
        { id: 'feedback', label: 'Feedback', icon: <MessageSquareHeart className="w-4 h-4" /> },
        { id: 'legal', label: 'Privacy Charter', icon: <FileText className="w-4 h-4" /> },
      ],
    },
  ];

  const registeredIds = state.registrations
    .filter((r) => r.status !== 'cancelled')
    .map((r) => r.opportunityId);

  const pageTransitionVariants = (() => {
    if (reducedMotion) {
      return {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };
    }
    switch (settings.animations.pageTransition) {
      case 'fade':
        return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };
      case 'zoom':
        return {
          initial: { opacity: 0, scale: 0.96 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.98 },
        };
      case 'warp':
        return {
          initial: { opacity: 0, y: 14, filter: 'blur(4px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          exit: { opacity: 0, y: -10, filter: 'blur(3px)' },
        };
      case 'slide':
      default:
        return { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 } };
    }
  })();

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {globalVisuals}

      {/* Grouped Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between border-r border-slate-200/90 bg-white/75 p-4 backdrop-blur-xl dark:border-slate-800/90 dark:bg-[#070B14]/80 sticky top-0 h-screen overflow-y-auto">
        <div className="space-y-4">
          <div className="px-1">
            <BrandMark />
          </div>

          <button
            type="button"
            onClick={() => {
              play('modalOpen');
              setCommandPaletteOpen(true);
            }}
            className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-900/10 bg-white/70 px-3 py-2 text-xs text-slate-900/65 hover:border-[#22D3EE] dark:border-white/10 dark:bg-white/5 dark:text-[#94A3B8]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Command className="w-3.5 h-3.5 text-[#22D3EE]" />
              <span>Quick Jump...</span>
            </span>
            <kbd className="rounded border border-slate-300/80 px-1.5 py-0.5 text-[10px] font-mono-tabular dark:border-white/15">
              ⌘K
            </kbd>
          </button>

          <nav className="space-y-4" aria-label="Main navigation">
            {navGroups.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-900/45 dark:text-[#94A3B8]/65">
                  {grp.group}
                </div>
                {grp.items.map((item) => {
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`relative flex w-full min-h-[36px] items-center justify-between gap-2 rounded-xl px-3 text-xs font-semibold transition ${
                        active
                          ? 'bg-slate-900/5 text-[#0F172A] dark:bg-white/10 dark:text-[#F8FAFC]'
                          : 'text-slate-900/70 hover:bg-slate-900/[0.04] dark:text-[#94A3B8] dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="rounded-full bg-[#0EA5E9] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                      {active && (
                        <span className="aurora-cta-bg absolute bottom-0 left-3 right-3 h-0.5 rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => {
              play('modalOpen');
              setCopilotOpen(true);
            }}
            className="aurora-cta-bg flex w-full min-h-[42px] items-center justify-center gap-2 rounded-2xl px-4 text-xs font-semibold text-white shadow-lg shadow-[#0EA5E9]/25 transition hover:brightness-110"
          >
            <Sparkles className="w-4 h-4" />
            <span>Launch {t(state.language, 'copilotLabel')}</span>
          </button>
        </div>

        <div className="space-y-2.5 border-t border-slate-200/90 pt-3 mt-4 dark:border-slate-800/90">
          {/* Session Mode & Auth Control */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-900/[0.03] px-2.5 py-2 text-[11px] dark:border-white/10 dark:bg-white/[0.04]">
            <span className="truncate font-semibold">
              {firebaseUser ? firebaseUser.email : 'Demo Mode Active'}
            </span>
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  void signOut(auth).then(() => {
                    setEnteredSession(false);
                    showToast('Signed out');
                  });
                }}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-2 py-1 font-semibold text-rose-500 hover:bg-rose-500/20"
              >
                <LogOut className="w-3 h-3" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  setEnteredSession(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#22D3EE]/15 px-2 py-1 font-semibold text-[#0891B2] dark:text-[#22D3EE]"
              >
                <LogIn className="w-3 h-3" />
                <span>Sign In</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={(e) => {
                play('tap', { x: e.clientX });
                toggleDaybreakWithReveal({ clientX: e.clientX, clientY: e.clientY });
              }}
              className="min-h-[36px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 text-xs font-semibold text-[#0F172A] dark:border-slate-800/90 dark:bg-white/5 dark:text-[#F8FAFC]"
              aria-label="Toggle Daybreak theme"
            >
              {resolvedTheme !== 'daybreak-light' ? (
                <Sun className="w-3.5 h-3.5 text-[#FACC15]" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span>{resolvedTheme !== 'daybreak-light' ? 'Daybreak' : 'Aurora'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                play('tap');
                setState((p) => ({ ...p, language: p.language === 'en' ? 'hi' : 'en' }));
              }}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200/90 bg-white/80 text-xs font-semibold text-[#0F172A] dark:border-slate-800/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            >
              {state.language.toUpperCase()}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-6">
        <header className="sticky top-0 z-30 flex h-[52px] sm:h-16 items-center justify-between gap-3 border-b border-slate-200/90 bg-[#F8FAFC]/85 px-4 backdrop-blur-xl sm:px-6 dark:border-slate-800/90 dark:bg-[#070B14]/80">
          <div className="md:hidden">
            <BrandMark size={26} />
          </div>
          <div className="hidden md:flex items-center gap-3 text-sm font-semibold text-slate-900/70 dark:text-[#94A3B8] capitalize">
            <span>{activePage.replace('-', ' ')}</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                play('tap', { x: e.clientX });
                toggleDaybreakWithReveal({ clientX: e.clientX, clientY: e.clientY });
              }}
              className="md:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-900/10 dark:border-white/10"
              aria-label="Toggle Daybreak theme"
            >
              {resolvedTheme !== 'daybreak-light' ? (
                <Sun className="w-4 h-4 text-[#FACC15]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Header Daily Streak Flame Counter + Milestones Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  setStreakPopoverOpen((v) => !v);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#F97316]/40 bg-[#F97316]/10 px-2.5 sm:px-3 text-xs font-semibold text-[#EA580C] dark:text-[#FB923C] hover:bg-[#F97316]/20 transition"
                aria-label="Daily streak and milestones"
              >
                <Flame className="w-3.5 h-3.5 fill-current" />
                <span className="font-mono-tabular">{state.profile.streakDays}d</span>
              </button>

              {streakPopoverOpen && (
                <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-slate-200/90 bg-white p-4 text-xs shadow-2xl dark:border-slate-700/90 dark:bg-[#0F172A] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      <Flame className="w-4 h-4 text-[#F97316]" />
                      <span>{state.profile.streakDays}-Day Launch Streak</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStreakPopoverOpen(false)}
                      className="rounded-lg p-1 text-slate-900/50 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/10"
                      aria-label="Close streak popover"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {[
                      { days: 3, bonus: 30 },
                      { days: 7, bonus: 75 },
                      { days: 30, bonus: 200 },
                    ].map((m) => {
                      const done =
                        state.profile.streakDays >= m.days ||
                        (state.profile.streakMilestonesClaimed || []).includes(m.days);
                      return (
                        <div
                          key={m.days}
                          className="flex items-center justify-between rounded-xl bg-slate-900/[0.04] px-2.5 py-1.5 dark:bg-white/[0.05]"
                        >
                          <span className="font-semibold">
                            {m.days}-day milestone
                          </span>
                          <span
                            className={`font-mono-tabular font-bold ${
                              done ? 'text-[#2DD4BF]' : 'text-[#CA8A04] dark:text-[#FACC15]'
                            }`}
                          >
                            {done ? `Claimed +${m.bonus}` : `+${m.bonus} pts`}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={state.profile.lastCheckInDate === new Date().toISOString().slice(0, 10)}
                      onClick={() => handleClaimDailyCheckIn()}
                      className="aurora-cta-bg flex-1 min-h-[34px] rounded-xl px-3 text-[11px] font-semibold text-white disabled:opacity-45"
                    >
                      {state.profile.lastCheckInDate === new Date().toISOString().slice(0, 10)
                        ? 'Checked in today'
                        : 'Check in +15 pts'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('leaderboard')}
                      className="min-h-[34px] rounded-xl border border-slate-900/15 px-3 text-[11px] font-semibold text-[#0F172A] dark:border-white/15 dark:text-[#F8FAFC]"
                    >
                      Tasks
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigateTo('wallet')}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-2.5 sm:px-3 text-xs font-semibold text-[#A16207] dark:text-[#FACC15] hover:bg-[#FACC15]/20 transition"
              aria-label="Open Wallet & Launch Points"
              title="Open Wallet"
            >
              <Coins className="w-3.5 h-3.5" />
              <span className="font-mono-tabular">{state.profile.points} pts</span>
            </button>

            {state.compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  play('modalOpen');
                  setCompareOpen(true);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-2.5 sm:px-3 text-xs font-semibold text-[#0891B2] dark:text-[#22D3EE]"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span className="font-mono-tabular">{state.compareIds.length}/4</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => toggleMute()}
              className="hidden sm:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-900/75 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/10"
              aria-label={settings.sound.muted ? 'Unmute audio' : 'Mute audio'}
              title="Toggle audio (M)"
            >
              {settings.sound.muted ? (
                <VolumeX className="w-4 h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#22D3EE]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                play('modalOpen');
                setInfoModal('safety');
              }}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-[#0D9488] hover:bg-slate-900/5 dark:text-[#2DD4BF] dark:hover:bg-white/10"
              aria-label="Trust and safety"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                play('modalOpen');
                setNotificationsOpen(true);
              }}
              className="relative min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-[#0F172A] hover:bg-slate-900/5 dark:text-[#F8FAFC] dark:hover:bg-white/10"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0EA5E9] px-1 font-mono-tabular text-[10px] font-bold text-white">
                  {unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 sm:px-6">
          <Suspense
            fallback={
              <div className="aurora-shimmer h-64 rounded-3xl border border-slate-200/80 dark:border-white/10" />
            }
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                variants={pageTransitionVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{
                  duration: reducedMotion ? 0.01 : 0.18 / Math.max(0.5, settings.animations.speed),
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {activePage === 'home' && (
                  <FeedView
                    profile={state.profile}
                    matches={allMatches}
                    savedIds={state.savedIds}
                    registeredIds={registeredIds}
                    compareIds={state.compareIds}
                    collectionBoards={state.collectionBoards}
                    dailyChallenges={state.dailyChallenges || []}
                    deadlineReminders={state.deadlineReminders || {}}
                    currency={state.currency || 'INR'}
                    language={state.language}
                    reducedMotion={reducedMotion}
                    onSelectOpportunity={handleOpenOpportunity}
                    onToggleSave={handleToggleSave}
                    onToggleCompare={handleToggleCompare}
                    onSetDeadlineReminder={handleSetDeadlineReminder}
                    onAddToBoard={handleAddToBoard}
                    onDismiss={handleDismiss}
                    onSurpriseMe={handleSurpriseMe}
                    onOpenHowItWorks={() => setInfoModal('how')}
                    onOpenExplore={() => navigateTo('explore')}
                    onOpenPerks={() => setPerksOpen(true)}
                    onOpenCalendar={() => navigateTo('calendar')}
                    onClaimDailyCheckIn={handleClaimDailyCheckIn}
                    onClaimDailyChallenge={handleClaimDailyChallenge}
                    onOpenLeaderboard={() => navigateTo('leaderboard')}
                    onRedeemPerk={handleRedeemPerk}
                    onCopyReferralLink={handleReferralCopied}
                    onSimulateFriendJoin={() => handleFriendJoinedReferral()}
                    onOpenPortfolio={() => navigateTo('portfolio')}
                    onOpenCityPage={handleOpenCityPage}
                    onReportListing={(opp) => handleOpenOpportunity(opp.id)}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'explore' && (
                  <ExploreView
                    matches={allMatches}
                    defaultCity={state.profile.city}
                    customCities={customCities}
                    isAuthenticated={Boolean(firebaseUser && !state.demoMode)}
                    onRequireAuth={() => setEnteredSession(false)}
                    onRequestMissingCity={handleRequestMissingCity}
                    onOpenCityPage={handleOpenCityPage}
                    onReportListing={(opp) => handleOpenOpportunity(opp.id)}
                    savedIds={state.savedIds}
                    registeredIds={registeredIds}
                    compareIds={state.compareIds}
                    filterPresets={state.filterPresets}
                    collectionBoards={state.collectionBoards}
                    deadlineReminders={state.deadlineReminders || {}}
                    currency={state.currency || 'INR'}
                    language={state.language}
                    reducedMotion={reducedMotion}
                    onSelectOpportunity={handleOpenOpportunity}
                    onToggleSave={handleToggleSave}
                    onToggleCompare={handleToggleCompare}
                    onSetDeadlineReminder={handleSetDeadlineReminder}
                    onAddToBoard={handleAddToBoard}
                    onSavePreset={(preset: SavedFilterPreset) => {
                      setState((prev) => ({
                        ...prev,
                        filterPresets: [preset, ...prev.filterPresets],
                      }));
                      showToast(`Saved filter preset "${preset.name}"`);
                    }}
                    onDeletePreset={(id) =>
                      setState((prev) => ({
                        ...prev,
                        filterPresets: prev.filterPresets.filter((p) => p.id !== id),
                      }))
                    }
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'city' && (
                  <CityPage
                    cityName={selectedCityHub?.cityName || state.profile.city || 'Bengaluru'}
                    stateName={selectedCityHub?.stateName || state.profile.state}
                    customCities={customCities}
                    matches={allMatchesUnfiltered}
                    loadingOpportunities={loadingOpportunities}
                    savedIds={state.savedIds}
                    registeredIds={registeredIds}
                    compareIds={state.compareIds}
                    collectionBoards={state.collectionBoards}
                    deadlineReminders={state.deadlineReminders || {}}
                    language={state.language}
                    currency={state.currency || 'INR'}
                    reducedMotion={reducedMotion}
                    isAlertSubscribed={cityAlerts.some(
                      (a) =>
                        a.city.toLowerCase() ===
                        (selectedCityHub?.cityName || state.profile.city || 'Bengaluru').toLowerCase()
                    )}
                    isAuthenticated={Boolean(firebaseUser && !state.demoMode)}
                    onSelectCity={(cityName, st) => setSelectedCityHub({ cityName, stateName: st })}
                    onToggleCityAlert={handleToggleCityAlert}
                    onRequestMissingCity={handleRequestMissingCity}
                    onSelectOpportunity={handleOpenOpportunity}
                    onToggleSave={handleToggleSave}
                    onToggleCompare={handleToggleCompare}
                    onSetDeadlineReminder={handleSetDeadlineReminder}
                    onAddToBoard={handleAddToBoard}
                    onReportListing={(opp) => handleOpenOpportunity(opp.id)}
                    onToast={(msg) => showToast(msg)}
                    onRequireAuth={() => setEnteredSession(false)}
                    onExploreAll={() => navigateTo('explore')}
                  />
                )}

                {activePage === 'saved' && (
                  <SavedView
                    allMatches={allMatchesUnfiltered}
                    savedIds={state.savedIds}
                    savedCollections={state.savedCollections}
                    recentlyViewedIds={state.recentlyViewedIds}
                    compareIds={state.compareIds}
                    registrations={state.registrations}
                    deadlineReminders={state.deadlineReminders || {}}
                    currency={state.currency || 'INR'}
                    language={state.language}
                    reducedMotion={reducedMotion}
                    onSelectOpportunity={handleOpenOpportunity}
                    onToggleSave={handleToggleSave}
                    onAssignCollection={handleAssignCollection}
                    onToggleCompare={handleToggleCompare}
                    onSetDeadlineReminder={handleSetDeadlineReminder}
                    onOpenCompareModal={() => setCompareOpen(true)}
                  />
                )}

                {activePage === 'profile' && (
                  <ProfileView
                    profile={state.profile}
                    allMatches={allMatches}
                    registrations={state.registrations}
                    savedCount={state.savedIds.length}
                    language={state.language}
                    accessibility={state.accessibility}
                    onUpdateProfile={handleUpdateProfileWithBonus}
                    onChangeLanguage={(lang) => setState((p) => ({ ...p, language: lang }))}
                    onUpdateAccessibility={(acc) =>
                      setState((p) => ({
                        ...p,
                        accessibility: acc,
                        settings: { ...p.settings, accessibility: acc },
                      }))
                    }
                    onSelectOpportunity={handleOpenOpportunity}
                    onOpenSafetySheet={() => setInfoModal('safety')}
                    onOpenOrganiserStudio={() => navigateTo('organiser')}
                    onOpenPortfolio={() => navigateTo('portfolio')}
                    onOpenPerks={() => setPerksOpen(true)}
                    onRerunOnboarding={() => setOnboardingScreen('wizard')}
                    onReferralCopied={handleReferralCopied}
                    onSimulateFriendJoin={() => handleFriendJoinedReferral()}
                    onToast={(msg) => showToast(msg)}
                    customCities={customCities}
                    onRequestMissingCity={handleRequestMissingCity}
                    isAuthenticated={Boolean(firebaseUser && !state.demoMode)}
                    onRequireAuth={() => setEnteredSession(false)}
                  />
                )}

                {activePage === 'portfolio' && (
                  <PortfolioPage
                    profile={state.profile}
                    allMatches={allMatchesUnfiltered}
                    registrations={state.registrations}
                    reducedMotion={reducedMotion}
                    isSharedView={Boolean(sharedPortfolioUser)}
                    onExitSharedView={() => {
                      setSharedPortfolioUser(null);
                      navigateTo('home');
                    }}
                    onOpenCertificate={(reg) => setSelectedCertificateReg(reg)}
                    onSelectOpportunity={handleOpenOpportunity}
                    onOpenMyEvents={() => navigateTo('my-events')}
                    onOpenProfileSettings={() => navigateTo('profile')}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'organiser' && (
                  <OrganiserView
                    opportunities={
                      organiserOpportunities.length > 0
                        ? organiserOpportunities
                        : state.customOpportunities
                    }
                    registrations={state.registrations}
                    language={state.language}
                    proUnlocked={Boolean(state.organiserProUnlocked)}
                    organiserPlanTier={state.organiserPlanTier || 'free'}
                    currency={state.currency || 'INR'}
                    commissionPct={(state.economyConfig || DEFAULT_ECONOMY_CONFIG).platformCommissionPct}
                    organiserInvoices={adminDemoData ? DEMO_ORGANISER_INVOICES : (state.organiserInvoices || [])}
                    applicants={adminDemoData ? DEMO_ORGANISER_APPLICANTS : (state.organiserApplicants || [])}
                    savedCount={state.savedIds.length}
                    authUserUid={firebaseUser?.uid || null}
                    customCities={customCities}
                    isAuthenticated={Boolean(firebaseUser && !state.demoMode)}
                    onRequireAuth={() => setEnteredSession(false)}
                    onRequestMissingCity={handleRequestMissingCity}
                    demoData={adminDemoData}
                    onUnlockPro={handleUnlockOrganiserPro}
                    onUpgradePlan={handleUpgradeOrganiserPlan}
                    onChangeCurrency={handleChangeCurrency}
                    onUpdateApplicantStatus={handleUpdateApplicantStatus}
                    onCheckInApplicant={handleCheckInApplicant}
                    onCreateOpportunity={handleCreateOpportunity}
                    onVerifyCustomOrganiser={handleVerifyCustomOrganiser}
                    onSelectOpportunity={handleOpenOpportunity}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'wallet' && (
                  <WalletPage
                    profile={state.profile}
                    currency={state.currency || 'INR'}
                    economyConfig={state.economyConfig || DEFAULT_ECONOMY_CONFIG}
                    transactions={state.walletTransactions || []}
                    withdrawalRequests={state.withdrawalRequests || []}
                    hasDeviceWarning={(state.flaggedActivities || []).some(
                      (f) => f.status === 'open' && f.deviceId === (state.profile.deviceId || getOrCreateDeviceId())
                    )}
                    demoMode={Boolean(state.demoMode || !firebaseUser)}
                    reducedMotion={reducedMotion}
                    onChangeCurrency={handleChangeCurrency}
                    onOpenRewardsStore={() => navigateTo('rewards')}
                    onOpenLeaderboard={() => navigateTo('leaderboard')}
                    onOpenMyEvents={() => navigateTo('my-events')}
                    onOpenProfile={() => navigateTo('profile')}
                    onClaimDailyCheckIn={handleClaimDailyCheckIn}
                    onCopyReferralLink={handleReferralCopied}
                    onSimulateFriendJoin={() => handleFriendJoinedReferral()}
                    onCompleteReferralFirstOpp={handleCompleteReferralFirstOpp}
                    onRequestWithdrawal={handleRequestWithdrawal}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'rewards' && (
                  <RewardsStorePage
                    profile={state.profile}
                    currency={state.currency || 'INR'}
                    redeemedRewardIds={state.redeemedRewardIds || []}
                    redeemedCoupons={state.redeemedCoupons || []}
                    reducedMotion={reducedMotion}
                    onRedeemReward={handleRedeemReward}
                    onApplyUnlockedReward={handleApplyUnlockedReward}
                    onOpenWallet={() => navigateTo('wallet')}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'ambassador' && (
                  <AmbassadorPage
                    profile={state.profile}
                    application={state.ambassadorApplication || INITIAL_AMBASSADOR_APPLICATION}
                    reducedMotion={reducedMotion}
                    customCities={customCities}
                    isAuthenticated={Boolean(firebaseUser && !state.demoMode)}
                    onRequireAuth={() => setEnteredSession(false)}
                    onRequestMissingCity={handleRequestMissingCity}
                    onSubmitApplication={handleSubmitAmbassador}
                    onCopyReferralLink={handleReferralCopied}
                  />
                )}

                {activePage === 'calendar' && (
                  <CalendarPage
                    matches={allMatchesUnfiltered}
                    savedIds={state.savedIds}
                    registrations={state.registrations}
                    calendarReminders={state.calendarReminders}
                    onSetReminder={(oppId, dateISO) => {
                      setState((prev) => ({
                        ...prev,
                        calendarReminders: { ...prev.calendarReminders, [oppId]: dateISO },
                      }));
                      showToast('Calendar reminder date updated');
                    }}
                    onSelectOpportunity={handleOpenOpportunity}
                  />
                )}

                {activePage === 'my-events' && (
                  <MyEventsPage
                    allMatches={allMatchesUnfiltered}
                    registrations={state.registrations}
                    savedIds={state.savedIds}
                    onSelectOpportunity={handleOpenOpportunity}
                    onCancelRegistration={handleCancelRegistration}
                    onCompleteOpportunity={handleCompleteRegistration}
                    onOpenCertificate={(reg) => setSelectedCertificateReg(reg)}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'collections' && (
                  <CollectionsPage
                    boards={state.collectionBoards}
                    allMatches={allMatchesUnfiltered}
                    savedIds={state.savedIds}
                    onCreateBoard={handleCreateBoard}
                    onDeleteBoard={handleDeleteBoard}
                    onAddToBoard={handleAddToBoard}
                    onRemoveFromBoard={handleRemoveFromBoard}
                    onSelectOpportunity={handleOpenOpportunity}
                  />
                )}

                {activePage === 'communities' && (
                  <CommunitiesPage
                    communities={state.communities}
                    userName={state.profile.name}
                    onToggleJoin={(gid) =>
                      setState((prev) => ({
                        ...prev,
                        communities: prev.communities.map((c) =>
                          c.id === gid
                            ? {
                                ...c,
                                joined: !c.joined,
                                memberCount: c.joined ? c.memberCount - 1 : c.memberCount + 1,
                              }
                            : c
                        ),
                      }))
                    }
                    onAddPost={(gid, content) =>
                      setState((prev) => ({
                        ...prev,
                        communities: prev.communities.map((c) =>
                          c.id === gid
                            ? {
                                ...c,
                                posts: [
                                  {
                                    id: `post-${Date.now()}`,
                                    author: prev.profile.name,
                                    role: `${prev.profile.city} Member`,
                                    content,
                                    timestampLabel: 'Just now',
                                    likes: 1,
                                    liked: true,
                                  },
                                  ...c.posts,
                                ],
                              }
                            : c
                        ),
                      }))
                    }
                    onToggleLikePost={(gid, pid) =>
                      setState((prev) => ({
                        ...prev,
                        communities: prev.communities.map((c) =>
                          c.id === gid
                            ? {
                                ...c,
                                posts: c.posts.map((po) =>
                                  po.id === pid
                                    ? {
                                        ...po,
                                        liked: !po.liked,
                                        likes: po.liked ? po.likes - 1 : po.likes + 1,
                                      }
                                    : po
                                ),
                              }
                            : c
                        ),
                      }))
                    }
                  />
                )}

                {activePage === 'organisers' && (
                  <OrganisersDirectoryPage
                    opportunities={allOpportunities}
                    followedOrganiserIds={state.followedOrganiserIds}
                    onToggleFollow={(oid) =>
                      setState((prev) => {
                        const exists = prev.followedOrganiserIds.includes(oid);
                        return {
                          ...prev,
                          followedOrganiserIds: exists
                            ? prev.followedOrganiserIds.filter((x) => x !== oid)
                            : [...prev.followedOrganiserIds, oid],
                        };
                      })
                    }
                    onMessageOrganiser={(org, oppTitle) => handleOpenInboxForOrganiser(org, oppTitle)}
                    onSelectOpportunity={handleOpenOpportunity}
                  />
                )}

                {activePage === 'leaderboard' && (
                  <LeaderboardPage
                    profile={state.profile}
                    challenges={state.challenges}
                    dailyChallenges={state.dailyChallenges || []}
                    demoData={adminDemoData}
                    onClaimChallenge={handleClaimChallenge}
                    onClaimDailyChallenge={handleClaimDailyChallenge}
                    onUpdateCollege={(college) => {
                      setState((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, college },
                      }));
                      showToast(`Updated college to ${college}`);
                    }}
                    onClaimDailyCheckIn={handleClaimDailyCheckIn}
                  />
                )}

                {activePage === 'inbox' && (
                  <InboxPage
                    threads={state.inboxThreads}
                    onSendMessage={handleSendMessage}
                    onMarkThreadRead={(tid) =>
                      setState((prev) => ({
                        ...prev,
                        inboxThreads: prev.inboxThreads.map((th) =>
                          th.id === tid ? { ...th, unreadCount: 0 } : th
                        ),
                      }))
                    }
                  />
                )}

                {activePage === 'compare' && (
                  <ComparePage
                    allMatches={allMatchesUnfiltered}
                    compareIds={state.compareIds}
                    onToggleCompare={handleToggleCompare}
                    onClearCompare={() => setState((prev) => ({ ...prev, compareIds: [] }))}
                    onSelectOpportunity={handleOpenOpportunity}
                  />
                )}

                {activePage === 'resources' && (
                  <ResourcesPage
                    profile={state.profile}
                    allMatches={allMatches}
                    onAddSkill={(sk) => {
                      setState((prev) => {
                        if (
                          prev.profile.skills.some(
                            (s) => s.toLowerCase() === sk.toLowerCase()
                          )
                        ) {
                          return prev;
                        }
                        return {
                          ...prev,
                          profile: {
                            ...prev.profile,
                            skills: [...prev.profile.skills, sk],
                            skillProficiency: { ...prev.profile.skillProficiency, [sk]: 65 },
                          },
                        };
                      });
                      showToast(`Added ${sk} to your skills!`);
                    }}
                  />
                )}

                {activePage === 'settings' && (
                  <SettingsView
                    profile={state.profile}
                    onUpdateProfile={(next) => setState((p) => ({ ...p, profile: next }))}
                    onChangeLanguage={(lang) => setState((p) => ({ ...p, language: lang }))}
                    onExportUserData={handleExportUserData}
                    onClearHistory={handleClearHistory}
                    onDeleteAccount={handleDeleteAccount}
                    onOpenWhatsNew={() => setState((p) => ({ ...p, whatsNewDismissed: false }))}
                    onOpenShortcuts={() => setShortcutsOpen(true)}
                    onSoundCustomized={() =>
                      setState((prev) => ({
                        ...prev,
                        challenges: prev.challenges.map((c) =>
                          c.id === 'chal-sound' ? { ...c, progress: 1 } : c
                        ),
                      }))
                    }
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'help' && (
                  <HelpCenterPage
                    onGoFeedback={() => navigateTo('feedback')}
                    onOpenShortcuts={() => setShortcutsOpen(true)}
                  />
                )}

                {activePage === 'feedback' && (
                  <FeedbackPage
                    submissions={state.feedbackSubmissions}
                    onSubmitFeedback={(fb: FeedbackSubmission) => {
                      setState((prev) => ({
                        ...prev,
                        feedbackSubmissions: [fb, ...prev.feedbackSubmissions],
                      }));
                      if (firebaseUser && !state.demoMode) {
                        const saveFb = () => {
                          void submitFeedbackToFirestore(firebaseUser.uid, fb).catch(() => {
                            showToast('Failed to send feedback to Firestore.', {
                              retryLabel: 'Retry',
                              onRetry: saveFb,
                            });
                          });
                        };
                        saveFb();
                      }
                      showToast('Thank you for your feedback!');
                    }}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'legal' && (
                  <LegalPage
                    initialTab={legalTab}
                    onSubmitAbuseReport={handleSubmitAbuseReport}
                    onToast={(msg) => showToast(msg)}
                  />
                )}

                {activePage === 'admin' && (
                  <AdminPortalPage
                    profile={state.profile}
                    authUserUid={firebaseUser?.uid || null}
                    authUserEmail={firebaseUser?.email || null}
                    isDemoMode={Boolean(state.demoMode || !firebaseUser)}
                    opportunities={adminOpportunities}
                    adminRevenue={adminDemoData ? DEMO_ADMIN_REVENUE : (state.adminRevenue || EMPTY_ADMIN_REVENUE)}
                    realStats={realAdminStats}
                    customCities={customCities}
                    cityRequests={cityRequests}
                    economyConfig={state.economyConfig || DEFAULT_ECONOMY_CONFIG}
                    withdrawalRequests={adminDemoData ? DEMO_WITHDRAWAL_REQUESTS : (state.withdrawalRequests || [])}
                    flaggedActivities={adminDemoData ? DEMO_FLAGGED_ACTIVITY : (state.flaggedActivities || [])}
                    abuseReports={state.abuseReports || []}
                    currency={state.currency || 'INR'}
                    demoData={adminDemoData}
                    onToggleDemoData={setAdminDemoData}
                    onChangeCurrency={handleChangeCurrency}
                    onUpdateAdminPlan={handleUpdateAdminPlan}
                    onUpdateAdminPromotion={handleUpdateAdminPromotion}
                    onModeratePayout={handleModeratePayout}
                    onUpdateEconomyConfig={handleUpdateEconomyConfig}
                    onModerateWithdrawal={handleModerateWithdrawal}
                    onModerateFlagged={handleModerateFlagged}
                    onResolveAbuseReport={(reportId) => {
                      setState((prev) => ({
                        ...prev,
                        abuseReports: (prev.abuseReports || []).map((r) =>
                          r.id === reportId ? { ...r, status: 'reviewed' } : r
                        ),
                      }));
                      if (firebaseUser && state.profile.role === 'admin' && !state.demoMode) {
                        void updateReportStatusInFirestore(reportId, 'reviewed').catch(() => undefined);
                        void fetchRealAdminStats().then(setRealAdminStats).catch(() => undefined);
                      }
                    }}
                    onUpdateOpportunityStatus={handleUpdateOpportunityStatus}
                    onCreateAdminListing={handleCreateAdminListing}
                    onEditOpportunity={handleEditOpportunity}
                    onDeleteOpportunity={handleDeleteOpportunity}
                    onModerateCityRequest={handleModerateCityRequest}
                    onCitiesImported={() => {
                      void fetchCitiesFromFirestore().then(setCustomCities).catch(() => undefined);
                      void fetchRealAdminStats().then(setRealAdminStats).catch(() => undefined);
                    }}
                    onVerifyOrganiser={() => {
                      showToast('Organiser verification badge granted!');
                    }}
                    onBroadcastAnnouncement={(title, body) => {
                      setState((prev) => ({
                        ...prev,
                        notifications: [
                          {
                            id: `notif-${Date.now()}`,
                            type: 'match',
                            title,
                            body,
                            timestampISO: new Date().toISOString(),
                            read: false,
                          },
                          ...prev.notifications,
                        ],
                      }));
                    }}
                    onAdminUpdateOwnPoints={(nextPoints) =>
                      setState((prev) => ({
                        ...prev,
                        profile: {
                          ...prev.profile,
                          points: nextPoints,
                          rank: getUserRank(nextPoints),
                        },
                      }))
                    }
                    onToast={showToast}
                    onExit={() => navigateTo('home')}
                  />
                )}
                {activePage === 'not-found' && (
                  <NotFoundPage onBackHome={() => navigateTo('home')} />
                )}
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </main>

        <footer className="mx-auto w-full max-w-6xl px-4 py-8 border-t border-slate-200/80 dark:border-slate-800/80 mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-[#94A3B8]">
          <BrandMark size={26} subtitle="Discover. Connect. Build. Launch." />
          <div className="flex flex-wrap items-center justify-center gap-3.5 text-xs">
            <button type="button" onClick={() => openLegalSection('privacy')} className="hover:text-slate-900 dark:hover:text-white transition">
              Privacy
            </button>
            <button type="button" onClick={() => openLegalSection('terms')} className="hover:text-slate-900 dark:hover:text-white transition">
              Terms
            </button>
            <button type="button" onClick={() => openLegalSection('refund')} className="hover:text-slate-900 dark:hover:text-white transition">
              Refund &amp; Payouts
            </button>
            <button type="button" onClick={() => openLegalSection('cookies')} className="hover:text-slate-900 dark:hover:text-white transition">
              Cookies
            </button>
            <button type="button" onClick={() => openLegalSection('contact')} className="hover:text-slate-900 dark:hover:text-white transition">
              Contact
            </button>
            <button type="button" onClick={() => openLegalSection('report')} className="hover:text-rose-400 transition">
              Report Abuse
            </button>
            <button type="button" onClick={() => navigateTo('help')} className="hover:text-slate-900 dark:hover:text-white transition">
              Help
            </button>
            <button
              type="button"
              onClick={() => {
                play('rocketLaunch');
                setSplashActive(true);
              }}
              className="hover:text-[#38BDF8] transition inline-flex items-center gap-1"
            >
              <span>Liftoff</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="hover:text-cyan-400 font-semibold transition inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400"
            >
              <span>Admin Portal</span>
            </button>
            <span className="font-mono-tabular font-medium">Launchpad 3.0</span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Tab Bar with More Pages Drawer */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 items-center h-16 pb-safe border-t border-slate-200/90 bg-[#F8FAFC]/95 backdrop-blur-xl dark:border-slate-800/90 dark:bg-[#070B14]/95"
      >
        {(
          [
            { id: 'home', label: t(state.language, 'navHome'), icon: <Home className="w-5 h-5" /> },
            { id: 'explore', label: t(state.language, 'navExplore'), icon: <Compass className="w-5 h-5" /> },
          ] as const
        ).map((tab) => {
          const active = activePage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTo(tab.id)}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                active ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-slate-900/60 dark:text-[#94A3B8]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {active && <span className="aurora-cta-bg absolute bottom-1 h-0.5 w-6 rounded-full" />}
            </button>
          );
        })}

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              play('modalOpen');
              setCopilotOpen(true);
            }}
            aria-label="Open Launch Copilot"
            className="aurora-cta-bg -mt-5 flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg shadow-[#0EA5E9]/30 ring-4 ring-[#F8FAFC] dark:ring-[#070B14]"
          >
            <Sparkles className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('my-events')}
          className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            activePage === 'my-events'
              ? 'text-[#0284C7] dark:text-[#38BDF8]'
              : 'text-slate-900/60 dark:text-[#94A3B8]'
          }`}
        >
          <CalendarCheck className="w-5 h-5" />
          <span>{t(state.language, 'navMyEvents')}</span>
          {activePage === 'my-events' && (
            <span className="aurora-cta-bg absolute bottom-1 h-0.5 w-6 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            play('tap');
            setMobileMoreOpen(true);
          }}
          className="relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-900/60 dark:text-[#94A3B8]"
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[78vh] overflow-y-auto rounded-t-3xl border-t border-slate-900/15 bg-[#F8FAFC] p-5 dark:border-slate-700/90 dark:bg-[#070B14] space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-bold">All Workspaces</span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="rounded-full p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {navGroups.flatMap((g) => g.items).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold text-left ${
                    activePage === item.id
                      ? 'aurora-cta-bg border-transparent text-white'
                      : 'border-slate-200/80 dark:border-white/10'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals & Drawers */}
      <AnimatePresence>
        {selectedMatch && (
          <OpportunityDetailsModal
            match={selectedMatch}
            allMatches={allMatchesUnfiltered}
            profile={state.profile}
            isSaved={state.savedIds.includes(selectedMatch.opportunity.id)}
            isRegistered={registeredIds.includes(selectedMatch.opportunity.id)}
            isCompared={state.compareIds.includes(selectedMatch.opportunity.id)}
            isReported={state.reportedIds.includes(selectedMatch.opportunity.id)}
            registrationRecord={state.registrations.find(
              (r) => r.opportunityId === selectedMatch.opportunity.id && r.status !== 'cancelled'
            )}
            mentorBookings={state.mentorBookings || []}
            deadlineReminder={(state.deadlineReminders || {})[selectedMatch.opportunity.id]}
            currency={state.currency || 'INR'}
            language={state.language}
            reducedMotion={reducedMotion}
            onClose={() => setSelectedOpportunityId(null)}
            onSelectOpportunity={handleOpenOpportunity}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onSetDeadlineReminder={handleSetDeadlineReminder}
            onRegister={handleRegister}
            onBookMentorSession={handleBookMentorSession}
            onRescheduleMentorBooking={handleRescheduleMentorBooking}
            onReportListing={handleReportListing}
            onAskOrganiser={(opp, q) => handleOpenInboxForOrganiser(opp.organiser, opp.title, q)}
            onShareSuccess={() => handleShareSuccess(selectedMatch.opportunity.id)}
            onToast={(msg) => showToast(msg)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedCertificateReg && (
          <CertificateModal
            registration={selectedCertificateReg}
            opportunity={allOpportunities.find(
              (o) => o.id === selectedCertificateReg.opportunityId
            )}
            profile={state.profile}
            reducedMotion={reducedMotion}
            onClose={() => setSelectedCertificateReg(null)}
            onToast={(msg) => showToast(msg)}
          />
        )}
      </AnimatePresence>

      <PerksModal
        open={perksOpen}
        profile={state.profile}
        language={state.language}
        onClose={() => setPerksOpen(false)}
        onRedeemPerk={handleRedeemPerk}
        onClaimDailyCheckIn={handleClaimDailyCheckIn}
      />

      <CopilotDrawer
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        profile={state.profile}
        allMatches={allMatches}
        language={state.language}
        onSelectOpportunity={handleOpenOpportunity}
      />

      <NotificationsModal
        open={notificationsOpen}
        notifications={state.notifications}
        language={state.language}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={() => {
          const unreadIds = state.notifications.filter((n) => !n.read).map((n) => n.id);
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }));
          if (firebaseUser && !state.demoMode && unreadIds.length > 0) {
            void markAllUserNotificationsReadInFirestore(firebaseUser.uid, unreadIds).catch(() => undefined);
          }
        }}
        onSelectOpportunity={handleOpenOpportunity}
      />

      <CompareModal
        open={compareOpen}
        items={compareMatches}
        onClose={() => setCompareOpen(false)}
        onRemoveCompare={(id) =>
          setState((prev) => ({
            ...prev,
            compareIds: prev.compareIds.filter((x) => x !== id),
          }))
        }
        onSelectOpportunity={handleOpenOpportunity}
      />

      <CommandPalette
        open={commandPaletteOpen}
        matches={allMatchesUnfiltered}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigate={navigateTo}
        onSelectOpportunity={handleOpenOpportunity}
        onOpenCopilot={() => setCopilotOpen(true)}
      />

      <WhatsNewModal
        open={!state.whatsNewDismissed}
        onDismiss={() => setState((prev) => ({ ...prev, whatsNewDismissed: true }))}
        onOpenSettings={() => navigateTo('settings')}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <InfoModal
        mode={infoModal}
        language={state.language}
        onClose={() => setInfoModal(null)}
      />

      <OfflineBanner />

      <CookieConsentBanner
        accepted={Boolean(state.cookieConsentAccepted)}
        onAccept={() => setState((prev) => ({ ...prev, cookieConsentAccepted: true }))}
        onOpenCookiePolicy={() => openLegalSection('cookies')}
      />

      <FloatingFeedbackAndPWABar onOpenFeedback={() => navigateTo('feedback')} />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-32 right-4 z-50 flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-[#0F172A] px-4 py-3 text-xs font-semibold text-white shadow-xl md:bottom-16 dark:border-slate-700/90 dark:bg-[#0F172A]"
        >
          <Award className="w-3.5 h-3.5 shrink-0 text-[#22D3EE]" />
          <span>{toast.message}</span>
          {toast.undoId && (
            <button
              type="button"
              onClick={() => handleUndoDismiss(toast.undoId!)}
              className="text-[#2DD4BF] underline"
            >
              Undo
            </button>
          )}
          {toast.onRetry && (
            <button
              type="button"
              onClick={() => {
                const retryFn = toast.onRetry;
                setToast(null);
                retryFn?.();
              }}
              className="rounded-lg bg-[#22D3EE]/20 px-2.5 py-1 font-bold text-[#22D3EE] hover:bg-[#22D3EE]/30 transition"
            >
              {toast.retryLabel || 'Retry'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<AppState>(() => storageRepository.loadState());

  // Persist every state change to localStorage
  useEffect(() => {
    storageRepository.saveState(state);
  }, [state]);

  const handleChangeSettings = useCallback<React.Dispatch<React.SetStateAction<AllSettings>>>(
    (updater) => {
      setState((prev) => {
        const nextSettings =
          typeof updater === 'function' ? updater(prev.settings) : updater;
        return {
          ...prev,
          settings: nextSettings,
          accessibility: nextSettings.accessibility,
          theme: nextSettings.appearance.theme === 'daybreak-light' ? 'light' : 'dark',
        };
      });
    },
    []
  );

  // Guard against uninitialized fields
  const safeState = state || DEFAULT_APP_STATE;

  return (
    <ErrorBoundary onResetState={() => setState(storageRepository.resetState())}>
      <SettingsProvider
        settings={safeState.settings}
        language={safeState.language}
        onChangeSettings={handleChangeSettings}
      >
        <AppShell state={safeState} setState={setState} />
      </SettingsProvider>
    </ErrorBoundary>
  );
}
