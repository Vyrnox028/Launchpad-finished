import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  Compass,
  GitCompare,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import {
  LanguageCode,
  NotificationItem,
  OpportunityMatch,
} from '../types/launchpad';

/* 1. Offline Banner */
export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);
  if (isOnline || dismissed) return null;

  return (
    <div className="fixed bottom-20 left-4 z-50 flex items-center justify-between gap-3 rounded-xl bg-amber-500/95 px-3.5 py-2 text-xs font-semibold text-white shadow-lg sm:bottom-5 backdrop-blur-md">
      <div className="flex items-center gap-2">
        <WifiOff className="w-3.5 h-3.5" />
        <span>Offline Mode Active</span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-white/80 hover:text-white px-1.5 py-0.5 rounded hover:bg-black/20 text-xs transition"
        aria-label="Dismiss banner"
      >
        Dismiss
      </button>
    </div>
  );
};

/* 2. Notifications Drawer */
interface NotificationsModalProps {
  open: boolean;
  notifications: NotificationItem[];
  language: LanguageCode;
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectOpportunity: (id: string) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  open,
  notifications,
  language,
  onClose,
  onMarkAllRead,
  onSelectOpportunity,
}) => {
  const { play } = useSound();
  const [filterType, setFilterType] = useState<'all' | NotificationItem['type']>('all');

  const filtered = useMemo(() => {
    if (filterType === 'all') return notifications;
    return notifications.filter((n) => n.type === filterType);
  }, [notifications, filterType]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'notificationsTitle')}
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-900/15 bg-[#F8FAFC] p-5 shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14]">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/90 dark:border-slate-800/90">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#22D3EE]" />
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t(language, 'notificationsTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                play('tap');
                onMarkAllRead();
              }}
              className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline"
            >
              {t(language, 'markAllRead')}
            </button>
            <button
              type="button"
              onClick={() => {
                play('modalClose');
                onClose();
              }}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full hover:bg-slate-900/5 dark:hover:bg-white/10"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'match', label: 'Matches' },
              { id: 'reminder', label: 'Reminders' },
              { id: 'message', label: 'Messages' },
              { id: 'registration', label: 'Registrations' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                play('tick');
                setFilterType(tab.id);
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                filterType === tab.id
                  ? 'aurora-cta-bg text-white'
                  : 'bg-slate-900/5 text-slate-900/70 dark:bg-white/5 dark:text-[#94A3B8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-3 max-h-[60vh] space-y-2.5 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-900/60 dark:text-[#94A3B8]">
              You’re all caught up!
            </p>
          ) : (
            filtered.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  play('tap');
                  if (n.opportunityId) {
                    onClose();
                    onSelectOpportunity(n.opportunityId);
                  }
                }}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  n.read
                    ? 'border-slate-200/90 bg-white/50 opacity-75 dark:border-slate-800/90 dark:bg-white/[0.03]'
                    : 'border-[#22D3EE]/35 bg-white dark:border-[#22D3EE]/30 dark:bg-slate-900/75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <span>{n.title}</span>
                  {!n.read && <span className="text-[10px] text-[#2DD4BF]">New</span>}
                </div>
                <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">{n.body}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. Compare Side-by-Side Modal (up to 4 opportunities) */
