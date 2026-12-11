import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  BadgeCheck,
  BellRing,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Flag,
  GitCompare,
  Lock,
  MapPin,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import { PAID_CATEGORY_LABELS, formatCurrencyAmount } from '../data/earningData';
import {
  CurrencyCode,
  DeadlineReminderLead,
  LanguageCode,
  MentorBooking,
  Opportunity,
  OpportunityMatch,
  RegistrationRecord,
  UserProfile,
} from '../types/launchpad';
import {
  downloadOpportunityICS,
  getGoogleCalendarUrl,
  shareOpportunity,
} from '../utils/calendar';
import { CategoryCoverIllustration, getOpportunityCoverGradient } from '../utils/coverArtwork';
import { formatDeadlineCountdown } from '../utils/matching';
import { enrichOpportunity } from '../utils/opportunityEnrichment';
import { MatchRing } from './MatchRing';
import { QrCodeSvg } from './QrCodeSvg';

interface OpportunityDetailsModalProps {
  match: OpportunityMatch;
  allMatches: OpportunityMatch[];
  profile: UserProfile;
  isSaved: boolean;
  isRegistered: boolean;
  isCompared: boolean;
  isReported: boolean;
  registrationRecord?: RegistrationRecord;
  mentorBookings?: MentorBooking[];
  deadlineReminder?: DeadlineReminderLead;
  language: LanguageCode;
  reducedMotion: boolean;
  currency?: CurrencyCode;
  onClose: () => void;
  onSelectOpportunity: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSetDeadlineReminder?: (oppId: string, lead: DeadlineReminderLead) => void;
  onRegister: (record: RegistrationRecord, spentPointsForPriority: number) => void;
  onBookMentorSession?: (opp: Opportunity, slotLabel: string) => void;
  onRescheduleMentorBooking?: (bookingId: string, newSlotLabel: string) => void;
  onReportListing: (id: string, reason: string) => void;
  onAskOrganiser?: (opp: Opportunity, question: string) => void;
  onShareSuccess?: () => void;
  onToast: (msg: string) => void;
}

