import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AbuseReport,
  AdminMonthlyRevenuePoint,
  AdminPayoutItem,
  AdminPlanConfig,
  AdminPromotionItem,
  AdminRealStats,
  AdminRevenueState,
  CityAlert,
  CityRequest,
  EconomyConfig,
  FeedbackSubmission,
  FlaggedActivityItem,
  IndiaCity,
  InterestCategory,
  MentorBooking,
  Opportunity,
  OpportunityStatus,
  OrganiserInvoice,
  PaidCategory,
  PaymentStatus,
  UserProfile,
  UserRank,
  UserRole,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/launchpad';
import { DEFAULT_ECONOMY_CONFIG } from '../data/earningData';
import {
  getOrCreateDeviceId,
  isValidDocumentId,
  sanitizeMultilineText,
  sanitizeText,
  sanitizeUrl,
} from '../utils/security';
import {
  ALL_INDIA_STATES_AND_UTS,
  INDIA_CITIES,
  makeCitySlug,
  resolveIndiaCity,
} from '../data/indiaCities';

export interface FirestoreMemberRecord {
  uid: string;
  name: string;
  username: string;
  city: string;
  state?: string;
  bio?: string;
  role: 'user' | 'organiser';
  rank: UserRank;
  college?: string;
  points: number;
  streakDays: number;
}

function timestampToIso(val: unknown, fallbackISO?: string): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.length >= 10) return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return fallbackISO || new Date().toISOString();
}

