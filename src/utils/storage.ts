import {
  AllSettings,
  AppState,
  NotificationItem,
  UserProfile,
} from '../types/launchpad';
import {
  DEFAULT_ECONOMY_CONFIG,
  INITIAL_ADMIN_REVENUE,
  INITIAL_AMBASSADOR_APPLICATION,
  INITIAL_FLAGGED_ACTIVITY,
  INITIAL_MENTOR_BOOKINGS,
  INITIAL_ORGANISER_INVOICES,
  INITIAL_WALLET_TRANSACTIONS,
  INITIAL_WITHDRAWAL_REQUESTS,
} from '../data/earningData';
import { getOrCreateDeviceId } from './security';
import {
  getDailyChallengesForDate,
  INITIAL_CHALLENGES,
  INITIAL_COLLECTION_BOARDS,
  INITIAL_COMMUNITIES,
  INITIAL_INBOX_THREADS,
  INITIAL_ORGANISER_APPLICANTS,
} from '../data/socialData';

const STORAGE_KEY = 'launchpad_state_v2';
const LEGACY_STORAGE_KEY = 'launchpad_state_v1';

export const DEFAULT_SETTINGS: AllSettings = {
  appearance: {
    theme: 'midnight-aurora',
    accentColor: '#7C3AED',
    intensity: 'refined',
    cardStyle: 'glass',
    roundness: 18,
    cornerRoundness: 'default',
    fontChoice: 'Outfit',
    density: 'comfortable',
    showStars: true,
    showAurora: true,
    showGrain: true,
    showParallax: true,
    rocketCursorTrail: false,
  },
  sound: {
    masterVolume: 0.4,
    muted: false,
    pack: 'crystal',
    uiClicks: true,
    successChimes: true,
    notificationSounds: true,
    ambientMusic: false,
    ambientVolume: 0.25,
    rocketLaunchSound: true,
    haptics: true,
    reduceSounds: false,
    timeOfDayTone: true,
    reverbAmount: 0.32,
    keyShift: 0,
    pitchVariation: 12,
    brightness: 1.0,
  },
  animations: {
    motionLevel: 'full',
    speed: 1.0,
    confetti: true,
    pageTransition: 'slide',
    cardHover: 'lift',
  },
  notificationPrefs: {
    newMatches: true,
    closingSoon: true,
    eventReminders: true,
    organiserMessages: true,
    weeklyDigest: false,
    quietHoursEnabled: false,
    quietStart: '22:00',
    quietEnd: '08:00',
    reminderLeadTime: '1d',
  },
  discovery: {
    radiusKm: 40,
    difficulty: 'any',
    preferredDays: 'any',
    preferredTime: 'any',
    listingLanguage: 'all',
  },
  region: {
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    distanceUnit: 'km',
  },
  accessibility: {
    textSize: 'normal',
    textScalePx: 16,
    reducedMotion: false,
    highContrast: false,
    dyslexiaFont: false,
    largerTapTargets: false,
    screenReaderHints: true,
    colorBlindPalette: false,
    focusStyle: 'glow',
  },
};

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Aarav',
  username: 'aarav_launches',
  email: 'aarav.creator@example.com',
  phone: '+91 98765 43210',
  city: 'Bengaluru',
  bio: 'Building privacy-first products, exploring design systems, and joining weekend civic hackathons.',
  avatarId: 'rocket',
  bannerGradient: 'linear-gradient(120deg, #4F46E5 0%, #7C3AED 45%, #EC4899 100%)',
  socialLinks: {
    github: 'https://github.com/aarav-builds',
    linkedin: 'https://linkedin.com/in/aarav-builds',
    portfolio: 'https://aarav.design',
  },
  interests: ['Tech', 'Design', 'Entrepreneurship'],
  interestStrength: {
    Tech: 95,
    Design: 88,
    Entrepreneurship: 76,
  },
  skills: ['React', 'Figma', 'TypeScript', 'UI/UX Design'],
  skillProficiency: {
    React: 85,
    Figma: 90,
    TypeScript: 80,
    'UI/UX Design': 82,
  },
  preferences: {
    eventTypes: ['hackathon', 'workshop', 'meetup'],
    mode: 'both',
    cost: 'any',
  },
  privacy: {
    hideEmail: true,
    hidePhone: true,
    anonymousBrowsing: true,
    profileVisibility: 'organisers-only',
    defaultShareEmail: false,
    defaultSharePhone: false,
    defaultShareSkills: true,
  },
  points: 275,
  pendingPoints: 100,
  withdrawnPoints: 0,
  dailyEarnedPts: 25,
  monthlyEarnedPts: 275,
  lastAccrualDate: new Date().toISOString().slice(0, 10),
  lastAccrualMonth: new Date().toISOString().slice(0, 7),
  profileBonusClaimed: true,
  referralClaimed: false,
  deviceId: 'dev-primary-launchpad',
  accountFrozen: false,
  streakDays: 4,
  unlockedBadges: ['first-liftoff', 'explorer'],
  onboardingComplete: false,
  referralCode: 'LAUNCH-AURORA-26',
  referralCount: 2,
  referralHistory: [
    {
      id: 'ref-seed-1',
      friendName: 'Riya Sharma',
      city: 'Pune',
      joinedAtISO: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(),
      bonusPoints: 100,
      status: 'completed',
      completedFirstOpportunity: true,
    },
    {
      id: 'ref-seed-2',
      friendName: 'Kabir Mehta',
      city: 'Bengaluru',
      joinedAtISO: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      bonusPoints: 100,
      status: 'pending',
      completedFirstOpportunity: false,
    },
  ],
  redeemedPerks: [],
  priorityPassBalance: 1,
  role: 'user',
  rank: 'Pathfinder',
  college: 'RV College of Engineering',
  streakMilestonesClaimed: [3],
  unlockedThemes: [],
  unlockedFrames: [],
  activeAvatarFrame: undefined,
  unlockedStoreCerts: [],
  targetRole: 'Frontend Engineer',
  availability: 'weekends',
};

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    type: 'match',
    title: '3 high-match opportunities posted today',
    body: 'Aurora Builders AI Hackathon and Design Systems Lab match 90%+ of your profile.',
    timestampISO: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    read: false,
    opportunityId: 'opp-blr-ai-hack',
  },
  {
    id: 'notif-2',
    type: 'reminder',
    title: 'Closing soon in Bengaluru',
    body: 'Aurora Builders AI Hackathon spots are 85% filled. Registration closes soon.',
    timestampISO: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    read: false,
    opportunityId: 'opp-blr-ai-hack',
  },
  {
    id: 'notif-3',
    type: 'message',
    title: 'New note from Bengaluru Civic Tech Collective',
    body: 'Welcome! Ask us anything about beginner tracks before Saturday.',
    timestampISO: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    read: false,
  },
];