export const OpportunityDetailsModal: React.FC<OpportunityDetailsModalProps> = ({
  match,
  allMatches,
  profile,
  isSaved,
  isRegistered,
  isCompared,
  isReported,
  registrationRecord,
  mentorBookings = [],
  deadlineReminder,
  language,
  reducedMotion,
  currency = 'INR',
  onClose,
  onSelectOpportunity,
  onToggleSave,
  onToggleCompare,
  onSetDeadlineReminder,
  onRegister,
  onBookMentorSession,
  onRescheduleMentorBooking,
  onReportListing,
  onAskOrganiser,
  onShareSuccess,
  onToast,
}) => {
  const { settings, formatDistance } = useSettings();
  const { play } = useSound();
  const opportunity = enrichOpportunity(match.opportunity);
  const { score, breakdown, matchedSkills, missingSkills, distanceKm } = match;
  const countdown = formatDeadlineCountdown(opportunity.deadlineISO);

  const [showRegisterFlow, setShowRegisterFlow] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [showVerifiedInfo, setShowVerifiedInfo] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading details');
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [questionInput, setQuestionInput] = useState('');
  const [questionSent, setQuestionSent] = useState(false);
  const [selectedMentorSlot, setSelectedMentorSlot] = useState<string>(
    () => opportunity.mentorSessionMeta?.slots?.[0] || 'Sat, Dec 14 · 11:00 AM IST'
  );
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const existingMentorBooking = useMemo(
    () =>
      mentorBookings.find(
        (b) => b.opportunityId === opportunity.id && b.status !== 'cancelled'
      ),
    [mentorBookings, opportunity.id]
  );

  const [shareEmail, setShareEmail] = useState(!profile.privacy.hideEmail);
  const [sharePhone, setSharePhone] = useState(!profile.privacy.hidePhone);
  const [shareSkills, setShareSkills] = useState(true);
  const [usePriorityBoost, setUsePriorityBoost] = useState(profile.priorityPassBalance > 0);
  const [note, setNote] = useState('');

  const hasDiscountPerk = !opportunity.isFree && profile.redeemedPerks.includes('fee-discount');
  const canUsePriority = profile.priorityPassBalance > 0 || profile.points >= 50;
  const coverGradient = getOpportunityCoverGradient(opportunity.id, opportunity.category);

  const ticketCode =
    registrationRecord?.ticketCode || `LP-${opportunity.id.slice(-4).toUpperCase()}-${profile.referralCode.slice(-4)}`;

  const similar = useMemo(() => {
    return allMatches
      .filter(
        (m) =>
          m.opportunity.id !== opportunity.id &&
          (m.opportunity.category === opportunity.category ||
            m.opportunity.city === opportunity.city)
      )
      .slice(0, 3);
  }, [allMatches, opportunity.id, opportunity.category, opportunity.city]);

  const handleConfirmRegister = () => {
    const spentPoints = usePriorityBoost && profile.priorityPassBalance === 0 ? 50 : 0;
    const record: RegistrationRecord = {
      id: `reg-${Date.now()}`,
      ticketCode: `LP-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now().toString().slice(-3)}`,
      opportunityId: opportunity.id,
      opportunityTitle: opportunity.title,
      organiserId: opportunity.organiser.id,
      registeredAtISO: new Date().toISOString(),
      status: 'upcoming',
      sharedFields: {
        name: profile.name,
        email: shareEmail ? profile.email : null,
        phone: sharePhone ? profile.phone : null,
        city: profile.city,
        skills: shareSkills ? profile.skills : [],
      },
      note: note.trim() || undefined,
      priorityBoosted: usePriorityBoost && canUsePriority,
      discountApplied: hasDiscountPerk,
    };

    play('register');
    onRegister(record, spentPoints);
    setRegistrationComplete(true);

    if (!reducedMotion && settings.animations.confetti) {
      confetti({
        particleCount: 85,
        spread: 72,
        origin: { y: 0.65 },
        colors: ['#7C3AED', '#EC4899', '#2DD4BF', '#FACC15'],
      });
    }
  };

  const handleShare = async () => {
    play('tap');
    const result = await shareOpportunity(opportunity);
    onShareSuccess?.();
    onToast(
      result === 'shared'
        ? 'Shared opportunity! (+15 pts)'
        : 'Link copied to clipboard (+15 pts)'
    );
  };

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim()) return;
    play('messageSend');
    onAskOrganiser?.(opportunity, questionInput.trim());
    setQuestionInput('');
    setQuestionSent(true);
    onToast(`Question sent to ${opportunity.organiser.name}! Check Inbox for reply.`);
  };

  const eventDateFormatted = new Date(opportunity.dateISO).toLocaleString(
    language === 'hi' ? 'hi-IN' : 'en-IN',
    { dateStyle: 'full', timeStyle: 'short' }
  );

  const spotsLeft = Math.max(0, opportunity.totalSpots - opportunity.registeredCount);
  const mapsDirectionsUrl = `https://www.openstreetmap.org/?mlat=${opportunity.lat}&mlon=${opportunity.lng}#map=15/${opportunity.lat}/${opportunity.lng}`;

  const gallerySlides = [
    { label: 'Main Venue & Theme Banner', subtitle: `${opportunity.venue} · ${opportunity.city}` },
    { label: 'Hands-On Workspace & Mentorship', subtitle: `${opportunity.durationHours}h interactive format` },
    { label: 'Demo Showcase & Community Circle', subtitle: `${opportunity.registeredCount}+ peers attending` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opp-detail-title"
    >
      <motion.div
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-slate-900/15 bg-[#F8FAFC] shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14]"
      >
        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto">
          {/* Interactive Hero Gallery Cover */}
          <div
            className="relative p-6 sm:p-8 text-white overflow-hidden"
            style={{ background: coverGradient }}
          >
            <CategoryCoverIllustration category={opportunity.category} seedId={`${opportunity.id}-${galleryIdx}`} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/35 to-black/15" />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-white/90">
                  {opportunity.category} · <span className="capitalize">{opportunity.eventType}</span> · {opportunity.priceLabel}
                </span>
                {opportunity.isPaidOpportunity && opportunity.paidAmountInr && (
                  <span className="rounded-md bg-emerald-400 px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold text-slate-950">
                    {opportunity.paidCategory
                      ? PAID_CATEGORY_LABELS[opportunity.paidCategory]
                      : 'Paid'}{' '}
                    · {formatCurrencyAmount(opportunity.paidAmountInr, currency)}
                  </span>
                )}
                {opportunity.verifiedSource && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-400/20 border border-emerald-400/40 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                    <ShieldCheck className="w-3 h-3" />
                    Verified source
                  </span>
                )}
                {opportunity.status && opportunity.status !== 'approved' && (
                  <span className="rounded-md bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[11px] font-bold text-amber-200 capitalize">
                    {opportunity.status === 'pending' ? 'Pending approval' : opportunity.status}
                  </span>
                )}
                {opportunity.paymentStatus && (
                  <span className="rounded-md bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white">
                    {opportunity.paymentStatus}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  onClose();
                }}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md hover:bg-black/50"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative z-10 mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 id="opp-detail-title" className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                  {opportunity.title}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span className="font-mono-tabular">{countdown.label}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Users className="w-3.5 h-3.5" />
                    {opportunity.registeredCount} {t(language, 'registeredCount')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[#2DD4BF]">{spotsLeft} spots left</span>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-black/35 px-3.5 py-2 backdrop-blur-md shrink-0 self-start sm:self-auto">
                <MatchRing score={score} size={46} reducedMotion={reducedMotion} />
                <div className="text-xs">
                  <div className="font-semibold text-white">Profile Match</div>
                  <div className="text-white/75 font-mono-tabular">
                    {breakdown.interests}I · {breakdown.skills}S · {breakdown.city}C · {breakdown.preferences}P
                  </div>
                </div>
              </div>
            </div>

            {/* Gallery Slide Switcher */}
            <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/30 px-3 py-2 text-[11px] backdrop-blur-md">
              <span>{gallerySlides[galleryIdx].label} — {gallerySlides[galleryIdx].subtitle}</span>
              <div className="flex items-center gap-1.5">
                {gallerySlides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      play('tick');
                      setGalleryIdx(idx);
                    }}
                    className={`h-2 rounded-full transition-all ${
                      idx === galleryIdx ? 'w-5 bg-[#2DD4BF]' : 'w-2 bg-white/40'
                    }`}
                    aria-label={`View gallery slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Main Details */}
          <div className="space-y-6 p-5 sm:p-7">
            {/* Quick Action Strip + "Going" Avatar Stack */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    play(isSaved ? 'chipDeselect' : 'save');
                    onToggleSave(opportunity.id);
                  }}
                  className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${
                    isSaved
                      ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#CA8A04] dark:text-[#FACC15]'
                      : 'border-slate-900/15 bg-white text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  <span>{isSaved ? t(language, 'saved') : t(language, 'save')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    play('tap');
                    onToggleCompare(opportunity.id);
                  }}
                  className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${
                    isCompared
                      ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE]'
                      : 'border-slate-900/15 bg-white text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]'
                  }`}
                >
                  <GitCompare className="w-4 h-4" />
                  <span>{isCompared ? 'In Compare' : t(language, 'compare')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs font-semibold text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{t(language, 'share')}</span>
                </button>
              </div>

              {/* Real Registered Count & Report Action */}
              <div className="flex items-center gap-2 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  <Users className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>{opportunity.registeredCount} going</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowReportForm((v) => !v)}
                  className="ml-2 inline-flex items-center gap-1 text-slate-900/65 hover:text-rose-500 dark:text-[#94A3B8] font-medium"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{isReported ? 'Reported' : 'Report this listing'}</span>
                </button>
              </div>
            </div>

            {showReportForm && !isReported && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Report this listing for review</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Misleading details', 'Spam or unverified', 'Safety concern'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReportReason(r)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                        reportReason === r
                          ? 'bg-rose-600 text-white'
                          : 'bg-white/80 text-slate-800 dark:bg-white/10 dark:text-slate-200'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    play('warning');
                    onReportListing(opportunity.id, reportReason);
                    setShowReportForm(false);
                  }}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Submit Report
                </button>
              </div>
            )}

            {/* Schedule & Location + Map Directions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-slate-800/90 dark:bg-slate-900/60">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900/60 dark:text-[#94A3B8]">
                  <Calendar className="w-4 h-4 text-[#EC4899]" />
                  <span>Date & Duration ({opportunity.durationHours}h)</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {eventDateFormatted}
                </p>
              </div>

              <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-slate-800/90 dark:bg-slate-900/60">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900/60 dark:text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#2DD4BF]" />
                    <span>Location ({opportunity.mode})</span>
                  </span>
                  <a
                    href={mapsDirectionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0284C7] dark:text-[#38BDF8] hover:underline"
                  >
                    <span>Directions</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {opportunity.venue}, {opportunity.city}
                  {distanceKm !== null && opportunity.mode === 'in-person'
                    ? ` · ${formatDistance(distanceKm)} away`
                    : ''}
                </p>
              </div>
            </div>

            {/* Deadline Reminder & Add to Calendar (.ics) Bar */}
            <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  <BellRing className={`w-4 h-4 ${deadlineReminder ? 'text-[#F97316]' : 'text-[#FACC15]'}`} />
                  <span>Remind me before deadline:</span>
                </span>
                {(['1d', '1h'] as DeadlineReminderLead[]).map((lead) => {
                  const active = deadlineReminder === lead;
                  return (
                    <button
                      key={lead}
                      type="button"
                      onClick={() => {
                        play('notification');
                        onSetDeadlineReminder?.(opportunity.id, lead);
                      }}
                      className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap ${
                        active
                          ? 'border-[#F97316] bg-[#F97316]/15 text-[#EA580C] dark:text-[#FB923C]'
                          : 'border-slate-900/15 bg-white text-[#0F172A] hover:border-[#F97316]/50 dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]'
                      }`}
                    >
                      {lead === '1d' ? '1 day before' : '1 hour before'}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  play('save');
                  downloadOpportunityICS(opportunity);
                  onToast('Downloaded .ics calendar file');
                }}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 text-xs font-semibold text-white hover:brightness-110 transition whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Add to Calendar (.ics)</span>
              </button>
            </div>

            {/* Paid Category Compensation, Escrow & Mentor Booking Card */}
            {(opportunity.isPaidOpportunity || opportunity.paidCategory) && (
              <div className="glass-surface rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.07] p-4 sm:p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>
                      {opportunity.paidCategory
                        ? PAID_CATEGORY_LABELS[opportunity.paidCategory]
                        : 'Paid Opportunity'}
                    </span>
                  </div>
                  {opportunity.paymentStatus && (
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                      Status: {opportunity.paymentStatus}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {opportunity.paidAmountInr && (
                    <div className="rounded-xl bg-white/80 p-3 dark:bg-white/[0.04]">
                      <div className="opacity-65">Payout / Fee</div>
                      <div className="mt-0.5 font-mono-tabular text-sm font-bold text-emerald-600 dark:text-emerald-300">
                        {formatCurrencyAmount(opportunity.paidAmountInr, currency)}
                      </div>
                    </div>
                  )}
                  {opportunity.stipendDuration && (
                    <div className="rounded-xl bg-white/80 p-3 dark:bg-white/[0.04]">
                      <div className="opacity-65">Duration & Stipend</div>
                      <div className="mt-0.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {opportunity.stipendDuration}
                      </div>
                    </div>
                  )}
                  {opportunity.prizePoolInr && (
                    <div className="rounded-xl bg-white/80 p-3 dark:bg-white/[0.04]">
                      <div className="opacity-65">Total Prize Pool</div>
                      <div className="mt-0.5 font-mono-tabular text-sm font-bold text-[#F59E0B]">
                        {formatCurrencyAmount(opportunity.prizePoolInr, currency)}
                      </div>
                    </div>
                  )}
                  {opportunity.ugcDeliverable && (
                    <div className="rounded-xl bg-white/80 p-3 dark:bg-white/[0.04] sm:col-span-2">
                      <div className="opacity-65">Deliverable Scope</div>
                      <div className="mt-0.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {opportunity.ugcDeliverable}
                      </div>
                    </div>
                  )}
                  {opportunity.scholarshipGrantMeta && (
                    <div className="rounded-xl bg-white/80 p-3 dark:bg-white/[0.04] sm:col-span-2">
                      <div className="opacity-65">Grant & Deadline Terms</div>
                      <div className="mt-0.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {opportunity.scholarshipGrantMeta}
                      </div>
                    </div>
                  )}
                  {opportunity.ambassadorTargetMeta && (
                    <div className="rounded-xl bg-white/80 p-3 dark:bg-white/[0.04] sm:col-span-2">
                      <div className="opacity-65">Monthly Ambassador Target</div>
                      <div className="mt-0.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {opportunity.ambassadorTargetMeta.monthlyTarget} (Base:{' '}
                        {formatCurrencyAmount(opportunity.ambassadorTargetMeta.baseStipendInr, currency)}/mo)
                      </div>
                    </div>
                  )}
                </div>

                {opportunity.winnersList && opportunity.winnersList.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-white/75 p-3 dark:bg-white/[0.03] space-y-1.5">
                    <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Recent Bounty Winner List
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {opportunity.winnersList.map((w) => (
                        <div key={w.rank} className="rounded-lg bg-amber-500/10 px-2.5 py-1.5">
                          <div className="font-bold text-amber-600 dark:text-amber-300">{w.rank}</div>
                          <div className="font-semibold">{w.name}</div>
                          <div className="font-mono-tabular text-[11px] opacity-80">
                            {formatCurrencyAmount(w.prizeInr, currency)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {opportunity.paidCategory === 'mentor-session' && opportunity.mentorSessionMeta && (
                  <div className="rounded-2xl border border-[#22D3EE]/35 bg-white/90 p-4 dark:bg-slate-900/80 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          Book 1:1 Session with {opportunity.mentorSessionMeta.mentorName}
                        </div>
                        <div className="text-[11px] opacity-70">
                          {opportunity.mentorSessionMeta.role} · {opportunity.mentorSessionMeta.durationMin} min live call
                        </div>
                      </div>
                      <span className="font-mono-tabular font-bold text-emerald-600 dark:text-emerald-300">
                        {formatCurrencyAmount(opportunity.paidAmountInr || 799, currency)}
                      </span>
                    </div>

                    {existingMentorBooking ? (
                      <div className="space-y-2.5">
                        <div className="rounded-xl bg-[#2DD4BF]/12 p-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                              Booking Confirmed ({existingMentorBooking.status})
                            </div>
                            <div className="text-[11px] opacity-85">
                              Slot: {existingMentorBooking.slotLabel}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              play('tap');
                              setRescheduleOpen((v) => !v);
                            }}
                            className="rounded-xl border border-[#22D3EE]/50 px-3 py-1.5 font-semibold text-[#0891B2] dark:text-[#22D3EE]"
                          >
                            {rescheduleOpen ? 'Close' : 'Reschedule Slot'}
                          </button>
                        </div>

                        {rescheduleOpen && (
                          <div className="flex flex-wrap items-center gap-2">
                            {opportunity.mentorSessionMeta.slots.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => {
                                  play('success');
                                  onRescheduleMentorBooking?.(existingMentorBooking.id, slot);
                                  setRescheduleOpen(false);
                                }}
                                className="rounded-xl border border-slate-300/80 bg-white px-3 py-1.5 text-[11px] font-semibold hover:border-[#22D3EE] dark:border-white/15 dark:bg-white/5"
                              >
                                Move to {slot}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          {opportunity.mentorSessionMeta.slots.map((slot) => (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => {
                                play('tap');
                                setSelectedMentorSlot(slot);
                              }}
                              className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                                selectedMentorSlot === slot
                                  ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE]'
                                  : 'border-slate-200 bg-white dark:border-white/15 dark:bg-white/5'
                              }`}
                            >
                              {slot}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            play('success');
                            onBookMentorSession?.(opportunity, selectedMentorSlot);
                            if (!reducedMotion && settings.animations.confetti) {
                              confetti({ particleCount: 55, spread: 65, origin: { y: 0.65 } });
                            }
                          }}
                          className="aurora-cta-bg min-h-[40px] w-full rounded-xl px-4 font-bold text-white shadow-md hover:brightness-110"
                        >
                          Mock Pay {formatCurrencyAmount(opportunity.paidAmountInr || 799, currency)} & Book Slot
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Description, Source Links & Requirements */}
            <div className="space-y-3">
              {opportunity.status === 'rejected' && opportunity.rejectionReason && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                  <strong>Rejection reason:</strong> {opportunity.rejectionReason}
                </div>
              )}
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                About this opportunity
              </h2>
              <p className="text-sm leading-relaxed text-slate-900/80 dark:text-slate-300">
                {opportunity.description}
              </p>
              {(opportunity.applyLink || opportunity.sourceUrl || opportunity.contactEmail) && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  {opportunity.applyLink && (
                    <a
                      href={opportunity.applyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aurora-cta-bg inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold text-white hover:brightness-110"
                    >
                      <span>Official Apply Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {opportunity.sourceUrl && (
                    <a
                      href={opportunity.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3 py-2 font-semibold text-[#0F172A] hover:border-[#22D3EE] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
                    >
                      <span>Verified Source URL</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {opportunity.contactEmail && (
                    <a
                      href={`mailto:${opportunity.contactEmail}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3 py-2 font-medium text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
                    >
                      <span>Contact: {opportunity.contactEmail}</span>
                    </a>
                  )}
                </div>
              )}
              {opportunity.requirements.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {opportunity.requirements.map((req) => (
                    <li
                      key={req}
                      className="flex items-start gap-2 text-xs text-slate-900/75 dark:text-[#94A3B8]"
                    >
                      <Check className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Agenda Timeline */}
            {opportunity.agenda && (
              <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60 space-y-3">
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Event Agenda & Timeline
                </h2>
                <div className="space-y-3 border-l-2 border-[#2DD4BF]/40 pl-4">
                  {opportunity.agenda.map((item) => (
                    <div key={item.time} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-[#2DD4BF]" />
                      <div className="font-mono-tabular text-[11px] font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                        {item.time}
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {item.title}
                      </div>
                      <p className="text-xs text-slate-900/70 dark:text-[#94A3B8]">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Speakers / Mentors + Reviews */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {opportunity.speakers && (
                <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-slate-800/90 dark:bg-slate-900/60 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Mentors & Hosts
                  </h2>
                  <div className="space-y-2.5">
                    {opportunity.speakers.map((sp) => (
                      <div key={sp.name} className="flex items-center gap-3">
                        <div className="aurora-cta-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white">
                          {sp.initials}
                        </div>
                        <div className="min-w-0 text-xs">
                          <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {sp.name}
                          </div>
                          <div className="text-slate-900/65 dark:text-[#94A3B8] truncate">
                            {sp.role} · {sp.org}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {opportunity.reviews && (
                <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 dark:border-slate-800/90 dark:bg-slate-900/60 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Past Attendee Reviews
                  </h2>
                  <div className="space-y-2.5">
                    {opportunity.reviews.map((rev) => (
                      <div key={rev.id} className="rounded-xl bg-slate-900/[0.03] p-2.5 text-xs dark:bg-white/[0.04]">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{rev.author}</span>
                          <span className="inline-flex items-center gap-0.5 text-[#FACC15]">
                            <Star className="w-3 h-3 fill-current" />
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-900/75 dark:text-[#94A3B8]">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Skill Gap + Growth Path */}
            <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Skill Fit & Growth Path
                </h2>
                <span className="font-mono-tabular text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                  You have {matchedSkills.length}/{opportunity.requiredSkills.length || 1} required skills
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {matchedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#2DD4BF]/15 px-3 py-1.5 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {sk}
                  </span>
                ))}
                {missingSkills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-3 py-1.5 text-xs font-medium text-[#A16207] dark:text-[#FACC15]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Learn: {sk}
                  </span>
                ))}
              </div>

              {missingSkills.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-slate-200/90 pt-3 dark:border-slate-800/90">
                  <div className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                    Quick prep to qualify:
                  </div>
                  {missingSkills.map((sk) => (
                    <p key={sk} className="text-xs text-slate-900/75 dark:text-slate-300">
                      <span className="font-semibold">{sk}:</span>{' '}
                      {opportunity.learningTips[sk] ||
                        `Complete a short 20-minute starter guide on ${sk} before the event.`}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Organiser Card + Ask Question Box */}
            <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {opportunity.organiser.name}
                    </h3>
                    {opportunity.organiser.verified ? (
                      <button
                        type="button"
                        onClick={() => {
                          play('tap');
                          setShowVerifiedInfo((v) => !v);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
                      >
                        <BadgeCheck className="w-4 h-4" />
                        <span>Verified Organiser</span>
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#FACC15]">
                        Verification Pending
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-900/75 dark:text-slate-300">
                    {opportunity.organiser.bio}
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono-tabular text-slate-900/75 dark:text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-[#FACC15] fill-current" />
                    {opportunity.organiser.rating.toFixed(1)}
                  </span>
                  <span>·</span>
                  <span>{opportunity.organiser.pastEventsCount} past events</span>
                </div>
              </div>

              {showVerifiedInfo && (
                <div className="rounded-xl bg-[#2DD4BF]/10 p-3 text-xs text-slate-900/85 dark:text-slate-200">
                  <div className="flex items-center gap-1.5 font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>How organisers get verified</span>
                  </div>
                  <p className="mt-1 leading-relaxed">
                    Verified organisers pass identity and domain checks, maintain a 4.5+ participant safety rating, and agree never to sell or spam registrant contact details.
                  </p>
                </div>
              )}

              {/* Ask the Organiser */}
              {onAskOrganiser && (
                <form onSubmit={handleAsk} className="border-t border-slate-200/80 pt-3 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    <span className="inline-flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-[#22D3EE]" />
                      Ask {opportunity.organiser.name}
                    </span>
                    <span className="text-[11px] font-normal text-slate-900/60 dark:text-[#94A3B8]">
                      {opportunity.organiser.responseTime}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={questionInput}
                      onChange={(e) => setQuestionInput(e.target.value)}
                      placeholder="Ask about prerequisites, gear, or accessibility..."
                      className="min-h-[40px] flex-1 rounded-xl border border-slate-900/15 bg-white px-3 text-xs text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
                    />
                    <button
                      type="submit"
                      disabled={!questionInput.trim()}
                      className="aurora-cta-bg min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white disabled:opacity-45"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Ask</span>
                    </button>
                  </div>
                  {questionSent && (
                    <div className="text-[11px] font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      Message delivered privately via Launchpad Inbox.
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* FAQ Accordion */}
            {opportunity.faqs && (
              <div className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/60 space-y-2">
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Event FAQs
                </h2>
                {opportunity.faqs.map((faq, idx) => (
                  <div key={faq.q} className="border-t border-slate-200/70 pt-2 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        play('tap');
                        setOpenFaq(openFaq === idx ? null : idx);
                      }}
                      className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <p className="mt-1.5 text-xs text-slate-900/70 dark:text-[#94A3B8]">{faq.a}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Privacy-by-Design Registration Flow */}
            {showRegisterFlow && !registrationComplete && (
              <div className="rounded-2xl border border-[#7C3AED]/35 bg-[#0EA5E9]/8 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Confirm Registration
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                    <Lock className="w-3.5 h-3.5" />
                    Privacy Preview
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white/90 p-3.5 text-xs dark:border-slate-800/90 dark:bg-[#070B14]/80 space-y-2">
                  <div className="font-semibold text-slate-900/75 dark:text-[#94A3B8]">
                    What {opportunity.organiser.name} will see:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[#0F172A] dark:text-slate-200">
                    <div>Name: <span className="font-semibold">{profile.name}</span></div>
                    <div>City: <span className="font-semibold">{profile.city}</span></div>
                    <div>
                      Email:{' '}
                      <span className="font-semibold">
                        {shareEmail ? profile.email : 'Hidden (Protected)'}
                      </span>
                    </div>
                    <div>
                      Phone:{' '}
                      <span className="font-semibold">
                        {sharePhone ? profile.phone : 'Hidden (Protected)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shareEmail}
                      onChange={(e) => {
                        play(e.target.checked ? 'toggleOn' : 'toggleOff');
                        setShareEmail(e.target.checked);
                      }}
                      className="h-4 w-4 accent-[#0EA5E9]"
                    />
                    <span>Share email for event updates</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sharePhone}
                      onChange={(e) => {
                        play(e.target.checked ? 'toggleOn' : 'toggleOff');
                        setSharePhone(e.target.checked);
                      }}
                      className="h-4 w-4 accent-[#0EA5E9]"
                    />
                    <span>Share phone for day-of coordination</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shareSkills}
                      onChange={(e) => {
                        play(e.target.checked ? 'toggleOn' : 'toggleOff');
                        setShareSkills(e.target.checked);
                      }}
                      className="h-4 w-4 accent-[#0EA5E9]"
                    />
                    <span>Share matched skills</span>
                  </label>
                </div>

                <div className="rounded-xl border border-[#FACC15]/35 bg-[#FACC15]/10 p-3.5 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      <input
                        type="checkbox"
                        disabled={!canUsePriority}
                        checked={usePriorityBoost && canUsePriority}
                        onChange={(e) => setUsePriorityBoost(e.target.checked)}
                        className="h-4 w-4 accent-[#FACC15]"
                      />
                      <span>
                        {profile.priorityPassBalance > 0
                          ? `Apply Priority Registration Pass (${profile.priorityPassBalance} available)`
                          : canUsePriority
                          ? `Use 50 Launch Points for Priority Registration (${profile.points} pts)`
                          : `Priority Registration needs 50 Launch Points (${profile.points}/50)`}
                      </span>
                    </label>
                  </div>
                  {hasDiscountPerk && (
                    <div className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      20% Paid Event Pass active — Launchpad community discount applied at check-in!
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-note" className="block text-xs font-medium text-slate-900/75 dark:text-[#94A3B8]">
                    Optional short note to organiser
                  </label>
                  <input
                    id="reg-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Excited to collaborate on the UI track!"
                    className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleConfirmRegister}
                    className="aurora-cta-bg min-h-[46px] flex-1 rounded-xl px-5 text-sm font-semibold text-white shadow-md"
                  >
                    Confirm & Reserve Spot
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRegisterFlow(false)}
                    className="min-h-[46px] rounded-xl border border-slate-900/15 px-4 text-xs font-semibold text-[#0F172A] dark:border-slate-700/90 dark:text-[#F8FAFC]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Celebratory Confirmation + QR Ticket + Calendar */}
            {(registrationComplete || isRegistered) && (
              <div className="rounded-2xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-base font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>You’re registered! (+40 Launch Points)</span>
                    </div>
                    <p className="text-xs text-slate-900/80 dark:text-slate-200">
                      Privacy-protected QR Check-in Pass · Code:{' '}
                      <span className="font-mono-tabular font-bold">{ticketCode}</span>
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          play('save');
                          downloadOpportunityICS(opportunity);
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 text-xs font-semibold text-white"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>Download .ics</span>
                      </button>
                      <a
                        href={getGoogleCalendarUrl(opportunity)}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488]/40 bg-white/80 px-3.5 text-xs font-semibold text-[#0D9488] dark:bg-white/10 dark:text-[#2DD4BF]"
                      >
                        <span>Google Calendar</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-white/15 shrink-0 self-start sm:self-center">
                    <QrCodeSvg value={`LAUNCHPAD:${ticketCode}:${opportunity.id}`} size={86} />
                    <span className="mt-1.5 inline-flex items-center gap-1 font-mono-tabular text-[10px] font-bold text-slate-900">
                      <Ticket className="w-3 h-3" />
                      {ticketCode}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Similar Opportunities */}
            {similar.length > 0 && (
              <div className="space-y-3 pt-2">
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Similar opportunities
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {similar.map((sim) => (
                    <button
                      key={sim.opportunity.id}
                      type="button"
                      onClick={() => {
                        play('cardOpen');
                        setShowRegisterFlow(false);
                        setRegistrationComplete(false);
                        onSelectOpportunity(sim.opportunity.id);
                      }}
                      className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-3.5 text-left transition hover:border-[#22D3EE]/50 dark:border-slate-800/90 dark:bg-slate-900/60"
                    >
                      <div className="text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8]">
                        {sim.opportunity.category} · {sim.score}% match
                      </div>
                      <div className="mt-1 font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                        {sim.opportunity.title}
                      </div>
                      <div className="mt-1.5 text-xs text-slate-900/60 dark:text-[#94A3B8]">
                        {sim.opportunity.city}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom CTA Bar */}
        {!isRegistered && !showRegisterFlow && (
          <div className="border-t border-slate-200/90 bg-white/95 p-4 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#070B14]/95 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-900/65 dark:text-[#94A3B8]">Entry</div>
              <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {opportunity.priceLabel}
                {hasDiscountPerk && (
                  <span className="ml-2 text-xs font-semibold text-[#2DD4BF]">20% Pass Ready</span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                play('tap');
                setShowRegisterFlow(true);
              }}
              className="aurora-cta-bg min-h-[48px] flex-1 sm:flex-initial sm:min-w-[240px] rounded-2xl px-6 text-sm font-semibold text-white shadow-lg shadow-[#0EA5E9]/25 transition hover:brightness-110"
            >
              {t(language, 'participate')}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