export async function syncUserProfileToFirestore(
  user: FirebaseUser,
  profile: UserProfile
): Promise<{
  role: UserRole;
  points: number;
  dailyPoints: number;
  dailyDate: string;
  rank?: UserRank;
  verified?: boolean;
}> {
  const uid = user.uid;
  const userEmail = (user.email || profile.email || '').toLowerCase().trim();
  const publicPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const todayKey = new Date().toISOString().slice(0, 10);

  try {
    const userRef = doc(db, 'users', uid);
    const walletRef = doc(db, 'wallets', uid);
    const [existingPublic, existingWallet] = await Promise.all([
      getDoc(userRef),
      getDoc(walletRef),
    ]);

    const walletData = existingWallet.exists() ? existingWallet.data() : null;
    const walletPoints =
      walletData && typeof walletData.points === 'number' ? walletData.points : 0;
    const walletDailyDate =
      walletData && typeof walletData.dailyDate === 'string'
        ? walletData.dailyDate
        : todayKey;
    const walletDailyPoints =
      walletData && walletDailyDate === todayKey && typeof walletData.dailyPoints === 'number'
        ? walletData.dailyPoints
        : 0;

    const safeUsername =
      sanitizeText(profile.username || 'launchpad_user', 40).replace(/[^a-zA-Z0-9_.-]/g, '') ||
      `user_${uid.slice(0, 6)}`;
    const resolvedCity = resolveIndiaCity(profile.city || '');

    if (!existingPublic.exists()) {
      const initialRole: UserRole = 'user';
      const initialDoc = {
        uid,
        name: sanitizeText(profile.name || user.displayName || userEmail.split('@')[0] || 'Builder', 80) || 'Builder',
        email: userEmail,
        username: safeUsername.length >= 2 ? safeUsername : `${safeUsername}_lp`,
        city: sanitizeText(profile.city || 'Bengaluru', 60),
        state: sanitizeText(profile.state || resolvedCity?.state || '', 80),
        bio: sanitizeMultilineText(profile.bio || '', 400),
        role: initialRole,
        college: sanitizeText(profile.college || 'Independent Builder', 120),
        streakDays: Math.max(0, Math.round(profile.streakDays || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, initialDoc);

      await setDoc(
        doc(db, 'users', uid, 'private', 'info'),
        {
          uid,
          email: userEmail,
          phone: sanitizeText(profile.phone || '', 32),
          deviceId: getOrCreateDeviceId(),
          dailyEarnedPts: walletDailyPoints,
          monthlyEarnedPts: 0,
          lastAccrualDate: todayKey,
          profileBonusClaimed: false,
          referralClaimed: false,
          accountFrozen: false,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      return {
        role: initialRole,
        points: walletPoints,
        dailyPoints: walletDailyPoints,
        dailyDate: todayKey,
      };
    } else {
      const existingData = existingPublic.data();
      const currentRole: UserRole =
        existingData?.role === 'admin'
          ? 'admin'
          : existingData?.role === 'organiser'
            ? 'organiser'
            : 'user';

      await setDoc(
        userRef,
        {
          name: sanitizeText(profile.name || user.displayName || existingData?.name || 'Builder', 80) || 'Builder',
          email: userEmail,
          username: existingData?.username || safeUsername,
          city: sanitizeText(profile.city || existingData?.city || 'Bengaluru', 60),
          state: sanitizeText(profile.state || existingData?.state || resolvedCity?.state || '', 80),
          bio: sanitizeMultilineText(profile.bio || existingData?.bio || '', 400),
          college: sanitizeText(profile.college || existingData?.college || 'Independent Builder', 120),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await setDoc(
        doc(db, 'users', uid, 'private', 'info'),
        {
          uid,
          email: userEmail,
          phone: sanitizeText(profile.phone || '', 32),
          deviceId: getOrCreateDeviceId(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      return {
        role: currentRole,
        points: walletPoints,
        dailyPoints: walletDailyPoints,
        dailyDate: todayKey,
        rank: typeof existingData?.rank === 'string' ? (existingData.rank as UserRank) : undefined,
        verified: typeof existingData?.verified === 'boolean' ? existingData.verified : undefined,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${publicPath} | ${privatePath}`);
  }
}

export async function saveEconomyConfigToFirestore(config: EconomyConfig): Promise<void> {
  const path = 'config/economy | settings/platform';
  try {
    await Promise.all([
      setDoc(doc(db, 'config', 'economy'), {
        dailyLoginPts: config.dailyLoginPts,
        missionMinPts: config.missionMinPts,
        missionMaxPts: config.missionMaxPts,
        eventAttendancePts: config.eventAttendancePts,
        profileCompletedPts: config.profileCompletedPts,
        referralBonusPts: config.referralBonusPts,
        dailyActivityCapPts: config.dailyActivityCapPts,
        monthlyActivityCapPts: config.monthlyActivityCapPts,
        minWithdrawalPts: config.minWithdrawalPts,
        pointsPerTenInr: config.pointsPerTenInr,
        platformCommissionPct: config.platformCommissionPct,
        totalPointsIssued: config.totalPointsIssued,
        updatedAt: serverTimestamp(),
      }),
      setDoc(
        doc(db, 'settings', 'platform'),
        {
          platformCommissionPct: config.platformCommissionPct,
          commissionRatePct: config.platformCommissionPct,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWalletTransactionToFirestore(
  uid: string,
  tx: WalletTransaction
): Promise<void> {
  if (!isValidDocumentId(tx.id)) return;
  const path = `wallets/${uid}/transactions/${tx.id}`;
  try {
    await setDoc(doc(db, 'wallets', uid, 'transactions', tx.id), {
      id: tx.id,
      userId: uid,
      type: tx.type,
      status: tx.status || 'available',
      category: sanitizeText(tx.category, 32),
      title: sanitizeText(tx.title, 160),
      amountPoints: Math.round(tx.amountPoints),
      amountInr: Number(tx.amountInr || 0),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitWithdrawalToFirestore(
  uid: string,
  req: WithdrawalRequest
): Promise<void> {
  if (!isValidDocumentId(req.id)) return;
  const path = `withdrawals/${req.id}`;
  try {
    await setDoc(doc(db, 'withdrawals', req.id), {
      id: req.id,
      userId: uid,
      userName: sanitizeText(req.userName, 80),
      points: Math.round(req.points),
      amountInr: Math.round(req.amountInr),
      method: req.method,
      destination: sanitizeText(req.destination, 80),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveMentorBookingToFirestore(
  uid: string,
  booking: MentorBooking
): Promise<void> {
  if (!isValidDocumentId(booking.id)) return;
  const path = `bookings/${booking.id}`;
  try {
    await setDoc(doc(db, 'bookings', booking.id), {
      id: booking.id,
      userId: uid,
      opportunityId: booking.opportunityId,
      title: sanitizeText(booking.title, 140),
      mentorName: sanitizeText(booking.mentorName, 80),
      slotLabel: sanitizeText(booking.slotLabel, 80),
      amountInr: Math.round(booking.amountInr),
      status: booking.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveOrganiserInvoiceToFirestore(
  uid: string,
  invoice: OrganiserInvoice
): Promise<void> {
  if (!isValidDocumentId(invoice.id)) return;
  const path = `invoices/${invoice.id}`;
  try {
    await setDoc(doc(db, 'invoices', invoice.id), {
      id: invoice.id,
      organiserId: uid,
      opportunityId: invoice.opportunityId,
      opportunityTitle: sanitizeText(invoice.opportunityTitle, 140),
      budgetInr: Math.round(invoice.budgetInr),
      commissionInr: Math.round(invoice.commissionInr),
      totalChargedInr: Math.round(invoice.totalChargedInr),
      status: invoice.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitAbuseReportToFirestore(
  uid: string,
  report: AbuseReport
): Promise<void> {
  if (!isValidDocumentId(report.id)) return;
  const path = `reports/${report.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: report.id,
      reporterUid: uid,
      targetRef: sanitizeText(report.targetRef, 120),
      category: sanitizeText(report.category, 48),
      details: sanitizeMultilineText(report.details, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
    };
    if (report.opportunityId && isValidDocumentId(report.opportunityId)) {
      payload.opportunityId = report.opportunityId;
    }
    await setDoc(doc(db, 'reports', report.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitFeedbackToFirestore(
  uid: string,
  fb: FeedbackSubmission
): Promise<void> {
  if (!isValidDocumentId(fb.id)) return;
  const path = `feedback/${fb.id}`;
  try {
    await setDoc(doc(db, 'feedback', fb.id), {
      id: fb.id,
      userId: uid,
      rating: Math.min(5, Math.max(1, Math.round(fb.rating))),
      category: sanitizeText(fb.category, 48),
      message: sanitizeMultilineText(fb.message, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserScopedDataFromFirestore(uid: string): Promise<{
  transactionsCount: number;
  withdrawalsCount: number;
}> {
  try {
    const txSnap = await getDocs(
      query(collection(db, 'wallets', uid, 'transactions'), limit(25))
    );
    const wdSnap = await getDocs(
      query(collection(db, 'withdrawals'), where('userId', '==', uid), limit(25))
    );
    return {
      transactionsCount: txSnap.size,
      withdrawalsCount: wdSnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `wallets/${uid}/transactions`);
  }
}

// =====================================================================
// REAL FIRESTORE OPPORTUNITIES (PUBLIC READ APPROVED, MODERATION, CRUD)
// =====================================================================

function mapFirestoreDocToOpportunity(d: Record<string, unknown>, docId: string): Opportunity {
  const city = typeof d.city === 'string' && d.city ? d.city : 'Online';
  const resolvedCity = city !== 'Online' ? resolveIndiaCity(city) : undefined;
  const isFree = typeof d.isFree === 'boolean' ? d.isFree : !d.isPaidOpportunity;
  const paidAmountInr = typeof d.paidAmountInr === 'number' ? d.paidAmountInr : 0;
  const organiserName =
    typeof d.organiserName === 'string' && d.organiserName
      ? d.organiserName
      : 'Verified Organiser';
  const organiserId = typeof d.organiserId === 'string' ? d.organiserId : 'org-unknown';
  const deadlineISO =
    typeof d.deadlineISO === 'string' && d.deadlineISO
      ? d.deadlineISO
      : new Date(Date.now() + 14 * 86400000).toISOString();
  const dateISO = typeof d.dateISO === 'string' && d.dateISO ? d.dateISO : deadlineISO;
  const postedAtISO = timestampToIso(d.postedAtISO ?? d.createdAt);
  const category = (typeof d.category === 'string' ? d.category : 'Tech') as InterestCategory;
  const status = (typeof d.status === 'string' ? d.status : 'approved') as OpportunityStatus;
  const verifiedSource = Boolean(d.verifiedSource);

  return {
    id: docId,
    title: String(d.title || 'Untitled Opportunity'),
    summary: String(d.summary || String(d.description || '').slice(0, 140)),
    description: String(d.description || ''),
    category,
    eventType: (d.eventType as Opportunity['eventType']) || 'workshop',
    mode: d.mode === 'in-person' ? 'in-person' : 'online',
    city,
    state: typeof d.state === 'string' ? d.state : resolvedCity?.state,
    district: typeof d.district === 'string' ? d.district : resolvedCity?.district,
    venue: typeof d.venue === 'string' && d.venue ? d.venue : city === 'Online' ? 'Online / Remote' : city,
    lat: typeof d.lat === 'number' ? d.lat : resolvedCity?.lat ?? 20.5937,
    lng: typeof d.lng === 'number' ? d.lng : resolvedCity?.lng ?? 78.9629,
    dateISO,
    deadlineISO,
    postedAtISO,
    applyLink: typeof d.applyLink === 'string' ? d.applyLink : undefined,
    sourceUrl: typeof d.sourceUrl === 'string' ? d.sourceUrl : undefined,
    contactEmail: typeof d.contactEmail === 'string' ? d.contactEmail : undefined,
    status,
    rejectionReason: typeof d.rejectionReason === 'string' ? d.rejectionReason : undefined,
    verifiedSource,
    createdBy: typeof d.createdBy === 'string' ? d.createdBy : undefined,
    isFree,
    priceLabel:
      typeof d.priceLabel === 'string' && d.priceLabel
        ? d.priceLabel
        : paidAmountInr > 0
          ? `Paid ₹${paidAmountInr.toLocaleString('en-IN')}`
          : isFree
            ? 'Free'
            : 'Paid',
    isPaidOpportunity: Boolean(d.isPaidOpportunity),
    paidAmountInr,
    paidCategory: d.paidCategory as PaidCategory | undefined,
    paymentStatus: d.paymentStatus as PaymentStatus | undefined,
    escrowBudgetInr: typeof d.escrowBudgetInr === 'number' ? d.escrowBudgetInr : undefined,
    commissionPct: typeof d.commissionPct === 'number' ? d.commissionPct : undefined,
    requiredSkills: Array.isArray(d.requiredSkills) ? d.requiredSkills.map(String) : [],
    requirements: [],
    learningTips: {},
    totalSpots: typeof d.totalSpots === 'number' ? d.totalSpots : 100,
    registeredCount: typeof d.registeredCount === 'number' ? d.registeredCount : 0,
    viewsCount: typeof d.viewsCount === 'number' ? d.viewsCount : 0,
    beginnerFriendly: true,
    organiser: {
      id: organiserId,
      name: organiserName,
      verified: verifiedSource || status === 'approved',
      verificationStatus: verifiedSource || status === 'approved' ? 'verified' : 'pending',
      rating: 4.8,
      pastEventsCount: 1,
      bio: `${organiserName} on Launchpad India`,
      city,
      website: typeof d.sourceUrl === 'string' ? d.sourceUrl : undefined,
    },
  };
}

export function isOpportunityExpired(opp: Opportunity): boolean {
  if (opp.status === 'expired') return true;
  const ts = new Date(opp.deadlineISO).getTime();
  if (Number.isNaN(ts)) return false;
  return ts <= Date.now();
}

export async function fetchApprovedOpportunities(): Promise<Opportunity[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'opportunities'), where('status', '==', 'approved'), limit(150))
    );
    return snap.docs
      .map((docSnap) => mapFirestoreDocToOpportunity(docSnap.data(), docSnap.id))
      .filter((opp) => !isOpportunityExpired(opp))
      .sort((a, b) => new Date(b.postedAtISO).getTime() - new Date(a.postedAtISO).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function fetchOrganiserOpportunities(uid: string): Promise<Opportunity[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'opportunities'), where('createdBy', '==', uid), limit(100))
    );
    return snap.docs
      .map((docSnap) => mapFirestoreDocToOpportunity(docSnap.data(), docSnap.id))
      .sort((a, b) => new Date(b.postedAtISO).getTime() - new Date(a.postedAtISO).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export async function fetchAllOpportunitiesForAdmin(): Promise<Opportunity[]> {
  try {
    const snap = await getDocs(query(collection(db, 'opportunities'), limit(250)));
    return snap.docs
      .map((docSnap) => mapFirestoreDocToOpportunity(docSnap.data(), docSnap.id))
      .sort((a, b) => new Date(b.postedAtISO).getTime() - new Date(a.postedAtISO).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'opportunities');
  }
}

export interface OpportunityWritePayload {
  id?: string;
  title: string;
  summary?: string;
  description: string;
  category: InterestCategory;
  eventType: Opportunity['eventType'];
  mode: Opportunity['mode'];
  city: string;
  state?: string;
  district?: string;
  venue?: string;
  lat?: number;
  lng?: number;
  dateISO?: string;
  deadlineISO: string;
  applyLink: string;
  sourceUrl: string;
  contactEmail?: string;
  organiserName: string;
  isFree: boolean;
  priceLabel?: string;
  isPaidOpportunity?: boolean;
  paidCategory?: PaidCategory;
  paidAmountInr?: number;
  escrowBudgetInr?: number;
  commissionPct?: number;
  paymentStatus?: PaymentStatus;
  requiredSkills?: string[];
  totalSpots?: number;
}

export async function createOpportunityInFirestore(
  uid: string,
  payload: OpportunityWritePayload,
  options: { isAdminDirect?: boolean } = {}
): Promise<Opportunity> {
  const safeApply = sanitizeUrl(payload.applyLink);
  const safeSource = sanitizeUrl(payload.sourceUrl);
  if (!safeApply || !safeSource) {
    throw new Error('Valid http(s) Apply Link and Source URL are required.');
  }

  const oppId =
    payload.id && isValidDocumentId(payload.id)
      ? payload.id
      : `opp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const resolvedCity = payload.city !== 'Online' ? resolveIndiaCity(payload.city) : undefined;
  const isAdminDirect = Boolean(options.isAdminDirect);
  const status: OpportunityStatus = isAdminDirect ? 'approved' : 'pending';
  const nowISO = new Date().toISOString();

  const docData: Record<string, unknown> = {
    id: oppId,
    organiserId: uid,
    organiserName: sanitizeText(payload.organiserName, 100),
    createdBy: uid,
    title: sanitizeText(payload.title, 140),
    summary: sanitizeText(payload.summary || payload.description.slice(0, 140), 200),
    description: sanitizeMultilineText(payload.description, 4000),
    category: payload.category,
    eventType: payload.eventType,
    mode: payload.mode,
    city: sanitizeText(payload.city || 'Online', 80),
    state: sanitizeText(payload.state || resolvedCity?.state || '', 80),
    district: sanitizeText(payload.district || resolvedCity?.district || '', 100),
    venue: sanitizeText(payload.venue || payload.city || 'Online', 120),
    lat: typeof payload.lat === 'number' ? payload.lat : resolvedCity?.lat ?? 20.5937,
    lng: typeof payload.lng === 'number' ? payload.lng : resolvedCity?.lng ?? 78.9629,
    dateISO: payload.dateISO || payload.deadlineISO,
    deadlineISO: payload.deadlineISO,
    postedAtISO: nowISO,
    applyLink: safeApply.slice(0, 500),
    sourceUrl: safeSource.slice(0, 500),
    contactEmail: sanitizeText(payload.contactEmail || '', 160),
    isFree: Boolean(payload.isFree),
    priceLabel: sanitizeText(
      payload.priceLabel ||
        (payload.paidAmountInr && payload.paidAmountInr > 0
          ? `Paid ₹${payload.paidAmountInr.toLocaleString('en-IN')}`
          : payload.isFree
            ? 'Free'
            : 'Paid'),
      60
    ),
    isPaidOpportunity: Boolean(payload.isPaidOpportunity),
    paidAmountInr: Math.max(0, Math.round(payload.paidAmountInr || 0)),
    requiredSkills: (payload.requiredSkills || []).slice(0, 20).map((s) => sanitizeText(s, 40)),
    totalSpots: Math.max(1, Math.round(payload.totalSpots || 100)),
    registeredCount: 0,
    viewsCount: 0,
    status,
    verifiedSource: isAdminDirect,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (payload.paidCategory) docData.paidCategory = payload.paidCategory;
  if (typeof payload.escrowBudgetInr === 'number') docData.escrowBudgetInr = Math.round(payload.escrowBudgetInr);
  if (typeof payload.commissionPct === 'number') docData.commissionPct = payload.commissionPct;
  if (payload.paymentStatus) docData.paymentStatus = payload.paymentStatus;

  try {
    await setDoc(doc(db, 'opportunities', oppId), docData);
    return mapFirestoreDocToOpportunity({ ...docData, postedAtISO: nowISO }, oppId);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `opportunities/${oppId}`);
  }
}

export async function moderateOpportunityInFirestore(
  oppId: string,
  patch: Partial<{
    status: OpportunityStatus;
    rejectionReason: string;
    verifiedSource: boolean;
    title: string;
    description: string;
    city: string;
    state: string;
    district: string;
    deadlineISO: string;
    applyLink: string;
    sourceUrl: string;
    contactEmail: string;
    organiserName: string;
    isPaidOpportunity: boolean;
    paidAmountInr: number;
    isFree: boolean;
    priceLabel: string;
    eventType: Opportunity['eventType'];
    mode: Opportunity['mode'];
    category: InterestCategory;
  }>
): Promise<void> {
  if (!isValidDocumentId(oppId)) return;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.rejectionReason !== undefined) cleanPatch.rejectionReason = sanitizeText(patch.rejectionReason, 300);
  if (patch.verifiedSource !== undefined) cleanPatch.verifiedSource = Boolean(patch.verifiedSource);
  if (patch.title !== undefined) cleanPatch.title = sanitizeText(patch.title, 140);
  if (patch.description !== undefined) cleanPatch.description = sanitizeMultilineText(patch.description, 4000);
  if (patch.city !== undefined) cleanPatch.city = sanitizeText(patch.city, 80);
  if (patch.state !== undefined) cleanPatch.state = sanitizeText(patch.state, 80);
  if (patch.district !== undefined) cleanPatch.district = sanitizeText(patch.district, 100);
  if (patch.deadlineISO !== undefined) cleanPatch.deadlineISO = patch.deadlineISO;
  if (patch.applyLink !== undefined) {
    const u = sanitizeUrl(patch.applyLink);
    if (!u) throw new Error('Apply link must be a valid http(s) URL.');
    cleanPatch.applyLink = u.slice(0, 500);
  }
  if (patch.sourceUrl !== undefined) {
    const u = sanitizeUrl(patch.sourceUrl);
    if (!u) throw new Error('Source URL must be a valid http(s) URL.');
    cleanPatch.sourceUrl = u.slice(0, 500);
  }
  if (patch.contactEmail !== undefined) cleanPatch.contactEmail = sanitizeText(patch.contactEmail, 160);
  if (patch.organiserName !== undefined) cleanPatch.organiserName = sanitizeText(patch.organiserName, 100);
  if (patch.isPaidOpportunity !== undefined) cleanPatch.isPaidOpportunity = Boolean(patch.isPaidOpportunity);
  if (patch.paidAmountInr !== undefined) cleanPatch.paidAmountInr = Math.max(0, Math.round(patch.paidAmountInr));
  if (patch.isFree !== undefined) cleanPatch.isFree = Boolean(patch.isFree);
  if (patch.priceLabel !== undefined) cleanPatch.priceLabel = sanitizeText(patch.priceLabel, 60);
  if (patch.eventType !== undefined) cleanPatch.eventType = patch.eventType;
  if (patch.mode !== undefined) cleanPatch.mode = patch.mode;
  if (patch.category !== undefined) cleanPatch.category = patch.category;

  try {
    await updateDoc(doc(db, 'opportunities', oppId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `opportunities/${oppId}`);
  }
}

export async function deleteOpportunityInFirestore(oppId: string): Promise<void> {
  if (!isValidDocumentId(oppId)) return;
  try {
    await deleteDoc(doc(db, 'opportunities', oppId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `opportunities/${oppId}`);
  }
}

// =====================================================================
// INDIA CITIES COLLECTION, MISSING CITY REQUESTS & CITY ALERTS
// =====================================================================

export async function fetchCitiesFromFirestore(): Promise<IndiaCity[]> {
  try {
    const snap = await getDocs(query(collection(db, 'cities'), limit(1500)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name || ''),
        state: String(d.state || ''),
        district: String(d.district || d.name || ''),
        stateType: d.stateType === 'ut' ? 'ut' : 'state',
        lat: Number(d.lat || 20.5937),
        lng: Number(d.lng || 78.9629),
        slug: String(d.slug || docSnap.id),
        source: typeof d.source === 'string' ? d.source : 'Census of India & OpenStreetMap',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'cities');
  }
}

export async function batchImportIndiaCitiesToFirestore(
  cities: IndiaCity[] = INDIA_CITIES,
  onProgress?: (importedCount: number, totalCount: number) => void
): Promise<number> {
  const chunkSize = 350;
  let imported = 0;

  try {
    for (let i = 0; i < cities.length; i += chunkSize) {
      const chunk = cities.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const city of chunk) {
        const cityId = isValidDocumentId(city.id)
          ? city.id
          : makeCitySlug(city.name, city.state);
        batch.set(doc(db, 'cities', cityId), {
          id: cityId,
          name: sanitizeText(city.name, 100),
          state: sanitizeText(city.state, 80),
          district: sanitizeText(city.district || city.name, 100),
          stateType: city.stateType === 'ut' ? 'ut' : 'state',
          lat: Number(city.lat),
          lng: Number(city.lng),
          slug: sanitizeText(city.slug || cityId, 140),
          source: sanitizeText(city.source || 'Census of India & OpenStreetMap', 120),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      imported += chunk.length;
      onProgress?.(imported, cities.length);
    }
    return imported;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'cities');
  }
}

export async function submitCityRequestToFirestore(
  uid: string,
  userName: string,
  payload: { name: string; state: string; district: string }
): Promise<CityRequest> {
  const reqId = `creq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const nowISO = new Date().toISOString();
  const docPayload = {
    id: reqId,
    name: sanitizeText(payload.name, 100),
    state: sanitizeText(payload.state, 80),
    district: sanitizeText(payload.district || payload.name, 100),
    requestedBy: uid,
    requestedByName: sanitizeText(userName || 'Member', 80),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'cityRequests', reqId), docPayload);
    return {
      id: reqId,
      name: docPayload.name,
      state: docPayload.state,
      district: docPayload.district,
      requestedBy: uid,
      requestedByName: docPayload.requestedByName,
      status: 'pending',
      createdAtISO: nowISO,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `cityRequests/${reqId}`);
  }
}

export async function fetchCityRequestsFromFirestore(
  isAdminUser: boolean,
  uid?: string
): Promise<CityRequest[]> {
  try {
    const q = isAdminUser
      ? query(collection(db, 'cityRequests'), limit(150))
      : uid
        ? query(collection(db, 'cityRequests'), where('requestedBy', '==', uid), limit(50))
        : null;
    if (!q) return [];
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          state: String(data.state || ''),
          district: String(data.district || ''),
          requestedBy: String(data.requestedBy || ''),
          requestedByName: typeof data.requestedByName === 'string' ? data.requestedByName : undefined,
          status: (data.status as CityRequest['status']) || 'pending',
          createdAtISO: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'cityRequests');
  }
}

export async function moderateCityRequestInFirestore(
  req: CityRequest,
  decision: 'approved' | 'rejected'
): Promise<IndiaCity | null> {
  try {
    await updateDoc(doc(db, 'cityRequests', req.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });

    if (decision === 'approved') {
      const slug = makeCitySlug(req.name, req.state);
      const stateMeta = ALL_INDIA_STATES_AND_UTS.find(
        (s) => s.name.toLowerCase() === req.state.toLowerCase()
      );
      const stateFallbackCity = INDIA_CITIES.find(
        (c) => c.state.toLowerCase() === req.state.toLowerCase()
      );
      const lat = stateFallbackCity?.lat ?? 20.5937;
      const lng = stateFallbackCity?.lng ?? 78.9629;
      const newCity: IndiaCity = {
        id: slug,
        name: sanitizeText(req.name, 100),
        state: sanitizeText(req.state, 80),
        district: sanitizeText(req.district || req.name, 100),
        stateType: stateMeta?.type === 'ut' ? 'ut' : 'state',
        lat,
        lng,
        slug,
        source: 'Community Requested (Admin Approved)',
      };
      await setDoc(doc(db, 'cities', slug), {
        ...newCity,
        createdAt: serverTimestamp(),
      });
      return newCity;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `cityRequests/${req.id}`);
  }
}

export async function toggleCityAlertInFirestore(
  uid: string,
  email: string,
  city: string,
  state?: string
): Promise<{ subscribed: boolean; alert?: CityAlert }> {
  const slug = makeCitySlug(city, state || 'india').slice(0, 60);
  const alertId = `alert_${uid.slice(0, 12)}_${slug}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const ref = doc(db, 'cityAlerts', alertId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await deleteDoc(ref);
      return { subscribed: false };
    }
    const nowISO = new Date().toISOString();
    await setDoc(ref, {
      id: alertId,
      userId: uid,
      email: sanitizeText(email || 'member@launchpad.app', 160),
      city: sanitizeText(city, 80),
      state: sanitizeText(state || '', 80),
      createdAt: serverTimestamp(),
    });
    return {
      subscribed: true,
      alert: {
        id: alertId,
        userId: uid,
        email,
        city,
        state,
        createdAtISO: nowISO,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `cityAlerts/${alertId}`);
  }
}

export async function fetchUserCityAlerts(uid: string): Promise<CityAlert[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'cityAlerts'), where('userId', '==', uid), limit(50))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId || uid),
        email: String(data.email || ''),
        city: String(data.city || ''),
        state: typeof data.state === 'string' ? data.state : undefined,
        createdAtISO: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'cityAlerts');
  }
}

// =====================================================================
// REAL MEMBERS LEADERBOARD, ADMIN STATS & MODERATION QUEUES
// =====================================================================

export async function fetchRealMembersFromFirestore(city?: string): Promise<FirestoreMemberRecord[]> {
  try {
    const q = city
      ? query(collection(db, 'users'), where('city', '==', city), limit(60))
      : query(collection(db, 'users'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          name: String(data.name || 'Builder'),
          username: String(data.username || 'builder'),
          city: String(data.city || 'India'),
          state: typeof data.state === 'string' ? data.state : undefined,
          bio: typeof data.bio === 'string' ? data.bio : undefined,
          role: data.role === 'organiser' ? ('organiser' as const) : ('user' as const),
          rank: (data.rank as UserRank) || 'Pathfinder',
          college: typeof data.college === 'string' ? data.college : undefined,
          points: Number(data.points || 0),
          streakDays: Number(data.streakDays || 0),
        };
      })
      .sort((a, b) => b.points - a.points);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchRealAdminStats(): Promise<AdminRealStats> {
  try {
    const [
      usersSnap,
      citiesSnap,
      totalOppSnap,
      approvedOppSnap,
      pendingOppSnap,
      rejectedOppSnap,
      expiredOppSnap,
      pendingCityReqSnap,
      openReportsSnap,
    ] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(collection(db, 'cities')),
      getCountFromServer(collection(db, 'opportunities')),
      getCountFromServer(query(collection(db, 'opportunities'), where('status', '==', 'approved'))),
      getCountFromServer(query(collection(db, 'opportunities'), where('status', '==', 'pending'))),
      getCountFromServer(query(collection(db, 'opportunities'), where('status', '==', 'rejected'))),
      getCountFromServer(query(collection(db, 'opportunities'), where('status', '==', 'expired'))),
      getCountFromServer(query(collection(db, 'cityRequests'), where('status', '==', 'pending'))),
      getCountFromServer(query(collection(db, 'reports'), where('status', '==', 'open'))),
    ]);

    return {
      totalUsers: usersSnap.data().count,
      totalCities: citiesSnap.data().count,
      totalListings: totalOppSnap.data().count,
      approvedListings: approvedOppSnap.data().count,
      pendingListings: pendingOppSnap.data().count,
      rejectedListings: rejectedOppSnap.data().count,
      expiredListings: expiredOppSnap.data().count,
      pendingCityRequests: pendingCityReqSnap.data().count,
      openReports: openReportsSnap.data().count,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin/stats');
  }
}

export async function fetchReportsForAdmin(): Promise<AbuseReport[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          opportunityId: typeof data.opportunityId === 'string' ? data.opportunityId : undefined,
          targetRef: String(data.targetRef || ''),
          category: String(data.category || 'Spam'),
          details: String(data.details || ''),
          status: data.status === 'reviewed' ? ('reviewed' as const) : ('open' as const),
          createdAtISO: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function updateReportStatusInFirestore(
  reportId: string,
  status: 'open' | 'reviewed'
): Promise<void> {
  if (!isValidDocumentId(reportId)) return;
  try {
    await updateDoc(doc(db, 'reports', reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function fetchWithdrawalsForAdmin(): Promise<WithdrawalRequest[]> {
  try {
    const snap = await getDocs(query(collection(db, 'withdrawals'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId || ''),
          userName: String(data.userName || 'Member'),
          points: Number(data.points || 0),
          amountInr: Number(data.amountInr || 0),
          method: data.method === 'Bank Transfer' ? ('Bank Transfer' as const) : ('UPI' as const),
          destination: String(data.destination || ''),
          status: (data.status as WithdrawalRequest['status']) || 'pending',
          requestedAtISO: timestampToIso(data.createdAt),
          reviewEtaLabel: '3–5 business days',
        };
      })
      .sort((a, b) => new Date(b.requestedAtISO).getTime() - new Date(a.requestedAtISO).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'withdrawals');
  }
}

export async function updateWithdrawalStatusInFirestore(
  withdrawalId: string,
  status: 'approved' | 'rejected'
): Promise<void> {
  if (!isValidDocumentId(withdrawalId)) return;
  try {
    await updateDoc(doc(db, 'withdrawals', withdrawalId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `withdrawals/${withdrawalId}`);
  }
}

export async function fetchFlaggedActivityForAdmin(): Promise<FlaggedActivityItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'flaggedActivity'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId || ''),
        userName: String(data.userName || 'Member'),
        deviceId: String(data.deviceId || 'unknown'),
        reason: String(data.reason || ''),
        severity: (data.severity as FlaggedActivityItem['severity']) || 'low',
        status: (data.status as FlaggedActivityItem['status']) || 'open',
        flaggedAtISO: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'flaggedActivity');
  }
}

export async function updateFlagStatusInFirestore(
  flagId: string,
  status: 'open' | 'cleared' | 'frozen'
): Promise<void> {
  if (!isValidDocumentId(flagId)) return;
  try {
    await updateDoc(doc(db, 'flaggedActivity', flagId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `flaggedActivity/${flagId}`);
  }
}

export async function fetchInvoicesFromFirestore(
  isAdminUser: boolean,
  uid?: string
): Promise<OrganiserInvoice[]> {
  try {
    const q = isAdminUser
      ? query(collection(db, 'invoices'), limit(100))
      : uid
        ? query(collection(db, 'invoices'), where('organiserId', '==', uid), limit(50))
        : null;
    if (!q) return [];
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const budgetInr = Number(data.budgetInr || 0);
      const commissionInr = Number(data.commissionInr || 0);
      const commissionPct = budgetInr > 0 ? Math.round((commissionInr / budgetInr) * 100) : 10;
      return {
        id: d.id,
        opportunityId: String(data.opportunityId || ''),
        opportunityTitle: String(data.opportunityTitle || ''),
        budgetInr,
        commissionPct,
        commissionInr,
        totalChargedInr: Number(data.totalChargedInr || budgetInr + commissionInr),
        status: (data.status as OrganiserInvoice['status']) || 'escrowed',
        createdAtISO: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invoices');
  }
}

export async function fetchEconomyConfigFromFirestore(): Promise<EconomyConfig> {
  try {
    const [configSnap, platformSnap] = await Promise.all([
      getDoc(doc(db, 'config', 'economy')),
      getDoc(doc(db, 'settings', 'platform')),
    ]);
    const cData = configSnap.exists() ? configSnap.data() : {};
    const pData = platformSnap.exists() ? platformSnap.data() : {};
    const resolvedCommission =
      typeof pData.platformCommissionPct === 'number'
        ? pData.platformCommissionPct
        : typeof pData.commissionRatePct === 'number'
          ? pData.commissionRatePct
          : typeof cData.platformCommissionPct === 'number'
            ? cData.platformCommissionPct
            : DEFAULT_ECONOMY_CONFIG.platformCommissionPct;

    return {
      dailyLoginPts: Number(cData.dailyLoginPts ?? DEFAULT_ECONOMY_CONFIG.dailyLoginPts),
      missionMinPts: Number(cData.missionMinPts ?? DEFAULT_ECONOMY_CONFIG.missionMinPts),
      missionMaxPts: Number(cData.missionMaxPts ?? DEFAULT_ECONOMY_CONFIG.missionMaxPts),
      eventAttendancePts: Number(cData.eventAttendancePts ?? DEFAULT_ECONOMY_CONFIG.eventAttendancePts),
      profileCompletedPts: Number(cData.profileCompletedPts ?? DEFAULT_ECONOMY_CONFIG.profileCompletedPts),
      referralBonusPts: Number(cData.referralBonusPts ?? DEFAULT_ECONOMY_CONFIG.referralBonusPts),
      dailyActivityCapPts: Number(cData.dailyActivityCapPts ?? DEFAULT_ECONOMY_CONFIG.dailyActivityCapPts),
      monthlyActivityCapPts: Number(cData.monthlyActivityCapPts ?? DEFAULT_ECONOMY_CONFIG.monthlyActivityCapPts),
      minWithdrawalPts: Number(cData.minWithdrawalPts ?? DEFAULT_ECONOMY_CONFIG.minWithdrawalPts),
      pointsPerTenInr: Number(cData.pointsPerTenInr ?? DEFAULT_ECONOMY_CONFIG.pointsPerTenInr),
      platformCommissionPct: Number(resolvedCommission),
      totalPointsIssued: Number(cData.totalPointsIssued ?? 0),
      withdrawalSlaLabel: String(cData.withdrawalSlaLabel ?? DEFAULT_ECONOMY_CONFIG.withdrawalSlaLabel),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'config/economy | settings/platform');
  }
}

export async function fetchAllWalletsTotalPointsForAdmin(): Promise<number> {
  try {
    const snap = await getDocs(query(collection(db, 'wallets'), limit(500)));
    return snap.docs.reduce((sum, d) => sum + Number(d.data().points || 0), 0);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'wallets');
  }
}

export async function saveAdminPlanConfigToFirestore(plans: AdminPlanConfig[]): Promise<void> {
  try {
    await setDoc(
      doc(db, 'settings', 'plans'),
      {
        plans,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/plans');
  }
}

export async function moderateAdminPromotionInFirestore(
  promoId: string,
  patch: Partial<{ status: AdminPromotionItem['status']; priceInr: number; scheduledDate: string }>
): Promise<void> {
  if (!isValidDocumentId(promoId)) return;
  try {
    await updateDoc(doc(db, 'promotions', promoId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `promotions/${promoId}`);
  }
}

export async function fetchRealAdminRevenueData(): Promise<AdminRevenueState> {
  try {
    const [invoicesSnap, withdrawalsSnap, promosSnap, plansSnap] = await Promise.all([
      getDocs(query(collection(db, 'invoices'), limit(200))),
      getDocs(query(collection(db, 'withdrawals'), limit(100))),
      getDocs(query(collection(db, 'promotions'), limit(50))),
      getDoc(doc(db, 'settings', 'plans')),
    ]);

    const invoices = invoicesSnap.docs.map((d) => d.data());
    const withdrawals = withdrawalsSnap.docs.map((d) => d.data());
    const promotions: AdminPromotionItem[] = promosSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        kind: data.kind === 'sponsored-challenge' ? 'sponsored-challenge' : 'featured-listing',
        title: String(data.title || 'Untitled Promotion'),
        organiserName: String(data.organiserName || 'Organiser'),
        priceInr: Number(data.priceInr || 0),
        status: (data.status as 'pending' | 'approved' | 'rejected') || 'pending',
        scheduledDate: String(data.scheduledDate || new Date().toISOString().slice(0, 10)),
      };
    });

    const monthlyMap: Record<string, { sortKey: number; point: AdminMonthlyRevenuePoint }> = {};

    const ensureBucket = (iso: string) => {
      const dt = new Date(iso);
      const valid = !Number.isNaN(dt.getTime()) ? dt : new Date();
      const key = `${valid.getFullYear()}-${String(valid.getMonth() + 1).padStart(2, '0')}`;
      const mLabel = valid.toLocaleString('en-US', { month: 'short' });
      if (!monthlyMap[key]) {
        monthlyMap[key] = {
          sortKey: valid.getFullYear() * 100 + valid.getMonth(),
          point: { month: mLabel, subscriptions: 0, promoted: 0, verification: 0, commission: 0, total: 0 },
        };
      }
      return monthlyMap[key].point;
    };

    invoices.forEach((inv) => {
      const iso = timestampToIso(inv.createdAt);
      const bucket = ensureBucket(iso);
      const comm = Number(inv.commissionInr || 0);
      bucket.commission += comm;
      bucket.total += comm;
    });

    promotions
      .filter((pr) => pr.status === 'approved' && pr.priceInr > 0)
      .forEach((pr) => {
        const bucket = ensureBucket(pr.scheduledDate);
        bucket.promoted += pr.priceInr;
        bucket.total += pr.priceInr;
      });

    const monthlySeries = Object.values(monthlyMap)
      .sort((a, b) => a.sortKey - b.sortKey)
      .map((entry) => entry.point);

    const payouts: AdminPayoutItem[] = withdrawals.map((w) => ({
      id: String(w.id || ''),
      recipientName: String(w.userName || 'Member'),
      recipientType: 'user',
      reason: `Point redemption (${w.points || 0} pts)`,
      amountInr: Number(w.amountInr || 0),
      status: (w.status as 'pending' | 'approved' | 'rejected') || 'pending',
      requestedAtISO: timestampToIso(w.createdAt),
    }));

    const storedPlans = plansSnap.exists() && Array.isArray(plansSnap.data()?.plans)
      ? (plansSnap.data()!.plans as AdminPlanConfig[])
      : null;

    const plans: AdminPlanConfig[] = storedPlans || [
      { id: 'free', name: 'Free Starter', tagline: 'Community & student clubs', priceInr: 0, features: ['Up to 3 listings/mo', 'Privacy QR passes'], subscribers: 0 },
      { id: 'pro', name: 'Pro Organiser', tagline: 'For active chapters & scaling series', priceInr: 1499, features: ['Unlimited listings', '7-day analytics', 'Verified organiser badge'], subscribers: 0 },
      { id: 'institution', name: 'Institution & Campus', tagline: 'For universities & incubators', priceInr: 6999, features: ['Multi-chapter seats', 'Custom certificate branding'], subscribers: 0 },
    ];

    return {
      monthlySeries,
      plans,
      promotions,
      payouts,
      rewardsFulfillmentCostInr: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invoices | withdrawals | promotions | settings/plans');
  }
}

export async function createUserNotificationInFirestore(
  targetUid: string,
  payload: {
    type: 'registration' | 'reminder' | 'match' | 'badge' | 'message';
    title: string;
    body: string;
    opportunityId?: string;
  }
): Promise<void> {
  if (!isValidDocumentId(targetUid)) return;
  const notifId = `notif_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'users', targetUid, 'notifications', notifId), {
      id: notifId,
      type: payload.type,
      title: sanitizeText(payload.title, 160),
      body: sanitizeText(payload.body, 500),
      opportunityId: payload.opportunityId || '',
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${targetUid}/notifications/${notifId}`);
  }
}

export async function fetchUserNotificationsFromFirestore(uid: string): Promise<
  {
    id: string;
    type: 'registration' | 'reminder' | 'match' | 'badge' | 'message';
    title: string;
    body: string;
    timestampISO: string;
    read: boolean;
    opportunityId?: string;
  }[]
> {
  if (!isValidDocumentId(uid)) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'notifications'), orderBy('createdAt', 'desc'), limit(40))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        type: (data.type as 'registration' | 'reminder' | 'match' | 'badge' | 'message') || 'match',
        title: String(data.title || 'Notification'),
        body: String(data.body || ''),
        timestampISO: timestampToIso(data.createdAt),
        read: Boolean(data.read),
        opportunityId: typeof data.opportunityId === 'string' && data.opportunityId ? data.opportunityId : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/notifications`);
  }
}

export async function markAllUserNotificationsReadInFirestore(
  uid: string,
  unreadIds: string[]
): Promise<void> {
  if (!isValidDocumentId(uid) || unreadIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    unreadIds.slice(0, 50).forEach((id) => {
      if (isValidDocumentId(id)) {
        batch.update(doc(db, 'users', uid, 'notifications', id), { read: true });
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications`);
  }
}

export interface WalletAwardResult {
  success: boolean;
  pointsGranted: number;
  message: string;
  capped?: boolean;
  newTotalPoints?: number;
  dailyPoints?: number;
  dailyDate?: string;
}

function toMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function awardPointsToUserWallet(
  uid: string,
  pointsToAdd: number,
  isAdminOverride = false
): Promise<WalletAwardResult> {
  const roundedDelta = Math.round(pointsToAdd);
  if (!isAdminOverride && roundedDelta <= 0) {
    return { success: true, pointsGranted: 0, message: 'No points added' };
  }

  const walletRef = doc(db, 'wallets', uid);
  const now = Date.now();
  const todayKey = new Date().toISOString().slice(0, 10);

  try {
    const snap = await getDoc(walletRef);
    let currentPoints = 0;
    let lastAwardAtMs = 0;
    let dailyPoints = 0;
    let dailyDate = todayKey;

    if (snap.exists()) {
      const data = snap.data();
      currentPoints = Number(data.points || 0);
      lastAwardAtMs = toMillis(data.lastAwardAt);
      dailyDate = String(data.dailyDate || todayKey);
      dailyPoints = dailyDate === todayKey ? Number(data.dailyPoints || 0) : 0;
    }

    if (!isAdminOverride) {
      if (snap.exists() && lastAwardAtMs > 0 && now - lastAwardAtMs < 10000) {
        return {
          success: false,
          pointsGranted: 0,
          message: 'Please wait 10 seconds between point awards',
          capped: false,
          newTotalPoints: currentPoints,
          dailyPoints,
          dailyDate: todayKey,
        };
      }

      if (dailyPoints >= 150) {
        return {
          success: false,
          pointsGranted: 0,
          message: 'Daily limit reached',
          capped: true,
          newTotalPoints: currentPoints,
          dailyPoints,
          dailyDate: todayKey,
        };
      }

      const remainingCap = 150 - dailyPoints;
      const actualAdd = Math.min(roundedDelta, remainingCap, 50);
      if (actualAdd <= 0) {
        return {
          success: false,
          pointsGranted: 0,
          message: 'Daily limit reached',
          capped: true,
          newTotalPoints: currentPoints,
          dailyPoints,
          dailyDate: todayKey,
        };
      }

      const nextPoints = currentPoints + actualAdd;
      const nextDaily = dailyPoints + actualAdd;

      await setDoc(walletRef, {
        points: nextPoints,
        lastAwardAt: serverTimestamp(),
        dailyPoints: nextDaily,
        dailyDate: todayKey,
        updatedAt: serverTimestamp(),
      });

      return {
        success: true,
        pointsGranted: actualAdd,
        message: nextDaily >= 150 ? 'Daily limit reached' : `Awarded +${actualAdd} points`,
        capped: nextDaily >= 150,
        newTotalPoints: nextPoints,
        dailyPoints: nextDaily,
        dailyDate: todayKey,
      };
    } else {
      const nextPoints = Math.max(0, currentPoints + roundedDelta);
      await setDoc(walletRef, {
        points: nextPoints,
        lastAwardAt: serverTimestamp(),
        dailyPoints,
        dailyDate: todayKey,
        updatedAt: serverTimestamp(),
      });
      return {
        success: true,
        pointsGranted: roundedDelta,
        message: `Admin adjusted wallet to ${nextPoints} points`,
        capped: false,
        newTotalPoints: nextPoints,
        dailyPoints,
        dailyDate: todayKey,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallets/${uid}`);
  }
}

export async function setWalletPointsAsAdmin(
  uid: string,
  targetPoints: number,
  rank?: UserRank
): Promise<number> {
  const walletRef = doc(db, 'wallets', uid);
  const todayKey = new Date().toISOString().slice(0, 10);
  const cleanPoints = Math.max(0, Math.round(targetPoints));

  try {
    const snap = await getDoc(walletRef);
    const existing = snap.exists() ? snap.data() : {};
    const existingDate = String(existing.dailyDate || todayKey);
    const existingDaily = existingDate === todayKey ? Number(existing.dailyPoints || 0) : 0;

    await setDoc(walletRef, {
      points: cleanPoints,
      lastAwardAt: serverTimestamp(),
      dailyPoints: existingDaily,
      dailyDate: todayKey,
      updatedAt: serverTimestamp(),
    });

    if (rank) {
      await updateDoc(doc(db, 'users', uid), {
        rank,
        updatedAt: serverTimestamp(),
      });
    }

    return cleanPoints;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallets/${uid}`);
  }
}

export async function logAdminActionToFirestore(adminEmail: string, action: string): Promise<void> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'audit_log', logId), {
      id: logId,
      adminEmail: sanitizeText(adminEmail, 160),
      action: sanitizeText(action, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `audit_log/${logId}`);
  }
}

export async function fetchAuditLogsFromFirestore(): Promise<
  { id: string; timestamp: string; action: string; admin: string }[]
> {
  try {
    const snap = await getDocs(
      query(collection(db, 'audit_log'), orderBy('createdAt', 'desc'), limit(50))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        timestamp: new Date(timestampToIso(data.createdAt)).toLocaleTimeString(),
        action: String(data.action || ''),
        admin: String(data.adminEmail || 'admin'),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'audit_log');
  }
}


