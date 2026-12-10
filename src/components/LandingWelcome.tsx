import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lock,
  Moon,
  Palette,
  Quote,
  Rocket,
  ShieldCheck,
  Sparkles,
  Sun,
  Volume2,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { HELP_FAQS, LANDING_TESTIMONIALS } from '../data/socialData';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import { LanguageCode } from '../types/launchpad';
import { BrandMark } from './BrandMark';

interface LandingWelcomeProps {
  language: LanguageCode;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onToggleLanguage: () => void;
  onStartOnboarding: () => void;
  onQuickPreview: () => void;
}

const SHOWCASE_TABS = [
  {
    id: 'match',
    label: 'Match Engine',
    icon: <Rocket className="w-4 h-4 text-[#2DD4BF]" />,
    title: 'Transparent 4-signal matching',
    desc: 'Every card reveals exact points across Interests (40%), Skills (30%), City distance (15%), and Preferences (15%)—plus missing-skill prep tips.',
    metric: '96% Match Precision',
  },
  {
    id: 'privacy',
    label: 'Privacy Vault',
    icon: <ShieldCheck className="w-4 h-4 text-[#22D3EE]" />,
    title: 'Zero passive contact leakage',
    desc: 'Preview every field an organiser will see before clicking confirm. Email and phone remain hidden by default.',
    metric: '100% Consent Controlled',
  },
  {
    id: 'themes',
    label: '6 Aurora Themes',
    icon: <Palette className="w-4 h-4 text-[#EC4899]" />,
    title: 'Custom cosmos & Web Audio studio',
    desc: 'Switch between Aurora Night, Solar Flare, Ocean Drift, Sakura Dusk, Neon Grid, and Daybreak Light—paired with 7 musical sound packs.',
    metric: '7 Pentatonic Packs',
  },
  {
    id: 'copilot',
    label: 'NOVA AI',
    icon: <Sparkles className="w-4 h-4 text-[#FACC15]" />,
    title: 'Autonomous Opportunity Navigator',
    desc: 'Ask for "beginner-friendly React sprints this weekend" and get curated verified picks in seconds.',
    metric: 'Instant Curated Picks',
  },
];

function useAnimatedCounter(target: number, durationMs = 1100): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return val;
}