interface CompareModalProps {
  open: boolean;
  items: OpportunityMatch[];
  onClose: () => void;
  onRemoveCompare: (id: string) => void;
  onSelectOpportunity: (id: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  open,
  items,
  onClose,
  onRemoveCompare,
  onSelectOpportunity,
}) => {
  const { play } = useSound();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compare Opportunities"
    >
      <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-900/15 bg-[#F8FAFC] shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200/90 px-6 py-4 dark:border-slate-800/90">
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-[#22D3EE]" />
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Compare Opportunities ({items.length}/4)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              play('modalClose');
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full hover:bg-slate-900/5 dark:hover:bg-white/10"
            aria-label="Close comparison"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5">
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-900/70 dark:text-[#94A3B8]">
              Tap the compare icon on up to 4 opportunity cards to inspect them side by side.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {items.map((m) => (
                <div
                  key={m.opportunity.id}
                  className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/70 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono-tabular font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                        {m.score}% match
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          play('chipDeselect');
                          onRemoveCompare(m.opportunity.id);
                        }}
                        className="text-slate-900/50 hover:text-rose-500 dark:text-[#94A3B8]"
                      >
                        Remove
                      </button>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {m.opportunity.title}
                    </h3>
                    <div className="space-y-1.5 border-t border-slate-200/90 pt-2.5 dark:border-slate-800/90">
                      <div>
                        <span className="opacity-65">Category:</span>{' '}
                        <strong>{m.opportunity.category}</strong>
                      </div>
                      <div>
                        <span className="opacity-65">Format:</span>{' '}
                        <strong className="capitalize">{m.opportunity.eventType}</strong>
                      </div>
                      <div>
                        <span className="opacity-65">City / Mode:</span>{' '}
                        <strong>
                          {m.opportunity.city} ({m.opportunity.mode})
                        </strong>
                      </div>
                      <div>
                        <span className="opacity-65">Price:</span>{' '}
                        <strong>{m.opportunity.priceLabel}</strong>
                      </div>
                      <div>
                        <span className="opacity-65">Skill Fit:</span>{' '}
                        <strong className="font-mono-tabular">
                          {m.matchedSkills.length}/{m.opportunity.requiredSkills.length || 1}
                        </strong>
                      </div>
                      <div>
                        <span className="opacity-65">Spots Left:</span>{' '}
                        <strong className="font-mono-tabular">
                          {Math.max(0, m.opportunity.totalSpots - m.opportunity.registeredCount)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectOpportunity(m.opportunity.id);
                    }}
                    className="aurora-cta-bg min-h-[40px] w-full rounded-xl text-xs font-semibold text-white"
                  >
                    Open Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* 4. Trust & Safety + How Launchpad Works Modal */
interface InfoModalProps {
  mode: 'how' | 'safety' | null;
  language: LanguageCode;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ mode, language, onClose }) => {
  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-3xl border border-slate-900/15 bg-[#F8FAFC] p-6 shadow-2xl dark:border-slate-700/90 dark:bg-[#070B14] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {mode === 'how' ? t(language, 'howItWorks') : t(language, 'safetyTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full hover:bg-slate-900/5 dark:hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'how' ? (
          <div className="space-y-3 text-sm text-slate-900/80 dark:text-slate-300">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-[#EC4899] shrink-0 mt-0.5" />
              <div>
                <strong>1. Share your interests & skills:</strong> We score every opportunity transparently (40% interests, 30% skills, 15% city, 15% preferences).
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Rocket className="w-5 h-5 text-[#2DD4BF] shrink-0 mt-0.5" />
              <div>
                <strong>2. Get matched instantly:</strong> Expand "Why this matches you" on any card to inspect the exact match breakdown and skill gaps.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Compass className="w-5 h-5 text-[#22D3EE] shrink-0 mt-0.5" />
              <div>
                <strong>3. Explore your city or ask Copilot:</strong> Switch between Feed, Explore Map, or Launch Copilot to search in plain language.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#FACC15] shrink-0 mt-0.5" />
              <div>
                <strong>4. Register with privacy control:</strong> Preview what the organiser sees before confirming and export straight to your calendar.
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-slate-900/80 dark:text-slate-300">
            <div className="flex items-start gap-3">
              <BadgeCheck className="w-5 h-5 text-[#2DD4BF] shrink-0 mt-0.5" />
              <div>
                <strong>Verified Organisers Only:</strong> Every public listing comes from verified community collectives, labs, or institutions with visible ratings and past event history.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#7C3AED] shrink-0 mt-0.5" />
              <div>
                <strong>Zero Passive Data Leakage:</strong> Your profile stays stored locally in your control. Email and phone remain hidden unless you explicitly toggle them on per registration.
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#FACC15] shrink-0 mt-0.5" />
              <div>
                <strong>One-Tap Reporting:</strong> Any suspicious listing can be flagged directly from its detail page for immediate review.
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="aurora-cta-bg min-h-[44px] w-full rounded-xl text-sm font-semibold text-white"
        >
          Got it
        </button>
      </div>
    </div>
  );
};