export const DEFAULT_APP_STATE: AppState = {
  profile: DEFAULT_PROFILE,
  settings: DEFAULT_SETTINGS,
  savedIds: ['opp-blr-figma-systems'],
  savedCollections: {
    'opp-blr-figma-systems': 'weekend',
  },
  collectionBoards: INITIAL_COLLECTION_BOARDS,
  calendarReminders: {},
  dismissedIds: [],
  recentlyViewedIds: [],
  compareIds: [],
  registrations: [
    {
      id: 'reg-seed-upcoming-1',
      ticketCode: 'LP-HYD-408',
      opportunityId: 'opp-hyd-quantum-sci',
      opportunityTitle: 'Applied BioTech & Quantum Computing Colloquium',
      organiserId: 'org-deccan-sci',
      organiserName: 'Deccan Open Science Forum',
      registeredAtISO: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
      status: 'upcoming',
      sharedFields: {
        name: 'Aarav',
        email: null,
        phone: null,
        city: 'Bengaluru',
        skills: ['React', 'TypeScript', 'UI/UX Design'],
      },
      priorityBoosted: false,
    },
    {
      id: 'reg-seed-completed-1',
      ticketCode: 'LP-FIG-204',
      opportunityId: 'opp-blr-figma-systems',
      opportunityTitle: 'Design Systems & Micro-Interactions Lab',
      organiserId: 'org-craft-guild',
      organiserName: 'PixelCraft Guild India',
      registeredAtISO: new Date(Date.now() - 18 * 24 * 3600 * 1000).toISOString(),
      completedAtISO: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString(),
      certificateId: 'LP-CERT-DSML-8841',
      status: 'completed',
      sharedFields: {
        name: 'Aarav',
        email: null,
        phone: null,
        city: 'Bengaluru',
        skills: ['Figma', 'UI/UX Design', 'React'],
      },
      priorityBoosted: true,
    },
    {
      id: 'reg-seed-completed-2',
      ticketCode: 'LP-PIT-119',
      opportunityId: 'opp-del-founder-pitch',
      opportunityTitle: 'Zero-to-One Seed Pitch Arena',
      organiserId: 'org-north-sparks',
      organiserName: 'NorthStar Builders Network',
      registeredAtISO: new Date(Date.now() - 32 * 24 * 3600 * 1000).toISOString(),
      completedAtISO: new Date(Date.now() - 29 * 24 * 3600 * 1000).toISOString(),
      certificateId: 'LP-CERT-Z1PA-5293',
      status: 'completed',
      sharedFields: {
        name: 'Aarav',
        email: null,
        phone: null,
        city: 'Bengaluru',
        skills: ['TypeScript', 'UI/UX Design'],
      },
      priorityBoosted: false,
    },
  ],
  customOpportunities: [],
  notifications: INITIAL_NOTIFICATIONS,
  reportedIds: [],
  followedOrganiserIds: ['org-indie-blr'],
  communities: INITIAL_COMMUNITIES,
  inboxThreads: INITIAL_INBOX_THREADS,
  challenges: INITIAL_CHALLENGES,
  dailyChallengesDate: new Date().toISOString().slice(0, 10),
  dailyChallenges: getDailyChallengesForDate(new Date().toISOString().slice(0, 10)),
  deadlineReminders: {},
  organiserProUnlocked: false,
  organiserPlanTier: 'free',
  organiserApplicants: INITIAL_ORGANISER_APPLICANTS,
  currency: 'INR',
  walletTransactions: INITIAL_WALLET_TRANSACTIONS,
  redeemedRewardIds: [],
  redeemedCoupons: [],
  ambassadorApplication: INITIAL_AMBASSADOR_APPLICATION,
  adminRevenue: INITIAL_ADMIN_REVENUE,
  economyConfig: DEFAULT_ECONOMY_CONFIG,
  withdrawalRequests: INITIAL_WITHDRAWAL_REQUESTS,
  flaggedActivities: INITIAL_FLAGGED_ACTIVITY,
  mentorBookings: INITIAL_MENTOR_BOOKINGS,
  organiserInvoices: INITIAL_ORGANISER_INVOICES,
  abuseReports: [],
  cookieConsentAccepted: false,
  demoMode: true,
  filterPresets: [
    {
      id: 'preset-free-weekend',
      name: 'Free This Weekend',
      city: 'All',
      interest: 'All',
      eventType: 'All',
      freeOnly: true,
      weekendOnly: true,
      difficulty: 'any',
    },
  ],
  feedbackSubmissions: [],
  whatsNewDismissed: false,
  theme: 'dark',
  language: 'en',
  accessibility: DEFAULT_SETTINGS.accessibility,
};