export const LandingWelcome: React.FC<LandingWelcomeProps> = ({
  language,
  onToggleLanguage,
  onStartOnboarding,
  onQuickPreview,
}) => {
  const { resolvedTheme, toggleDaybreakWithReveal } = useSettings();
  const { play } = useSound();
  const [activeShowcase, setActiveShowcase] = useState(0);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const countOpps = useAnimatedCounter(1280);
  const countCities = useAnimatedCounter(18);
  const countVerified = useAnimatedCounter(100);

  const isLight = resolvedTheme === 'daybreak-light';

  const steps = [
    {
      num: '01',
      title: language === 'hi' ? 'अपनी रुचियाँ चुनें' : 'Share your interests',
      desc:
        language === 'hi'
          ? 'टेक, डिज़ाइन, संगीत, खेल या स्वयंसेवा चुनें।'
          : 'Pick topics, skills, and your city in under 30 seconds.',
      icon: <Sparkles className="w-4 h-4 text-[#EC4899]" />,
    },
    {
      num: '02',
      title: language === 'hi' ? 'पारदर्शी मैच स्कोर' : 'Get matched',
      desc:
        language === 'hi'
          ? 'देखें कि कोई अवसर आपसे क्यों मेल खाता है।'
          : 'See exact match percentages and skill fit breakdowns.',
      icon: <Rocket className="w-4 h-4 text-[#2DD4BF]" />,
    },
    {
      num: '03',
      title: language === 'hi' ? 'शहर और मैप एक्सप्लोर करें' : 'Explore your city',
      desc:
        language === 'hi'
          ? 'फ़िल्टर, मैप व्यू या NOVA AI का उपयोग करें।'
          : 'Browse curated events on an interactive map or ask NOVA.',
      icon: <Compass className="w-4 h-4 text-[#22D3EE]" />,
    },
    {
      num: '04',
      title: language === 'hi' ? 'नियंत्रित पंजीकरण' : 'Register privately',
      desc:
        language === 'hi'
          ? 'आयोजक केवल वही देखते हैं जिसकी आप अनुमति देते हैं।'
          : 'Preview exactly what organisers see before confirming.',
      icon: <ShieldCheck className="w-4 h-4 text-[#FACC15]" />,
    },
  ];

  const activeTestimonial = LANDING_TESTIMONIALS[testimonialIdx];
  const currentTab = SHOWCASE_TABS[activeShowcase];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
        <BrandMark />
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              play('tap');
              onToggleLanguage();
            }}
            className="min-h-[40px] rounded-xl border border-slate-200/90 bg-white/75 px-3 text-xs font-semibold text-[#0F172A] backdrop-blur-md transition hover:bg-white dark:border-slate-800/90 dark:bg-white/5 dark:text-[#F8FAFC] dark:hover:bg-white/10 whitespace-nowrap"
          >
            {language === 'en' ? 'हिंदी' : 'English'}
          </button>
          <button
            type="button"
            onClick={(e) => {
              play('themeSwitch');
              toggleDaybreakWithReveal({ clientX: e.clientX, clientY: e.clientY });
            }}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/75 px-3 text-xs font-semibold text-[#0F172A] backdrop-blur-md transition hover:bg-white dark:border-slate-800/90 dark:bg-white/5 dark:text-[#F8FAFC] dark:hover:bg-white/10"
            aria-label="Toggle Daybreak Light and Aurora Night"
          >
            {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-[#FACC15]" />}
            <span className="hidden sm:inline">{isLight ? 'Aurora Night' : 'Daybreak'}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:py-12 space-y-14">
        {/* Hero Grid */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
              <Lock className="w-3.5 h-3.5" />
              <span>{t(language, 'privacyPromise')}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-[#0F172A] dark:text-[#F8FAFC] [text-wrap:balance]">
              <span className="aurora-gradient-text">
                {t(language, 'onboardingWelcomeTitle')}
              </span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-900/75 dark:text-[#94A3B8]">
              {t(language, 'onboardingWelcomeSubtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  play('intro');
                  onStartOnboarding();
                }}
                className="aurora-cta-bg inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0EA5E9]/25 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[#22D3EE] whitespace-nowrap"
              >
                <span>{t(language, 'startOnboarding')}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <button
                type="button"
                onClick={() => {
                  play('cardOpen');
                  onQuickPreview();
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-slate-900/15 bg-white/80 px-5 py-3 text-sm font-semibold text-[#0F172A] backdrop-blur-md transition hover:bg-white dark:border-slate-700/90 dark:bg-slate-900/70 dark:text-[#F8FAFC] dark:hover:bg-white/10 whitespace-nowrap"
              >
                <span>{t(language, 'quickDemo')}</span>
              </button>
            </div>

            {/* Live Animated Counters */}
            <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-200/70 dark:border-white/10 max-w-lg">
              <div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {countOpps.toLocaleString()}+
                </div>
                <div className="text-[11px] text-slate-900/65 dark:text-[#94A3B8]">
                  Verified Opportunities
                </div>
              </div>
              <div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                  {countCities}
                </div>
                <div className="text-[11px] text-slate-900/65 dark:text-[#94A3B8]">
                  Active Cities & Remote
                </div>
              </div>
              <div>
                <div className="font-display font-mono-tabular text-2xl font-bold text-[#EC4899]">
                  {countVerified}%
                </div>
                <div className="text-[11px] text-slate-900/65 dark:text-[#94A3B8]">
                  Consent-First Privacy
                </div>
              </div>
            </div>
          </div>

          {/* Animated Product Preview Card */}
          <div className="lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="glass-surface glow-border-hover relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/85 p-5 shadow-xl backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/75"
            >
              <div
                className="h-28 rounded-2xl p-4 flex flex-col justify-between text-white"
                style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #0EA5E9 55%, #14B8A6 100%)' }}
              >
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>Tech · Hackathon</span>
                  <span className="font-mono-tabular text-[#FACC15]">Closes in 1d 14h</span>
                </div>
                <div className="font-display text-lg font-bold">Aurora Builders AI Hackathon</div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#0F172A] dark:text-slate-200">
                    <span>Bengaluru Civic Tech Collective</span>
                    <BadgeCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
                  </div>
                  <p className="mt-1 text-xs text-slate-900/65 dark:text-[#94A3B8]">
                    Matches your Tech interest + React skill · 3 km away
                  </p>
                </div>
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#2DD4BF] font-mono-tabular text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                  96%
                </div>
              </div>

              <div className="mt-4 border-t border-slate-200/90 dark:border-slate-800/90 pt-3 flex items-center justify-between text-xs text-slate-900/70 dark:text-[#94A3B8]">
                <span>154 people registered</span>
                <span className="text-[#0D9488] dark:text-[#2DD4BF] font-medium">Email & phone hidden</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* 4-Step Walkthrough */}
        <section>
          <h2 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {t(language, 'howItWorks')}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div
                key={step.num}
                className="glass-surface rounded-2xl border border-slate-200/90 bg-white/75 p-4 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-semibold text-slate-900/50 dark:text-[#94A3B8]">
                    {step.num}
                  </span>
                  {step.icon}
                </div>
                <h3 className="mt-2.5 font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-900/70 dark:text-[#94A3B8]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Launchpad 2.0 Feature Showcase */}
        <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/80 p-5 sm:p-7 dark:border-slate-800/90 dark:bg-slate-900/65">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-[#2DD4BF]">Launchpad 2.0 Spotlight</span>
              <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Explore what makes discovery effortless
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-900/65 dark:text-[#94A3B8]">
              <Volume2 className="w-3.5 h-3.5 text-[#22D3EE]" />
              <span>Interactive audio feedback ready</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {SHOWCASE_TABS.map((tab, idx) => {
              const active = idx === activeShowcase;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    play('tabSwitch');
                    setActiveShowcase(idx);
                  }}
                  className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                    active
                      ? 'border-transparent aurora-cta-bg text-white shadow-sm'
                      : 'border-slate-200/90 bg-white/75 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/5 dark:text-slate-200'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-900/[0.03] p-5 dark:border-white/10 dark:bg-white/[0.04]"
            >
              <div className="space-y-1.5 max-w-2xl">
                <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {currentTab.title}
                </h3>
                <p className="text-sm text-slate-900/75 dark:text-[#94A3B8]">{currentTab.desc}</p>
              </div>
              <div className="shrink-0 rounded-xl bg-[#2DD4BF]/15 px-4 py-2 font-mono-tabular text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF]">
                {currentTab.metric}
              </div>
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Testimonials Carousel + FAQ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6">
          {/* Testimonials */}
          <div className="lg:col-span-5 glass-surface rounded-3xl border border-slate-200/90 bg-white/80 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/65 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EC4899]">
                <Quote className="w-4 h-4" />
                <span>Community Voices</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    play('tap');
                    setTestimonialIdx(
                      (i) => (i - 1 + LANDING_TESTIMONIALS.length) % LANDING_TESTIMONIALS.length
                    );
                  }}
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl border border-slate-200/90 bg-white/70 dark:border-white/10 dark:bg-white/5"
                  aria-label="Previous testimonial"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    play('tap');
                    setTestimonialIdx((i) => (i + 1) % LANDING_TESTIMONIALS.length);
                  }}
                  className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl border border-slate-200/90 bg-white/70 dark:border-white/10 dark:bg-white/5"
                  aria-label="Next testimonial"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTestimonial.name}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-3"
              >
                <p className="text-sm leading-relaxed text-[#0F172A] dark:text-slate-200">
                  “{activeTestimonial.quote}”
                </p>
                <div className="text-xs">
                  <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {activeTestimonial.name}
                  </div>
                  <div className="text-slate-900/65 dark:text-[#94A3B8]">{activeTestimonial.role}</div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex gap-1.5">
              {LANDING_TESTIMONIALS.map((item, idx) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    play('tick');
                    setTestimonialIdx(idx);
                  }}
                  aria-label={`Show testimonial from ${item.name}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === testimonialIdx ? 'w-6 aurora-cta-bg' : 'w-2 bg-slate-400/40'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="lg:col-span-7 glass-surface rounded-3xl border border-slate-200/90 bg-white/80 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/65 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-slate-200/80 dark:divide-white/10">
              {HELP_FAQS.slice(0, 4).map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={faq.q} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        play(open ? 'chipDeselect' : 'tap');
                        setOpenFaqIdx(open ? null : idx);
                      }}
                      className="flex w-full items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {open && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-900/70 dark:text-[#94A3B8]">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
