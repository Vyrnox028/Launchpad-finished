import React, { useState } from 'react';
import { motion, PanInfo } from 'motion/react';
import {
  BadgeCheck,
  BellRing,
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  EyeOff,
  Flag,
  Flame,
  FolderPlus,
  GitCompare,
  MoreVertical,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import { PAID_CATEGORY_LABELS, formatCurrencyAmount } from '../data/earningData';
import {
  CollectionBoard,
  CurrencyCode,
  DeadlineReminderLead,
  LanguageCode,
  Opportunity,
  OpportunityMatch,
} from '../types/launchpad';
import { downloadOpportunityICS, shareOpportunity } from '../utils/calendar';
import { CategoryCoverIllustration, getOpportunityCoverGradient } from '../utils/coverArtwork';
import { formatDeadlineCountdown } from '../utils/matching';
import { enrichOpportunity } from '../utils/opportunityEnrichment';
import { CategoryIcon } from './CategoryIcon';
import { MatchRing } from './MatchRing';

interface OpportunityCardProps {
  match: OpportunityMatch;
  isSaved: boolean;
  isRegistered: boolean;
  isCompared: boolean;
  language: LanguageCode;
  layout?: 'grid' | 'list';
  enableSwipe?: boolean;
  reducedMotion?: boolean;
  currency?: CurrencyCode;
  collectionBoards?: CollectionBoard[];
  deadlineReminder?: DeadlineReminderLead;
  onSetDeadlineReminder?: (id: string, lead: DeadlineReminderLead) => void;
  onAddToBoard?: (boardId: string, oppId: string) => void;
  onSelect: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onDismiss?: (id: string) => void;
  onToast?: (msg: string) => void;
  onOpenCityPage?: (cityName: string, state?: string) => void;
  onReportListing?: (opp: Opportunity) => void;
}

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  match,
  isSaved,
  isRegistered,
  isCompared,
  language,
  layout = 'grid',
  enableSwipe = false,
  reducedMotion = false,
  currency = 'INR',
  collectionBoards = [],
  deadlineReminder,
  onSetDeadlineReminder,
  onAddToBoard,
  onSelect,
  onToggleSave,
  onToggleCompare,
  onDismiss,
  onToast,
  onOpenCityPage,
  onReportListing,
}) => {
  const { settings, formatDistance, formatDate } = useSettings();
  const { play } = useSound();
  const opportunity = enrichOpportunity(match.opportunity);
  const { score, breakdown, whyMatches, matchedSkills, distanceKm } = match;
  const [whyOpen, setWhyOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [swipeHint, setSwipeHint] = useState<'save' | 'dismiss' | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const countdown = formatDeadlineCountdown(opportunity.deadlineISO);
  const spotsRemaining = Math.max(0, opportunity.totalSpots - opportunity.registeredCount);
  const fillPct = Math.min(100, Math.round((opportunity.registeredCount / opportunity.totalSpots) * 100));
  const dateLabel = formatDate(opportunity.dateISO);
  const coverGradient = getOpportunityCoverGradient(opportunity.id, opportunity.category);

  const hoverMode = settings.animations.cardHover;
  const isMotionActive = !reducedMotion && settings.animations.motionLevel !== 'off';

  const handleDrag = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!enableSwipe) return;
    if (info.offset.x > 65) setSwipeHint('save');
    else if (info.offset.x < -65) setSwipeHint('dismiss');
    else setSwipeHint(null);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!enableSwipe) return;
    setSwipeHint(null);
    if (info.offset.x > 105) {
      play('swipe');
      onToggleSave(opportunity.id);
    } else if (info.offset.x < -105 && onDismiss) {
      play('swipe');
      onDismiss(opportunity.id);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isMotionActive || hoverMode !== 'tilt') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 6, ry: px * 6 });
  };

  const isList = layout === 'list';

  return (
    <motion.article
      layout={!reducedMotion}
      drag={enableSwipe && isMotionActive ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.28}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      whileHover={
        !isMotionActive
          ? undefined
          : hoverMode === 'lift'
          ? { y: -4 }
          : hoverMode === 'subtle'
          ? { scale: 1.008 }
          : undefined
      }
      style={
        hoverMode === 'tilt' && isMotionActive
          ? {
              transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }
          : undefined
      }
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`glass-surface ${
        hoverMode === 'glow' ? 'glow-border-hover' : ''
      } group relative flex ${
        isList ? 'flex-col sm:flex-row' : 'flex-col'
      } overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-xl transition-all hover:border-sky-500/40 dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-sky-400/40`}
    >
      {/* Swipe visual feedback */}
      {swipeHint === 'save' && (
        <div className="pointer-events-none absolute inset-y-0 left-0 z-20 flex items-center bg-[#2DD4BF]/25 px-4 text-xs font-semibold text-[#2DD4BF]">
          Save
        </div>
      )}
      {swipeHint === 'dismiss' && (
        <div className="pointer-events-none absolute inset-y-0 right-0 z-20 flex items-center bg-rose-500/25 px-4 text-xs font-semibold text-rose-300">
          Dismiss
        </div>
      )}

      {/* Unique Per-Opportunity Gradient & Category Illustration Cover */}
      <button
        type="button"
        onClick={() => {
          play('cardOpen');
          onSelect(opportunity.id);
        }}
        className={`relative overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
          isList ? 'h-40 sm:h-auto sm:w-56 shrink-0' : 'h-34 w-full'
        }`}
        style={{ background: coverGradient }}
        aria-label={`View ${opportunity.title}`}
      >
        <CategoryCoverIllustration category={opportunity.category} seedId={opportunity.id} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/35 to-black/15" />

        <div className="relative z-10 flex h-full flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/95">
              <CategoryIcon category={opportunity.category} className="w-3.5 h-3.5" />
              <span>{opportunity.category}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{opportunity.eventType}</span>
            </span>
            {isRegistered ? (
              <span className="text-xs font-semibold text-[#2DD4BF] whitespace-nowrap">
                {t(language, 'alreadyRegistered')}
              </span>
            ) : countdown.urgent ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                <Flame className="w-3 h-3" />
                Fast filling
              </span>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-white/90">
            <span className="inline-flex items-center gap-1 font-mono-tabular">
              <Clock className="w-3.5 h-3.5 text-[#FACC15]" />
              {countdown.label}
            </span>
            {opportunity.isPaidOpportunity && opportunity.paidAmountInr ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/95 px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-slate-950 shadow-sm">
                Paid · {formatCurrencyAmount(opportunity.paidAmountInr, currency)}
                {opportunity.paidCategory === 'paid-internship' ||
                opportunity.paidCategory === 'ambassador-stipend'
                  ? '/mo'
                  : ''}
              </span>
            ) : (
              <span className="font-medium">{opportunity.priceLabel}</span>
            )}
          </div>
        </div>
      </button>

      {/* Main Content */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  play('cardOpen');
                  onSelect(opportunity.id);
                }}
                className="text-left focus-visible:outline-2 focus-visible:outline-[#22D3EE] rounded"
              >
                <h3 className="font-display text-base sm:text-lg font-semibold leading-snug text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#0284C7] dark:group-hover:text-[#38BDF8] transition-colors line-clamp-2">
                  {opportunity.title}
                </h3>
              </button>

              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-900/70 dark:text-[#94A3B8]">
                <span className="font-medium text-[#0F172A] dark:text-slate-200 truncate max-w-[180px]">
                  {opportunity.organiser.name}
                </span>
                {opportunity.verifiedSource ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold whitespace-nowrap">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Verified source</span>
                  </span>
                ) : opportunity.organiser.verified ? (
                  <span className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] font-medium whitespace-nowrap">
                    <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Verified</span>
                  </span>
                ) : null}
                {opportunity.status && opportunity.status !== 'approved' && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                      opportunity.status === 'pending'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : opportunity.status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opportunity.status === 'pending'
                      ? 'Pending approval'
                      : opportunity.status === 'rejected'
                        ? 'Rejected'
                        : 'Expired'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 relative">
              <MatchRing score={score} size={44} reducedMotion={reducedMotion} />
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  setMenuOpen((o) => !o);
                }}
                aria-label="Quick actions"
                className="min-h-[34px] min-w-[30px] inline-flex items-center justify-center rounded-lg text-slate-900/55 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/10"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-11 z-30 w-48 rounded-2xl border border-slate-200/90 bg-white p-1.5 text-xs shadow-xl dark:border-slate-700/90 dark:bg-[#0F172A]">
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      play('tap');
                      await shareOpportunity(opportunity);
                      onToast?.('Opportunity link copied');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-900/5 dark:hover:bg-white/10"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#0EA5E9]" />
                    <span>Share link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      play('save');
                      downloadOpportunityICS(opportunity);
                      onToast?.('Downloaded .ics invite');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-900/5 dark:hover:bg-white/10"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#2DD4BF]" />
                    <span>Add to Calendar</span>
                  </button>
                  {onSetDeadlineReminder && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          play('notification');
                          onSetDeadlineReminder(opportunity.id, '1d');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <BellRing className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>Remind 1d before</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          play('notification');
                          onSetDeadlineReminder(opportunity.id, '1h');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <BellRing className="w-3.5 h-3.5 text-[#F97316]" />
                        <span>Remind 1h before</span>
                      </button>
                    </>
                  )}
                  {onAddToBoard && collectionBoards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        play('save');
                        onAddToBoard(collectionBoards[0].id, opportunity.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-medium hover:bg-slate-900/5 dark:hover:bg-white/10"
                    >
                      <FolderPlus className="w-3.5 h-3.5 text-[#EC4899]" />
                      <span className="truncate">Add to {collectionBoards[0].name}</span>
                    </button>
                  )}
                  {onReportListing && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        play('tap');
                        onReportListing(opportunity);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-medium text-amber-600 dark:text-amber-300 hover:bg-amber-500/10"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Report this listing</span>
                    </button>
                  )}
                  {onDismiss && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        play('swipe');
                        onDismiss(opportunity.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-medium text-rose-500 hover:bg-rose-500/10"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide from feed</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Unboxed clean metadata line */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            <span>{dateLabel}</span>
            <span aria-hidden="true">·</span>
            {onOpenCityPage && opportunity.city.toLowerCase() !== 'online' ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  play('tap');
                  onOpenCityPage(opportunity.city, opportunity.state);
                }}
                className="font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline focus-visible:outline-2 focus-visible:outline-[#38BDF8] rounded"
                title={`Open ${opportunity.city} city page`}
              >
                {opportunity.city}
                {opportunity.state ? `, ${opportunity.state}` : ''}
                {opportunity.mode === 'in-person' && distanceKm !== null
                  ? ` (${formatDistance(distanceKm)})`
                  : ''}
              </button>
            ) : (
              <span>
                {opportunity.city}
                {opportunity.mode === 'in-person' && distanceKm !== null
                  ? ` (${formatDistance(distanceKm)})`
                  : ''}
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span className="capitalize">{opportunity.mode}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono-tabular">
              <Users className="w-3 h-3" />
              {opportunity.registeredCount}
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-slate-900/75 dark:text-slate-300 line-clamp-2">
            {opportunity.summary}
          </p>

          {/* Compact Attribute Tags */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-900/70 dark:text-[#94A3B8]">
            {opportunity.isPaidOpportunity && opportunity.paidAmountInr && (
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono-tabular font-bold text-emerald-700 dark:text-emerald-300">
                {opportunity.paidCategory
                  ? PAID_CATEGORY_LABELS[opportunity.paidCategory]
                  : 'Paid'}{' '}
                · {formatCurrencyAmount(opportunity.paidAmountInr, currency)}
              </span>
            )}
            {opportunity.paymentStatus && (
              <span
                className={`rounded-md px-2 py-0.5 font-semibold ${
                  opportunity.paymentStatus === 'Escrow Funded'
                    ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : opportunity.paymentStatus === 'Released'
                    ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                    : opportunity.paymentStatus === 'Booking Required'
                    ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {opportunity.paymentStatus}
              </span>
            )}
            <span className="rounded-md bg-slate-900/5 px-2 py-0.5 capitalize dark:bg-white/[0.06]">
              {opportunity.difficulty}
            </span>
            <span className="rounded-md bg-slate-900/5 px-2 py-0.5 dark:bg-white/[0.06]">
              {opportunity.durationHours}h
            </span>
            {opportunity.certificateOffered && (
              <span className="rounded-md bg-[#2DD4BF]/12 px-2 py-0.5 text-[#0D9488] dark:text-[#2DD4BF]">
                Certificate
              </span>
            )}
          </div>
        </div>

        {/* Spots left bar + Skills summary */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-900/65 dark:text-[#94A3B8]">
              Skills fit:{' '}
              <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {matchedSkills.length}/{opportunity.requiredSkills.length || 1}
              </span>
            </span>
            <span
              className={`font-mono-tabular font-medium ${
                spotsRemaining <= 12
                  ? 'text-[#F97316]'
                  : 'text-slate-900/65 dark:text-[#94A3B8]'
              }`}
            >
              {spotsRemaining} {t(language, 'spotsLeft')}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${fillPct}%`,
                background:
                  spotsRemaining <= 12
                    ? 'linear-gradient(90deg, #EC4899, #F97316)'
                    : 'linear-gradient(90deg, #2DD4BF, #22D3EE)',
              }}
            />
          </div>
        </div>

        {/* Expandable "Why this matches you" */}
        <div className="border-t border-slate-900/8 dark:border-slate-800/90 pt-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                play('tap');
                setWhyOpen((prev) => !prev);
              }}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline focus-visible:outline-2 focus-visible:outline-[#22D3EE] rounded"
              aria-expanded={whyOpen}
            >
              <span className="truncate max-w-[205px] sm:max-w-[240px]">{whyMatches}</span>
              {whyOpen ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  play('tap', { x: e.clientX, y: e.clientY });
                  onToggleCompare(opportunity.id);
                }}
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                  isCompared
                    ? 'bg-[#0EA5E9]/12 text-[#0284C7] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]'
                    : 'text-slate-900/60 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/10'
                }`}
                aria-label={isCompared ? 'Remove from compare' : 'Add to compare'}
                title={t(language, 'compare')}
              >
                <GitCompare className="w-4 h-4" />
              </button>

              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.86 }}
                onClick={(e) => {
                  play(isSaved ? 'chipDeselect' : 'save', { x: e.clientX, y: e.clientY });
                  onToggleSave(opportunity.id);
                }}
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#FACC15] ${
                  isSaved
                    ? 'bg-[#FACC15]/15 text-[#CA8A04] dark:text-[#FACC15]'
                    : 'text-slate-900/60 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/10'
                }`}
                aria-label={isSaved ? 'Remove bookmark' : 'Save opportunity'}
                title={isSaved ? t(language, 'saved') : t(language, 'save')}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              </motion.button>
            </div>
          </div>

          {whyOpen && (
            <div className="mt-2 grid grid-cols-4 gap-2 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.04] p-2.5 text-[11px] font-mono-tabular">
              <div>
                <div className="text-slate-900/60 dark:text-[#94A3B8]">Interests</div>
                <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{breakdown.interests}/40</div>
              </div>
              <div>
                <div className="text-slate-900/60 dark:text-[#94A3B8]">Skills</div>
                <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{breakdown.skills}/30</div>
              </div>
              <div>
                <div className="text-slate-900/60 dark:text-[#94A3B8]">City</div>
                <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{breakdown.city}/15</div>
              </div>
              <div>
                <div className="text-slate-900/60 dark:text-[#94A3B8]">Prefs</div>
                <div className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{breakdown.preferences}/15</div>
              </div>
            </div>
          )}

          {/* Direct Remind me (1d / 1h) + Add to Calendar (.ics) strip */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/8 pt-2.5 text-[11px] dark:border-white/10">
            <div className="flex items-center gap-1">
              <span className="inline-flex items-center gap-1 font-medium text-slate-900/65 dark:text-[#94A3B8] mr-0.5">
                <BellRing className={`w-3 h-3 ${deadlineReminder ? 'text-[#F97316]' : ''}`} />
                <span>Remind:</span>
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
                    className={`rounded-lg px-2 py-1 font-mono-tabular font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-[#F97316]/15 text-[#EA580C] dark:text-[#FB923C] ring-1 ring-[#F97316]/40'
                        : 'bg-slate-900/[0.04] text-slate-900/70 hover:bg-slate-900/10 dark:bg-white/[0.05] dark:text-[#94A3B8] dark:hover:bg-white/10'
                    }`}
                  >
                    {lead === '1d' ? '1 day' : '1 hr'}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                play('save');
                downloadOpportunityICS(opportunity);
                onToast?.('Added .ics file to downloads');
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900/[0.04] px-2.5 py-1 font-semibold text-[#0F172A] hover:bg-[#2DD4BF]/15 hover:text-[#0D9488] dark:bg-white/[0.05] dark:text-slate-200 dark:hover:text-[#2DD4BF] transition whitespace-nowrap"
            >
              <Calendar className="w-3 h-3 text-[#2DD4BF]" />
              <span>Add to Calendar</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
