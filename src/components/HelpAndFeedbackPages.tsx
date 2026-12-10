import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Cookie,
  FileText,
  Flag,
  HelpCircle,
  Mail,
  MessageSquareHeart,
  Paperclip,
  RefreshCw,
  Rocket,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { HELP_FAQS } from '../data/socialData';
import { useSound } from '../hooks/useSound';
import { AbuseReport, FeedbackSubmission, LegalSectionId } from '../types/launchpad';
import { trackEvent } from '../utils/analytics';
import {
  checkRateLimit,
  isValidEmail,
  sanitizeMultilineText,
  sanitizeText,
} from '../utils/security';

/* 1. HELP CENTER PAGE */
export const HelpCenterPage: React.FC<{ onGoFeedback: () => void; onOpenShortcuts: () => void }> = ({
  onGoFeedback,
  onOpenShortcuts,
}) => {
  const { play } = useSound();
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_FAQS;
    return HELP_FAQS.filter(
      (f) =>
        f.q.toLowerCase().includes(q) ||
        f.a.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold flex items-center gap-2">
              <HelpCircle className="w-6 h-6 text-[#22D3EE]" />
              <span>Help Center & Knowledge Base</span>
            </h1>
            <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
              Answers on match transparency, Privacy Vault controls, Sound Lab, and verified organisers.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="min-h-[38px] rounded-xl border border-slate-900/15 px-3.5 text-xs font-semibold dark:border-white/15"
            >
              Keyboard Shortcuts (?)
            </button>
            <button
              type="button"
              onClick={onGoFeedback}
              className="aurora-cta-bg min-h-[38px] rounded-xl px-4 text-xs font-semibold text-white"
            >
              Send Feedback
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-white/5 max-w-md">
          <Search className="w-4 h-4 text-[#22D3EE]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles..."
            className="w-full min-h-[40px] bg-transparent text-xs focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map((faq, idx) => {
          const open = openIdx === idx;
          return (
            <div
              key={faq.q}
              className="glass-surface rounded-2xl border border-slate-200/90 bg-white/85 dark:border-slate-800/90 dark:bg-slate-900/75 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  setOpenIdx(open ? null : idx);
                }}
                className="w-full flex items-center justify-between gap-3 p-4 text-left text-sm font-bold"
              >
                <span>
                  <span className="mr-2 text-[11px] font-semibold uppercase text-[#22D3EE]">
                    [{faq.category}]
                  </span>
                  {faq.q}
                </span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <div className="px-4 pb-4 text-xs leading-relaxed text-slate-900/75 dark:text-slate-300">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* 2. FEEDBACK PAGE */
interface FeedbackPageProps {
  submissions: FeedbackSubmission[];
  onSubmitFeedback: (item: FeedbackSubmission) => void;
  onToast?: (msg: string) => void;
}

export const FeedbackPage: React.FC<FeedbackPageProps> = ({
  submissions,
  onSubmitFeedback,
  onToast,
}) => {
  const { play } = useSound();
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState('Feature Idea');
  const [message, setMessage] = useState('');
  const [screenshotName, setScreenshotName] = useState<string | undefined>();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rl = checkRateLimit('feedback-form', 3, 60_000);
    if (!rl.allowed) {
      play('warning');
      onToast?.(`Please wait ${rl.retryAfterSec}s before sending more feedback.`);
      return;
    }

    const cleanMessage = sanitizeMultilineText(message, 1000);
    if (cleanMessage.length < 4) {
      play('error');
      onToast?.('Please enter at least 4 characters.');
      return;
    }

    play('badge');
    trackEvent('feedback_submitted', 'trust', { category, rating });
    onSubmitFeedback({
      id: `fb-${Date.now()}`,
      rating,
      category: sanitizeText(category, 48),
      message: cleanMessage,
      screenshotName: screenshotName ? sanitizeText(screenshotName, 80) : undefined,
      createdAtISO: new Date().toISOString(),
    });
    setMessage('');
    setScreenshotName(undefined);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        <h1 className="font-display text-2xl font-bold flex items-center gap-2">
          <MessageSquareHeart className="w-6 h-6 text-[#EC4899]" />
          <span>Shape Launchpad 3.0</span>
        </h1>
        <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
          Rate your experience, request new paid tracks or Sound Lab synths, or flag an issue.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-6 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4 max-w-2xl"
      >
        <div>
          <div className="text-xs font-semibold mb-2">Experience Rating</div>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                aria-label={`Rate ${star} stars`}
                onClick={() => {
                  play('chipSelect');
                  setRating(star);
                }}
                className={`p-2 rounded-xl border ${
                  rating >= star
                    ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                    : 'border-slate-200/80 dark:border-white/10 opacity-45'
                }`}
              >
                <Star className={`w-5 h-5 ${rating >= star ? 'fill-current' : ''}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="fb-category" className="block font-semibold mb-1">
              Category
            </label>
            <select
              id="fb-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/15 dark:bg-[#0F172E]"
            >
              <option>Feature Idea</option>
              <option>Theme & Visuals</option>
              <option>Sound Engine</option>
              <option>Paid Tracks & Escrow</option>
              <option>Bug Report</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-1">Attach Screenshot (Optional)</label>
            <label className="min-h-[40px] flex items-center gap-2 rounded-xl border border-dashed border-slate-900/20 px-3 text-xs cursor-pointer dark:border-white/20">
              <Paperclip className="w-3.5 h-3.5 text-[#22D3EE]" />
              <span className="truncate">{screenshotName || 'Choose PNG / JPG file...'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setScreenshotName(e.target.files?.[0]?.name)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="fb-notes" className="block text-xs font-semibold mb-1">
            Your Notes
          </label>
          <textarea
            id="fb-notes"
            rows={4}
            required
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us what feels awesome or what you'd like improved..."
            className="w-full rounded-xl border border-slate-900/15 bg-white p-3 text-xs dark:border-white/15 dark:bg-white/5"
          />
        </div>

        <button
          type="submit"
          className="aurora-cta-bg min-h-[42px] rounded-xl px-5 text-xs font-semibold text-white"
        >
          Submit Feedback
        </button>
      </form>

      {submissions.length > 0 && (
        <div className="space-y-2.5 max-w-2xl">
          <h2 className="font-display text-sm font-bold opacity-75">Submitted Feedback History</h2>
          {submissions.map((s) => (
            <div
              key={s.id}
              className="glass-surface rounded-2xl border border-slate-200/90 bg-white/80 p-4 text-xs dark:border-white/10 dark:bg-slate-900/70"
            >
              <div className="flex items-center justify-between font-bold">
                <span>
                  {s.category} · {'★'.repeat(s.rating)}
                </span>
                <span className="opacity-60">{new Date(s.createdAtISO).toLocaleDateString()}</span>
              </div>
              <p className="mt-1 opacity-85">{s.message}</p>
              {s.screenshotName && (
                <div className="mt-1 text-[11px] text-[#22D3EE]">Attachment: {s.screenshotName}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* 3. LEGAL, PAYOUTS, COOKIES, CONTACT & ABUSE REPORT HUB */
interface LegalPageProps {
  initialTab?: LegalSectionId;
  onSubmitAbuseReport?: (report: AbuseReport) => void;
  onToast?: (msg: string) => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({
  initialTab = 'privacy',
  onSubmitAbuseReport,
  onToast,
}) => {
  const { play } = useSound();
  const [tab, setTab] = useState<LegalSectionId>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState('Account & Privacy Support');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);

  // Report/Abuse form state
  const [targetRef, setTargetRef] = useState('');
  const [abuseCat, setAbuseCat] = useState('Misleading Listing / Fake Payout');
  const [abuseDetails, setAbuseDetails] = useState('');
  const [abuseSent, setAbuseSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rl = checkRateLimit('legal-contact', 3, 60_000);
    if (!rl.allowed) {
      play('warning');
      onToast?.(`Rate limit active. Please retry in ${rl.retryAfterSec}s.`);
      return;
    }
    if (!isValidEmail(contactEmail)) {
      play('error');
      onToast?.('Please enter a valid email address.');
      return;
    }
    const cleanName = sanitizeText(contactName, 80);
    const cleanMsg = sanitizeMultilineText(contactMsg, 1000);
    if (!cleanName || cleanMsg.length < 8) {
      play('error');
      onToast?.('Please enter your name and at least 8 characters.');
      return;
    }
    play('success');
    trackEvent('contact_support_sent', 'trust', { topic: contactTopic });
    setContactSent(true);
    setContactName('');
    setContactEmail('');
    setContactMsg('');
    onToast?.('Support message queued. Expect a reply within 24–48 hours.');
  };

  const handleAbuseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rl = checkRateLimit('abuse-report', 4, 120_000);
    if (!rl.allowed) {
      play('warning');
      onToast?.(`Please wait ${rl.retryAfterSec}s before submitting another report.`);
      return;
    }
    const cleanTarget = sanitizeText(targetRef, 120);
    const cleanDetails = sanitizeMultilineText(abuseDetails, 1000);
    if (cleanTarget.length < 2 || cleanDetails.length < 10) {
      play('error');
      onToast?.('Please identify the listing/user and provide at least 10 characters.');
      return;
    }
    const report: AbuseReport = {
      id: `rep-${Date.now()}`,
      targetRef: cleanTarget,
      category: sanitizeText(abuseCat, 48),
      details: cleanDetails,
      status: 'open',
      createdAtISO: new Date().toISOString(),
    };
    play('success');
    trackEvent('abuse_report_submitted', 'trust', { category: report.category });
    onSubmitAbuseReport?.(report);
    setAbuseSent(true);
    setTargetRef('');
    setAbuseDetails('');
    onToast?.('Safety report logged for Trust & Admin review.');
  };

  const tabs: { id: LegalSectionId; label: string; icon: React.ReactNode }[] = [
    { id: 'privacy', label: 'Privacy Policy', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'terms', label: 'Terms', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'refund', label: 'Refund & Payouts', icon: <RefreshCw className="w-3.5 h-3.5" /> },
    { id: 'cookies', label: 'Cookie Notice', icon: <Cookie className="w-3.5 h-3.5" /> },
    { id: 'contact', label: 'Contact', icon: <Mail className="w-3.5 h-3.5" /> },
    { id: 'report', label: 'Report / Abuse', icon: <Flag className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <FileText className="w-6 h-6 text-[#2DD4BF]" />
            <span>Trust, Legal & Compliance Center</span>
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Transparent rules for privacy, escrow payouts, refunds, cookies, support contact, and safety reporting.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-900/5 p-1.5 dark:bg-white/5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                play('tick');
                setTab(t.id);
              }}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition ${
                tab === t.id ? 'aurora-cta-bg text-white shadow-sm' : 'opacity-75 hover:opacity-100'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-6 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4 text-sm leading-relaxed text-slate-900/85 dark:text-slate-300">
        {tab === 'privacy' && (
          <>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#2DD4BF]" /> Privacy Policy & Vault Architecture
            </h2>
            <p>
              Launchpad collects only the profile fields you explicitly provide (display name, interests, skills, and city). Your email address, phone number, device identifier, and withdrawal details are stored strictly inside your private encrypted document path (`users/{'{uid}'}/private`).
            </p>
            <p>
              Every opportunity registration displays a consent preview showing the exact fields shared with the organiser. We never sell or broker browsing activity to third-party advertising networks, and you can export or erase your data at any time from Settings.
            </p>
          </>
        )}

        {tab === 'terms' && (
          <>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Scale className="w-5 h-5 text-[#22D3EE]" /> Terms of Service
            </h2>
            <p>
              By creating an account or browsing Launchpad, builders commit to submitting authentic work and maintaining one verified account per person. Automated bots, duplicate referral farming, or falsified check-ins result in point forfeiture and account suspension.
            </p>
            <p>
              Organisers posting paid gigs, internships, bounties, UGC tasks, or mentor sessions guarantee accurate compensation disclosures, non-discriminatory eligibility, and timely verification of completed work.
            </p>
          </>
        )}

        {tab === 'refund' && (
          <>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-[#FACC15]" /> Refund & Payout Policy
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
              <li>
                <strong>Points Conversion & Caps:</strong> Launch Points convert at <strong>100 pts = ₹10</strong> (₹0.10/pt). Activity earnings are capped at 100 pts/day and 3,000 pts/month to keep the reward pool sustainable.
              </li>
              <li>
                <strong>Referral Releases:</strong> The +100 pt referral reward remains pending until the invited friend joins with a verified account and completes their first Launchpad opportunity.
              </li>
              <li>
                <strong>Withdrawals:</strong> Minimum withdrawal is <strong>5,000 pts (₹500)</strong> via UPI or Bank Transfer. Admin compliance audits every request within <strong>3–5 business days</strong>.
              </li>
              <li>
                <strong>Organiser Escrow & Mentor Refunds:</strong> Organiser budgets are escrowed upon listing creation with a 10% platform commission. Unfilled paid campaigns are refunded net of payment gateway fees if cancelled before submissions close. Mentor bookings can be rescheduled free up to 6 hours prior or refunded in full if canceled by the mentor.
              </li>
            </ul>
          </>
        )}

        {tab === 'cookies' && (
          <>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Cookie className="w-5 h-5 text-[#EC4899]" /> Cookie & Local Storage Notice
            </h2>
            <p>
              Launchpad uses essential cookies and browser storage (`localStorage` / IndexedDB service-worker cache) strictly for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Preserving your Firebase authentication session and theme/sound accessibility settings.</li>
              <li>Storing a random device fingerprint ID solely for duplicate-referral anti-abuse protection.</li>
              <li>Caching core application assets so Launchpad opens cleanly offline as an installed PWA.</li>
            </ul>
          </>
        )}

        {tab === 'contact' && (
          <form onSubmit={handleContactSubmit} className="space-y-4 max-w-xl">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#22D3EE]" /> Contact Launchpad Support
            </h2>
            <p className="text-xs opacity-80">
              Questions about payouts, organiser verification, or privacy requests? Reach our team directly.
            </p>
            {contactSent && (
              <div className="rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 p-3 text-xs text-[#0D9488] dark:text-[#2DD4BF] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Your ticket has been received. Expect a response within 24–48 hours.</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="contact-name" className="block font-semibold mb-1">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/15 dark:bg-white/5"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block font-semibold mb-1">
                  Reply Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/15 dark:bg-white/5"
                />
              </div>
            </div>
            <div className="text-xs">
              <label htmlFor="contact-topic" className="block font-semibold mb-1">
                Topic
              </label>
              <select
                id="contact-topic"
                value={contactTopic}
                onChange={(e) => setContactTopic(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/15 dark:bg-[#0F172E]"
              >
                <option>Account & Privacy Support</option>
                <option>Withdrawal & Payout Inquiry</option>
                <option>Organiser Escrow & Billing</option>
                <option>Data Export / Erasure Request</option>
              </select>
            </div>
            <div className="text-xs">
              <label htmlFor="contact-msg" className="block font-semibold mb-1">
                Message
              </label>
              <textarea
                id="contact-msg"
                rows={4}
                required
                maxLength={1000}
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Describe your request clearly..."
                className="w-full rounded-xl border border-slate-900/15 bg-white p-3 dark:border-white/15 dark:bg-white/5"
              />
            </div>
            <button
              type="submit"
              className="aurora-cta-bg min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          </form>
        )}

        {tab === 'report' && (
          <form onSubmit={handleAbuseSubmit} className="space-y-4 max-w-xl">
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Flag className="w-5 h-5 text-rose-500" /> Report Listing, Fraud or Abuse
            </h2>
            <p className="text-xs opacity-80">
              Help keep Launchpad safe. Flag misleading payouts, unpaid bounty disputes, spam, or suspicious accounts for immediate Admin review.
            </p>
            {abuseSent && (
              <div className="rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 p-3 text-xs text-[#0D9488] dark:text-[#2DD4BF] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Report submitted to the Trust & Admin Safety Queue.</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="abuse-target" className="block font-semibold mb-1">
                  Listing Title, URL or Username
                </label>
                <input
                  id="abuse-target"
                  type="text"
                  required
                  value={targetRef}
                  onChange={(e) => setTargetRef(e.target.value)}
                  placeholder="e.g. opp-gig-bug-fix or @handle"
                  className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/15 dark:bg-white/5"
                />
              </div>
              <div>
                <label htmlFor="abuse-cat" className="block font-semibold mb-1">
                  Violation Category
                </label>
                <select
                  id="abuse-cat"
                  value={abuseCat}
                  onChange={(e) => setAbuseCat(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/15 dark:bg-[#0F172E]"
                >
                  <option>Misleading Listing / Fake Payout</option>
                  <option>Harassment or Unsafe Venue</option>
                  <option>Referral / Duplicate Account Abuse</option>
                  <option>Phishing or Off-Platform Payment Scam</option>
                </select>
              </div>
            </div>
            <div className="text-xs">
              <label htmlFor="abuse-details" className="block font-semibold mb-1">
                Evidence & Context
              </label>
              <textarea
                id="abuse-details"
                rows={4}
                required
                maxLength={1000}
                value={abuseDetails}
                onChange={(e) => setAbuseDetails(e.target.value)}
                placeholder="Include timestamps, organiser claims, or transaction IDs..."
                className="w-full rounded-xl border border-slate-900/15 bg-white p-3 dark:border-white/15 dark:bg-white/5"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 text-xs font-semibold text-white hover:bg-rose-500 transition"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Submit Abuse Report</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

/* 4. 404 LOST ASTRONAUT PAGE */
export const NotFoundPage: React.FC<{ onBackHome: () => void }> = ({ onBackHome }) => {
  const { play } = useSound();
  return (
    <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-10 text-center dark:border-slate-800/90 dark:bg-slate-900/75 space-y-4">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED]/20 to-[#22D3EE]/20 text-4xl">
        👩‍🚀
      </div>
      <h1 className="font-display text-2xl font-bold">404 · Drifted Out of Orbit</h1>
      <p className="mx-auto max-w-md text-xs leading-relaxed opacity-75">
        That sector of the Aurora Launch chart doesn’t exist yet. Let’s fire thrusters back to Mission Control!
      </p>
      <button
        type="button"
        onClick={() => {
          play('warp');
          onBackHome();
        }}
        className="aurora-cta-bg min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white"
      >
        <Rocket className="w-4 h-4" />
        <span>Return to Home Base</span>
      </button>
    </div>
  );
};