export const storageRepository = {
  loadState(): AppState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return DEFAULT_APP_STATE;
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const legacyTheme = parsed.theme === 'light' ? 'daybreak-light' : 'aurora-night';

      const todayKey = new Date().toISOString().slice(0, 10);
      const isSameDailyDate = parsed.dailyChallengesDate === todayKey;

      return {
        ...DEFAULT_APP_STATE,
        ...parsed,
        profile: {
          ...DEFAULT_PROFILE,
          ...(parsed.profile || {}),
          college: parsed.profile?.college || DEFAULT_PROFILE.college,
          streakMilestonesClaimed: Array.isArray(parsed.profile?.streakMilestonesClaimed)
            ? parsed.profile!.streakMilestonesClaimed
            : DEFAULT_PROFILE.streakMilestonesClaimed,
          unlockedThemes: Array.isArray(parsed.profile?.unlockedThemes)
            ? parsed.profile!.unlockedThemes
            : [],
          unlockedFrames: Array.isArray(parsed.profile?.unlockedFrames)
            ? parsed.profile!.unlockedFrames
            : [],
          unlockedStoreCerts: Array.isArray(parsed.profile?.unlockedStoreCerts)
            ? parsed.profile!.unlockedStoreCerts
            : [],
          socialLinks: {
            ...DEFAULT_PROFILE.socialLinks,
            ...(parsed.profile?.socialLinks || {}),
          },
          interestStrength: {
            ...DEFAULT_PROFILE.interestStrength,
            ...(parsed.profile?.interestStrength || {}),
          },
          skillProficiency: {
            ...DEFAULT_PROFILE.skillProficiency,
            ...(parsed.profile?.skillProficiency || {}),
          },
          redeemedPerks: Array.isArray(parsed.profile?.redeemedPerks)
            ? parsed.profile!.redeemedPerks
            : [],
          priorityPassBalance:
            typeof parsed.profile?.priorityPassBalance === 'number'
              ? parsed.profile.priorityPassBalance
              : 0,
          referralCount:
            typeof parsed.profile?.referralCount === 'number'
              ? parsed.profile.referralCount
              : DEFAULT_PROFILE.referralCount,
          referralHistory:
            Array.isArray(parsed.profile?.referralHistory)
              ? parsed.profile!.referralHistory
              : DEFAULT_PROFILE.referralHistory,
          deviceId: parsed.profile?.deviceId || getOrCreateDeviceId(),
          pendingPoints:
            typeof parsed.profile?.pendingPoints === 'number'
              ? parsed.profile.pendingPoints
              : DEFAULT_PROFILE.pendingPoints,
          withdrawnPoints:
            typeof parsed.profile?.withdrawnPoints === 'number'
              ? parsed.profile.withdrawnPoints
              : 0,
          dailyEarnedPts:
            parsed.profile?.lastAccrualDate === todayKey &&
            typeof parsed.profile?.dailyEarnedPts === 'number'
              ? parsed.profile.dailyEarnedPts
              : 0,
          monthlyEarnedPts:
            parsed.profile?.lastAccrualMonth === todayKey.slice(0, 7) &&
            typeof parsed.profile?.monthlyEarnedPts === 'number'
              ? parsed.profile.monthlyEarnedPts
              : DEFAULT_PROFILE.monthlyEarnedPts,
          lastAccrualDate: todayKey,
          lastAccrualMonth: todayKey.slice(0, 7),
          profileBonusClaimed: Boolean(parsed.profile?.profileBonusClaimed ?? DEFAULT_PROFILE.profileBonusClaimed),
          referralClaimed: Boolean(parsed.profile?.referralClaimed),
          accountFrozen: Boolean(parsed.profile?.accountFrozen),
          preferences: {
            ...DEFAULT_PROFILE.preferences,
            ...(parsed.profile?.preferences || {}),
          },
          privacy: {
            ...DEFAULT_PROFILE.privacy,
            ...(parsed.profile?.privacy || {}),
          },
        },
        registrations:
          Array.isArray(parsed.registrations) && parsed.registrations.length > 0
            ? parsed.registrations
            : DEFAULT_APP_STATE.registrations,
        settings: {
          appearance: {
            ...DEFAULT_SETTINGS.appearance,
            theme: parsed.settings?.appearance?.theme ?? legacyTheme,
            ...(parsed.settings?.appearance || {}),
          },
          sound: {
            ...DEFAULT_SETTINGS.sound,
            ...(parsed.settings?.sound || {}),
          },
          animations: {
            ...DEFAULT_SETTINGS.animations,
            ...(parsed.settings?.animations || {}),
          },
          notificationPrefs: {
            ...DEFAULT_SETTINGS.notificationPrefs,
            ...(parsed.settings?.notificationPrefs || {}),
          },
          discovery: {
            ...DEFAULT_SETTINGS.discovery,
            ...(parsed.settings?.discovery || {}),
          },
          region: {
            ...DEFAULT_SETTINGS.region,
            ...(parsed.settings?.region || {}),
          },
          accessibility: {
            ...DEFAULT_SETTINGS.accessibility,
            ...(parsed.accessibility || {}),
            ...(parsed.settings?.accessibility || {}),
          },
        },
        collectionBoards:
          Array.isArray(parsed.collectionBoards) && parsed.collectionBoards.length > 0
            ? parsed.collectionBoards
            : INITIAL_COLLECTION_BOARDS,
        communities:
          Array.isArray(parsed.communities) && parsed.communities.length > 0
            ? parsed.communities
            : INITIAL_COMMUNITIES,
        inboxThreads:
          Array.isArray(parsed.inboxThreads) && parsed.inboxThreads.length > 0
            ? parsed.inboxThreads
            : INITIAL_INBOX_THREADS,
        challenges:
          Array.isArray(parsed.challenges) && parsed.challenges.length > 0
            ? parsed.challenges
            : INITIAL_CHALLENGES,
        dailyChallengesDate: todayKey,
        dailyChallenges:
          isSameDailyDate &&
          Array.isArray(parsed.dailyChallenges) &&
          parsed.dailyChallenges.length > 0
            ? parsed.dailyChallenges
            : getDailyChallengesForDate(todayKey),
        deadlineReminders:
          parsed.deadlineReminders && typeof parsed.deadlineReminders === 'object'
            ? parsed.deadlineReminders
            : {},
        organiserProUnlocked: Boolean(parsed.organiserProUnlocked),
        organiserPlanTier: parsed.organiserPlanTier || 'free',
        organiserApplicants:
          Array.isArray(parsed.organiserApplicants) && parsed.organiserApplicants.length > 0
            ? parsed.organiserApplicants
            : INITIAL_ORGANISER_APPLICANTS,
        currency: parsed.currency === 'USD' ? 'USD' : 'INR',
        walletTransactions:
          Array.isArray(parsed.walletTransactions) && parsed.walletTransactions.length > 0
            ? parsed.walletTransactions
            : INITIAL_WALLET_TRANSACTIONS,
        redeemedRewardIds: Array.isArray(parsed.redeemedRewardIds) ? parsed.redeemedRewardIds : [],
        redeemedCoupons: Array.isArray(parsed.redeemedCoupons) ? parsed.redeemedCoupons : [],
        ambassadorApplication:
          parsed.ambassadorApplication && typeof parsed.ambassadorApplication === 'object'
            ? parsed.ambassadorApplication
            : INITIAL_AMBASSADOR_APPLICATION,
        adminRevenue:
          parsed.adminRevenue && typeof parsed.adminRevenue === 'object'
            ? parsed.adminRevenue
            : INITIAL_ADMIN_REVENUE,
        economyConfig:
          parsed.economyConfig && typeof parsed.economyConfig === 'object'
            ? { ...DEFAULT_ECONOMY_CONFIG, ...parsed.economyConfig }
            : DEFAULT_ECONOMY_CONFIG,
        withdrawalRequests:
          Array.isArray(parsed.withdrawalRequests) && parsed.withdrawalRequests.length > 0
            ? parsed.withdrawalRequests
            : INITIAL_WITHDRAWAL_REQUESTS,
        flaggedActivities:
          Array.isArray(parsed.flaggedActivities) && parsed.flaggedActivities.length > 0
            ? parsed.flaggedActivities
            : INITIAL_FLAGGED_ACTIVITY,
        mentorBookings:
          Array.isArray(parsed.mentorBookings) && parsed.mentorBookings.length > 0
            ? parsed.mentorBookings
            : INITIAL_MENTOR_BOOKINGS,
        organiserInvoices:
          Array.isArray(parsed.organiserInvoices) && parsed.organiserInvoices.length > 0
            ? parsed.organiserInvoices
            : INITIAL_ORGANISER_INVOICES,
        abuseReports: Array.isArray(parsed.abuseReports) ? parsed.abuseReports : [],
        cookieConsentAccepted: Boolean(parsed.cookieConsentAccepted),
        demoMode: parsed.demoMode !== undefined ? Boolean(parsed.demoMode) : true,
        accessibility: {
          ...DEFAULT_SETTINGS.accessibility,
          ...(parsed.accessibility || {}),
          ...(parsed.settings?.accessibility || {}),
        },
      };
    } catch {
      return DEFAULT_APP_STATE;
    }
  },

  saveState(state: AppState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  },

  resetState(): AppState {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore
    }
    return DEFAULT_APP_STATE;
  },
};
