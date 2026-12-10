import React, { useState } from 'react';
import {
  Cookie,
  Download,
  MessageSquareHeart,
  Share,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useSound } from '../hooks/useSound';
import { trackEvent } from '../utils/analytics';

export const CookieConsentBanner: React.FC<{
  accepted: boolean;
  onAccept: () => void;
  onOpenCookiePolicy: () => void;
}> = ({ accepted, onAccept, onOpenCookiePolicy }) => {
  const { play } = useSound();
  if (accepted) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and local storage notice"
      className="fixed bottom-20 left-4 right-4 md:bottom-5 md:left-72 md:right-auto md:max-w-lg z-40 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-2xl backdrop-blur-xl dark:border-slate-700/90 dark:bg-[#0F172A]/95"
    >
      <div className="flex items-start gap-3 text-xs">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE]">
          <Cookie className="w-4 h-4" />
        </div>
        <div className="space-y-2">
          <p className="leading-relaxed text-slate-900/80 dark:text-slate-200">
            Launchpad uses essential local storage & session tokens for authentication, offline caching, and your preference settings—never ad trackers.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                play('success');
                trackEvent('cookie_consent_accepted', 'trust');
                onAccept();
              }}
              className="aurora-cta-bg min-h-[32px] rounded-xl px-3.5 text-[11px] font-semibold text-white"
            >
              Accept Essential
            </button>
            <button
              type="button"
              onClick={() => {
                play('tap');
                onOpenCookiePolicy();
              }}
              className="min-h-[32px] rounded-xl border border-slate-900/15 px-3 text-[11px] font-semibold dark:border-white/15"
            >
              Cookie Notice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FloatingFeedbackAndPWABar: React.FC<{
  onOpenFeedback: () => void;
}> = ({ onOpenFeedback }) => {
  const { play } = useSound();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  return (
    <>
      <div className="fixed bottom-20 right-4 md:bottom-5 md:right-5 z-30 flex items-center gap-2">
        {!isInstalled && (isInstallable || isIOS) && (
          <button
            type="button"
            onClick={() => {
              play('tap');
              if (isInstallable) {
                trackEvent('pwa_install_clicked', 'pwa');
                void install();
              } else {
                setIosGuideOpen(true);
              }
            }}
            aria-label="Install Launchpad PWA App"
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/40 bg-white/95 px-3.5 text-xs font-semibold text-[#0891B2] shadow-lg backdrop-blur-md hover:scale-105 transition dark:bg-[#0F172A]/95 dark:text-[#22D3EE]"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Install App</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            play('modalOpen');
            onOpenFeedback();
          }}
          aria-label="Send quick feedback"
          className="aurora-cta-bg min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white shadow-lg shadow-[#0EA5E9]/30 hover:brightness-110 transition"
        >
          <MessageSquareHeart className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Feedback</span>
        </button>
      </div>

      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setIosGuideOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-slate-200/90 bg-white p-5 text-xs shadow-2xl dark:border-slate-700/90 dark:bg-[#0F172A] space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="font-display text-sm font-bold flex items-center gap-1.5">
                <Share className="w-4 h-4 text-[#22D3EE]" />
                <span>Install on iOS / iPadOS</span>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Close iOS install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="leading-relaxed opacity-85">
              Tap the Safari <strong>Share</strong> button at the bottom of your screen, scroll down, and tap{' '}
              <strong>Add to Home Screen</strong> for offline Launchpad access.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
