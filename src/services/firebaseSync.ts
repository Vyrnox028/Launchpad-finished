import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AbuseReport,
  EconomyConfig,
  FeedbackSubmission,
  MentorBooking,
  OrganiserInvoice,
  UserProfile,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/launchpad';
import { getOrCreateDeviceId, isValidDocumentId, sanitizeMultilineText, sanitizeText } from '../utils/security';

export async function syncUserProfileToFirestore(
  user: FirebaseUser,
  profile: UserProfile
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = user.uid;
  const publicPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  try {
    const existingPublic = await getDoc(doc(db, 'users', uid));
    const safeUsername =
      sanitizeText(profile.username || 'launchpad_user', 40).replace(/[^a-zA-Z0-9_.-]/g, '') ||
      `user_${uid.slice(0, 6)}`;

    const basePublic = {
      uid,
      name: sanitizeText(profile.name || user.displayName || 'Builder', 80),
      username: safeUsername.length >= 2 ? safeUsername : `${safeUsername}_lp`,
      city: sanitizeText(profile.city || 'Bengaluru', 60),
      bio: sanitizeMultilineText(profile.bio || '', 400),
      role: profile.role === 'organiser' ? 'organiser' : 'user',
      rank: sanitizeText(profile.rank || 'Pathfinder', 32),
      college: sanitizeText(profile.college || 'Independent Builder', 120),
      points: Math.max(0, Math.round(profile.points || 0)),
      pendingPoints: Math.max(0, Math.round(profile.pendingPoints || 0)),
      streakDays: Math.max(0, Math.round(profile.streakDays || 0)),
      updatedAt: serverTimestamp(),
    };

    if (!existingPublic.exists()) {
      await setDoc(doc(db, 'users', uid), {
        ...basePublic,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        doc(db, 'users', uid),
        {
          ...basePublic,
          role: existingPublic.data()?.role || basePublic.role,
          createdAt: existingPublic.data()?.createdAt || serverTimestamp(),
        },
        { merge: true }
      );
    }

    await setDoc(
      doc(db, 'users', uid, 'private', 'info'),
      {
        uid,
        email: sanitizeText(user.email || profile.email || 'unknown@launchpad.app', 160),
        phone: sanitizeText(profile.phone || '', 32),
        deviceId: getOrCreateDeviceId(),
        dailyEarnedPts: Math.max(0, Math.round(profile.dailyEarnedPts || 0)),
        monthlyEarnedPts: Math.max(0, Math.round(profile.monthlyEarnedPts || 0)),
        lastAccrualDate: profile.lastAccrualDate || new Date().toISOString().slice(0, 10),
        profileBonusClaimed: Boolean(profile.profileBonusClaimed),
        referralClaimed: Boolean(profile.referralClaimed),
        accountFrozen: Boolean(profile.accountFrozen),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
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
