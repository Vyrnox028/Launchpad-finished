import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  BadgeCheck,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../hooks/useSound';
import { Opportunity, RegistrationRecord, UserProfile } from '../types/launchpad';

interface CertificateModalProps {
  registration: RegistrationRecord;
  opportunity?: Opportunity;
  profile: UserProfile;
  reducedMotion: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
  }
  return currY;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  registration,
  opportunity,
  profile,
  reducedMotion,
  onClose,
  onToast,
}) => {
  const { formatDate, themeDef, settings } = useSettings();
  const { play } = useSound();
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const recipientName = registration.sharedFields?.name || profile.name;
  const organiserName =
    opportunity?.organiser.name ||
    registration.organiserName ||
    'Launchpad Verified Partner';
  const completionDate = formatDate(
    registration.completedAtISO || registration.registeredAtISO
  );
  const certId =
    registration.certificateId ||
    registration.ticketCode ||
    `LP-CERT-${registration.id.slice(-6).toUpperCase()}`;
  const shareUrl = `${window.location.origin}/?cert=${encodeURIComponent(certId)}`;
  const activeAccent = settings.appearance.accentColor || themeDef.defaultAccent;

  const handleCopyLink = async () => {
    play('sparkle');
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard API fallback ignored
    }
    setCopied(true);
    onToast('Verified certificate link copied!');
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    play('save');

    try {
      const canvas = document.createElement('canvas');
      const W = 1600;
      const H = 1000;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onToast('Unable to render image in this browser');
        setDownloading(false);
        return;
      }

      // 1. Canvas background gradient matching current theme
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, themeDef.canvasBg);
      bgGrad.addColorStop(1, themeDef.canvasTo);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle aurora radial glows
      const glow1 = ctx.createRadialGradient(260, 180, 20, 260, 180, 460);
      glow1.addColorStop(0, `${activeAccent}40`);
      glow1.addColorStop(1, 'transparent');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, W, H);

      const glow2 = ctx.createRadialGradient(1340, 820, 20, 1340, 820, 460);
      glow2.addColorStop(0, `${themeDef.accentSecondary}38`);
      glow2.addColorStop(1, 'transparent');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);

      // 2. Main Certificate Card
      drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 34);
      ctx.fillStyle = themeDef.surfaceSolid;
      ctx.fill();

      // Gradient outer border
      const borderGrad = ctx.createLinearGradient(56, 56, W - 56, H - 56);
      borderGrad.addColorStop(0, activeAccent);
      borderGrad.addColorStop(0.5, themeDef.accentWarm);
      borderGrad.addColorStop(1, themeDef.accentSecondary);
      ctx.lineWidth = 4;
      ctx.strokeStyle = borderGrad;
      ctx.stroke();

      // Inner hairline frame
      drawRoundedRect(ctx, 80, 80, W - 160, H - 160, 22);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = themeDef.isDark
        ? 'rgba(255,255,255,0.12)'
        : 'rgba(15,23,42,0.12)';
      ctx.stroke();

      // Top accent ribbon
      drawRoundedRect(ctx, 80, 80, W - 160, 10, 6);
      ctx.fillStyle = borderGrad;
      ctx.fill();

      // 3. Header: Brand & Verified Seal
      ctx.fillStyle = themeDef.inkSecondary;
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('LAUNCHPAD · VERIFIED CREDENTIAL', 132, 166);

      // Verified Pill on top right
      drawRoundedRect(ctx, W - 432, 128, 300, 52, 26);
      ctx.fillStyle = `${themeDef.accentWarm}24`;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = themeDef.accentWarm;
      ctx.stroke();
      ctx.fillStyle = themeDef.accentWarm;
      ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('✓  VERIFIED ACHIEVEMENT', W - 404, 161);

      // 4. Title & Recipient
      ctx.fillStyle = themeDef.inkPrimary;
      ctx.font = '800 54px system-ui, -apple-system, sans-serif';
      ctx.fillText('Certificate of Completion', 132, 260);

      ctx.fillStyle = themeDef.inkSecondary;
      ctx.font = '500 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('This credential proudly certifies that', 132, 326);

      ctx.fillStyle = activeAccent;
      ctx.font = '800 66px system-ui, -apple-system, sans-serif';
      ctx.fillText(recipientName, 132, 412);

      // Divider under recipient
      ctx.beginPath();
      ctx.moveTo(132, 438);
      ctx.lineTo(860, 438);
      ctx.lineWidth = 2;
      ctx.strokeStyle = `${activeAccent}66`;
      ctx.stroke();

      ctx.fillStyle = themeDef.inkSecondary;
      ctx.font = '500 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('has successfully completed the verified opportunity', 132, 496);

      // Opportunity Title
      ctx.fillStyle = themeDef.inkPrimary;
      ctx.font = '700 42px system-ui, -apple-system, sans-serif';
      const afterTitleY = wrapCanvasText(
        ctx,
        registration.opportunityTitle,
        132,
        564,
        W - 280,
        54
      );

      // Metadata row: Organiser, Date, Credential ID
      const metaY = Math.max(700, afterTitleY + 95);
      ctx.beginPath();
      ctx.moveTo(132, metaY - 38);
      ctx.lineTo(W - 132, metaY - 38);
      ctx.lineWidth = 1;
      ctx.strokeStyle = themeDef.isDark
        ? 'rgba(255,255,255,0.12)'
        : 'rgba(15,23,42,0.12)';
      ctx.stroke();

      const cols = [
        { label: 'HOSTED BY ORGANISER', val: organiserName, x: 132 },
        { label: 'COMPLETION DATE', val: completionDate, x: 640 },
        { label: 'CREDENTIAL ID', val: certId, x: 1060 },
      ];

      cols.forEach((c) => {
        ctx.fillStyle = themeDef.inkSecondary;
        ctx.font = '700 16px system-ui, -apple-system, sans-serif';
        ctx.fillText(c.label, c.x, metaY);
        ctx.fillStyle = themeDef.inkPrimary;
        ctx.font = '700 26px system-ui, -apple-system, sans-serif';
        ctx.fillText(c.val.slice(0, 32), c.x, metaY + 38);
      });

      // Footer verification URL
      ctx.fillStyle = themeDef.inkSecondary;
      ctx.font = '500 18px monospace';
      ctx.fillText(`Verify at ${shareUrl}`, 132, H - 112);

      // Export PNG
      await new Promise<void>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `launchpad-certificate-${certId}.png`;
            a.click();
            URL.revokeObjectURL(url);
          } else {
            const dataUrl = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `launchpad-certificate-${certId}.png`;
            a.click();
          }
          resolve();
        }, 'image/png');
      });

      onToast(`Saved certificate ${certId}.png`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Verified Opportunity Certificate"
      onClick={() => {
        play('modalClose');
        onClose();
      }}
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl space-y-4 my-auto"
      >
        {/* Styled Certificate Card */}
        <div
          className="glass-surface relative overflow-hidden rounded-3xl border-2 p-6 sm:p-8 shadow-2xl"
          style={{
            borderColor: activeAccent,
            background: `linear-gradient(145deg, ${themeDef.surfaceSolid} 0%, ${themeDef.canvasTo} 100%)`,
          }}
        >
          {/* Decorative corner glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-56 w-56 rounded-full blur-3xl opacity-35"
            style={{ background: activeAccent }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-24 h-56 w-56 rounded-full blur-3xl opacity-30"
            style={{ background: themeDef.accentSecondary }}
          />

          {/* Top bar */}
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${activeAccent}, ${themeDef.accentSecondary})`,
                }}
              >
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest opacity-70">
                  Launchpad Credential
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                  <BadgeCheck className="w-4 h-4" />
                  <span>Verified Certificate</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                play('modalClose');
                onClose();
              }}
              aria-label="Close certificate"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/15 bg-white/70 text-[#0F172A] hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Certificate Body */}
          <div className="relative z-10 mt-6 rounded-2xl border border-slate-900/10 bg-white/60 p-5 sm:p-7 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular uppercase tracking-wider opacity-70">
              <span>Certificate of Completion</span>
              <span className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Seal
              </span>
            </div>

            <div className="mt-4 space-y-1">
              <div className="text-xs opacity-70">Awarded to</div>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight"
                style={{ color: activeAccent }}
              >
                {recipientName}
              </h2>
            </div>

            <div className="mt-4 space-y-1">
              <div className="text-xs opacity-70">For completing the opportunity</div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {registration.opportunityTitle}
              </h3>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-900/10 pt-4 dark:border-white/10">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                  Organiser
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <span>{organiserName}</span>
                  <BadgeCheck className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
                </div>
              </div>

              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                  Completed On
                </div>
                <div className="mt-0.5 flex items-center gap-1 font-mono-tabular text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <Calendar className="w-3.5 h-3.5 opacity-70" />
                  <span>{completionDate}</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider opacity-60">
                  Credential ID
                </div>
                <div className="mt-0.5 font-mono-tabular text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]">
                  {certId}
                </div>
              </div>
            </div>
          </div>

          {/* Actions Row */}
          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular opacity-75">
              <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
              <span className="truncate max-w-[260px] sm:max-w-xs">{shareUrl}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white/85 px-4 text-xs font-semibold text-[#0F172A] transition hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-[#F8FAFC] whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#2DD4BF]" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPng}
                className="aurora-cta-bg min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white shadow-lg shadow-[#0EA5E9]/25 hover:brightness-110 transition whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Exporting PNG...' : 'Download as Image'}</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 mt-3 flex items-center justify-between text-[11px] opacity-65">
            <span>Shareable public verification via Launchpad Credential Ledger</span>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `I earned a verified Launchpad certificate for "${registration.opportunityTitle}" hosted by ${organiserName}! Verify here: ${shareUrl}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play('tap')}
              className="inline-flex items-center gap-1 font-semibold hover:underline"
            >
              <span>Share on WhatsApp</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
