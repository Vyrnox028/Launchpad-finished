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
): Promise<{ role: UserRole; points: number } | void> {
  const uid = user.uid;
  const userEmail = (user.email || profile.email || '').toLowerCase().trim();
  const isAdminEmail = userEmail === 'vyrnox028@gmail.com';
  const publicPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  try {
    const userRef = doc(db, 'users', uid);
    const existingPublic = await getDoc(userRef);
    const safeUsername =
      sanitizeText(profile.username || 'launchpad_user', 40).replace(/[^a-zA-Z0-9_.-]/g, '') ||
      `user_${uid.slice(0, 6)}`;
    const resolvedCity = resolveIndiaCity(profile.city || '');

    if (!existingPublic.exists()) {
      const initialRole: UserRole = isAdminEmail ? 'admin' : 'user';
      const initialDoc = {
        uid,
        name: sanitizeText(profile.name || user.displayName || userEmail.split('@')[0] || 'Builder', 80),
        email: userEmail,
        username: safeUsername.length >= 2 ? safeUsername : `${safeUsername}_lp`,
        city: sanitizeText(profile.city || 'Bengaluru', 60),
        state: sanitizeText(profile.state || resolvedCity?.state || '', 80),
        bio: sanitizeMultilineText(profile.bio || '', 400),
        role: initialRole,
        rank: sanitizeText(profile.rank || 'Pathfinder', 32),
        college: sanitizeText(profile.college || 'Independent Builder', 120),
        points: 0,
        pendingPoints: 0,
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
          dailyEarnedPts: 0,
          monthlyEarnedPts: 0,
          lastAccrualDate: new Date().toISOString().slice(0, 10),
          profileBonusClaimed: false,
          referralClaimed: false,
          accountFrozen: false,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      return { role: initialRole, points: 0 };
    } else {
      const existingData = existingPublic.data();
      const currentRole: UserRole = isAdminEmail ? 'admin' : (existingData?.role || 'user');
      const currentPoints = typeof existingData?.points === 'number' ? existingData.points : 0;

      await setDoc(
        userRef,
        {
          name: sanitizeText(profile.name || user.displayName || existingData?.name || 'Builder', 80),
          email: userEmail,
          username: existingData?.username || safeUsername,
          city: sanitizeText(profile.city || existingData?.city || 'Bengaluru', 60),
          state: sanitizeText(profile.state || existingData?.state || resolvedCity?.state || '', 80),
          bio: sanitizeMultilineText(profile.bio || existingData?.bio || '', 400),
          college: sanitizeText(profile.college || existingData?.college || 'Independent Builder', 120),
          role: currentRole,
          points: currentPoints,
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

      return { role: currentRole, points: currentPoints };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${publicPath} | ${privatePath}`);
  }
}

export async function saveEconomyConfigToFirestore(config: EconomyConfig): Promise<void> {
  const path = 'config/economy';
  try {
    await setDoc(doc(db, 'config', 'economy'), {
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
    });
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
    await setDoc(doc(db, 'reports', report.id), {
      id: report.id,
      reporterUid: uid,
      targetRef: sanitizeText(report.targetRef, 120),
      category: sanitizeText(report.category, 48),
      details: sanitizeMultilineText(report.details, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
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
      : query(collection(db, 'users'), orderBy('points', 'desc'), limit(60));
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
    const snap = await getDoc(doc(db, 'config', 'economy'));
    if (snap.exists()) {
      const d = snap.data();
      return {
        dailyLoginPts: Number(d.dailyLoginPts ?? DEFAULT_ECONOMY_CONFIG.dailyLoginPts),
        missionMinPts: Number(d.missionMinPts ?? DEFAULT_ECONOMY_CONFIG.missionMinPts),
        missionMaxPts: Number(d.missionMaxPts ?? DEFAULT_ECONOMY_CONFIG.missionMaxPts),
        eventAttendancePts: Number(d.eventAttendancePts ?? DEFAULT_ECONOMY_CONFIG.eventAttendancePts),
        profileCompletedPts: Number(d.profileCompletedPts ?? DEFAULT_ECONOMY_CONFIG.profileCompletedPts),
        referralBonusPts: Number(d.referralBonusPts ?? DEFAULT_ECONOMY_CONFIG.referralBonusPts),
        dailyActivityCapPts: Number(d.dailyActivityCapPts ?? DEFAULT_ECONOMY_CONFIG.dailyActivityCapPts),
        monthlyActivityCapPts: Number(d.monthlyActivityCapPts ?? DEFAULT_ECONOMY_CONFIG.monthlyActivityCapPts),
        minWithdrawalPts: Number(d.minWithdrawalPts ?? DEFAULT_ECONOMY_CONFIG.minWithdrawalPts),
        pointsPerTenInr: Number(d.pointsPerTenInr ?? DEFAULT_ECONOMY_CONFIG.pointsPerTenInr),
        platformCommissionPct: Number(d.platformCommissionPct ?? DEFAULT_ECONOMY_CONFIG.platformCommissionPct),
        totalPointsIssued: Number(d.totalPointsIssued ?? DEFAULT_ECONOMY_CONFIG.totalPointsIssued),
        withdrawalSlaLabel: String(d.withdrawalSlaLabel ?? DEFAULT_ECONOMY_CONFIG.withdrawalSlaLabel),
      };
    }
    return DEFAULT_ECONOMY_CONFIG;
  } catch (error) {
    return DEFAULT_ECONOMY_CONFIG;
  }
}

export async function fetchRealAdminRevenueData(): Promise<AdminRevenueState> {
  try {
    const invoicesSnap = await getDocs(query(collection(db, 'invoices'), limit(200)));
    const withdrawalsSnap = await getDocs(query(collection(db, 'withdrawals'), limit(100)));
    const promosSnap = await getDocs(query(collection(db, 'promotions'), limit(50)));

    const invoices = invoicesSnap.docs.map((d) => d.data());
    const withdrawals = withdrawalsSnap.docs.map((d) => d.data());

    const monthlyMap: Record<string, AdminMonthlyRevenuePoint> = {};

    invoices.forEach((inv) => {
      const iso = timestampToIso(inv.createdAt);
      const mLabel = new Date(iso).toLocaleString('en-US', { month: 'short' });
      if (!monthlyMap[mLabel]) {
        monthlyMap[mLabel] = { month: mLabel, subscriptions: 0, promoted: 0, verification: 0, commission: 0, total: 0 };
      }
      const comm = Number(inv.commissionInr || 0);
      monthlyMap[mLabel].commission += comm;
      monthlyMap[mLabel].total += comm + Number(inv.budgetInr || 0);
    });

    const monthlySeries = Object.values(monthlyMap);

    const payouts: AdminPayoutItem[] = withdrawals.map((w) => ({
      id: String(w.id || ''),
      recipientName: String(w.userName || 'Member'),
      recipientType: 'user',
      reason: `Point redemption (${w.points || 0} pts)`,
      amountInr: Number(w.amountInr || 0),
      status: (w.status as 'pending' | 'approved' | 'rejected') || 'pending',
      requestedAtISO: timestampToIso(w.createdAt),
    }));

    const promotions: AdminPromotionItem[] = promosSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        kind: data.kind === 'sponsored-challenge' ? 'sponsored-challenge' : 'featured-listing',
        title: String(data.title || 'Untitled Promotion'),
        organiserName: String(data.organiserName || 'Organiser'),
        priceInr: Number(data.priceInr || 499),
        status: (data.status as 'pending' | 'approved' | 'rejected') || 'pending',
        scheduledDate: String(data.scheduledDate || new Date().toISOString().slice(0, 10)),
      };
    });

    return {
      monthlySeries,
      plans: [
        { id: 'free', name: 'Free Starter', tagline: 'Community & student clubs', priceInr: 0, features: ['Up to 3 listings/mo', 'Privacy QR passes'], subscribers: 0 },
        { id: 'pro', name: 'Pro Organiser', tagline: 'For active chapters & scaling series', priceInr: 1499, features: ['Unlimited listings', '7-day analytics', 'Verified organiser badge'], subscribers: 0 },
        { id: 'institution', name: 'Institution & Campus', tagline: 'For universities & incubators', priceInr: 6999, features: ['Multi-chapter seats', 'Custom certificate branding'], subscribers: 0 },
      ],
      promotions,
      payouts,
      rewardsFulfillmentCostInr: 0,
    };
  } catch (error) {
    return {
      monthlySeries: [],
      plans: [
        { id: 'free', name: 'Free Starter', tagline: 'Community & student clubs', priceInr: 0, features: ['Up to 3 listings/mo'], subscribers: 0 },
        { id: 'pro', name: 'Pro Organiser', tagline: 'For active chapters', priceInr: 1499, features: ['Unlimited listings'], subscribers: 0 },
        { id: 'institution', name: 'Institution', tagline: 'For universities', priceInr: 6999, features: ['Multi-chapter seats'], subscribers: 0 },
      ],
      promotions: [],
      payouts: [],
      rewardsFulfillmentCostInr: 0,
    };
  }
}

