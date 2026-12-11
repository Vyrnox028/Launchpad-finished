import {
  AllSettings,
  AppState,
  NotificationItem,
  UserProfile,
} from '../types/launchpad';
import {
  DEFAULT_ECONOMY_CONFIG,
  EMPTY_ADMIN_REVENUE,
  INITIAL_AMBASSADOR_APPLICATION,
} from '../data/earningData';
import { getOrCreateDeviceId } from './security';
import {
  getDailyChallengesForDate,
  INITIAL_CHALLENGES,
  INITIAL_COLLECTION_BOARDS,
  INITIAL_COMMUNITIES,
  INITIAL_INBOX_THREADS,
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
  name: 'Explorer',
  username: 'launchpad_user',
  email: '',
  phone: '',
  city: 'Bengaluru',
  state: 'Karnataka',
  bio: '',
  avatarId: 'rocket',
  bannerGradient: 'linear-gradient(120deg, #4F46E5 0%, #7C3AED 45%, #EC4899 100%)',
  socialLinks: {},
  interests: ['Tech', 'Design', 'Entrepreneurship'],
  interestStrength: {
    Tech: 90,
    Design: 85,
    Entrepreneurship: 75,
  },
  skills: ['React', 'Figma', 'TypeScript'],
  skillProficiency: {
    React: 80,
    Figma: 80,
    TypeScript: 75,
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
  points: 0,
  pendingPoints: 0,
  withdrawnPoints: 0,
  dailyEarnedPts: 0,
  monthlyEarnedPts: 0,
  lastAccrualDate: new Date().toISOString().slice(0, 10),
  lastAccrualMonth: new Date().toISOString().slice(0, 7),
  profileBonusClaimed: false,
  referralClaimed: false,
  deviceId: '',
  accountFrozen: false,
  streakDays: 0,
  unlockedBadges: [],
  onboardingComplete: false,
  referralCode: `LP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
  referralCount: 0,
  referralHistory: [],
  redeemedPerks: [],
  priorityPassBalance: 0,
  role: 'user',
  rank: 'Rookie',
  college: '',
  streakMilestonesClaimed: [],
  unlockedThemes: [],
  unlockedFrames: [],
  activeAvatarFrame: undefined,
  unlockedStoreCerts: [],
  targetRole: '',
  availability: 'weekends',
};

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const DEFAULT_APP_STATE: AppState = {
  profile: DEFAULT_PROFILE,
  settings: DEFAULT_SETTINGS,
  savedIds: [],
  savedCollections: {},
  collectionBoards: INITIAL_COLLECTION_BOARDS,
  calendarReminders: {},
  dismissedIds: [],
  recentlyViewedIds: [],
  compareIds: [],
  registrations: [],
  customOpportunities: [],
  notifications: [],
  reportedIds: [],
  followedOrganiserIds: [],
  communities: INITIAL_COMMUNITIES,
  inboxThreads: INITIAL_INBOX_THREADS,
  challenges: INITIAL_CHALLENGES,
  dailyChallengesDate: new Date().toISOString().slice(0, 10),
  dailyChallenges: getDailyChallengesForDate(new Date().toISOString().slice(0, 10)),
  deadlineReminders: {},
  organiserProUnlocked: false,
  organiserPlanTier: 'free',
  organiserApplicants: [],
  currency: 'INR',
  walletTransactions: [],
  redeemedRewardIds: [],
  redeemedCoupons: [],
  ambassadorApplication: INITIAL_AMBASSADOR_APPLICATION,
  adminRevenue: EMPTY_ADMIN_REVENUE,
  economyConfig: DEFAULT_ECONOMY_CONFIG,
  withdrawalRequests: [],
  flaggedActivities: [],
  mentorBookings: [],
  organiserInvoices: [],
  abuseReports: [],
  cookieConsentAccepted: false,
  demoMode: false,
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
          college: parsed.profile?.college ?? '',
          streakMilestonesClaimed: Array.isArray(parsed.profile?.streakMilestonesClaimed)
            ? parsed.profile!.streakMilestonesClaimed
            : [],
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
              : 0,
          referralHistory: Array.isArray(parsed.profile?.referralHistory)
            ? parsed.profile!.referralHistory
            : [],
          deviceId: parsed.profile?.deviceId || getOrCreateDeviceId(),
          pendingPoints:
            typeof parsed.profile?.pendingPoints === 'number'
              ? parsed.profile.pendingPoints
              : 0,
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
              : 0,
          lastAccrualDate: todayKey,
          lastAccrualMonth: todayKey.slice(0, 7),
          profileBonusClaimed: Boolean(parsed.profile?.profileBonusClaimed),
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
        registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
        savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
        customOpportunities: Array.isArray(parsed.customOpportunities)
          ? parsed.customOpportunities
          : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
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
        inboxThreads: Array.isArray(parsed.inboxThreads) ? parsed.inboxThreads : [],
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
        organiserApplicants: Array.isArray(parsed.organiserApplicants)
          ? parsed.organiserApplicants
          : [],
        currency: parsed.currency === 'USD' ? 'USD' : 'INR',
        walletTransactions: Array.isArray(parsed.walletTransactions)
          ? parsed.walletTransactions
          : [],
        redeemedRewardIds: Array.isArray(parsed.redeemedRewardIds) ? parsed.redeemedRewardIds : [],
        redeemedCoupons: Array.isArray(parsed.redeemedCoupons) ? parsed.redeemedCoupons : [],
        ambassadorApplication:
          parsed.ambassadorApplication && typeof parsed.ambassadorApplication === 'object'
            ? parsed.ambassadorApplication
            : INITIAL_AMBASSADOR_APPLICATION,
        adminRevenue:
          parsed.adminRevenue && typeof parsed.adminRevenue === 'object'
            ? parsed.adminRevenue
            : EMPTY_ADMIN_REVENUE,
        economyConfig:
          parsed.economyConfig && typeof parsed.economyConfig === 'object'
            ? { ...DEFAULT_ECONOMY_CONFIG, ...parsed.economyConfig }
            : DEFAULT_ECONOMY_CONFIG,
        withdrawalRequests: Array.isArray(parsed.withdrawalRequests)
          ? parsed.withdrawalRequests
          : [],
        flaggedActivities: Array.isArray(parsed.flaggedActivities)
          ? parsed.flaggedActivities
          : [],
        mentorBookings: Array.isArray(parsed.mentorBookings) ? parsed.mentorBookings : [],
        organiserInvoices: Array.isArray(parsed.organiserInvoices) ? parsed.organiserInvoices : [],
        abuseReports: Array.isArray(parsed.abuseReports) ? parsed.abuseReports : [],
        cookieConsentAccepted: Boolean(parsed.cookieConsentAccepted),
        demoMode: parsed.demoMode !== undefined ? Boolean(parsed.demoMode) : false,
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
