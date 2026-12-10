import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  MapPin,
  Plus,
  Rocket,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CITIES, EVENT_TYPES, INTEREST_CATEGORIES, SUGGESTED_SKILLS } from '../data/categories';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import {
  CostPreference,
  EventType,
  InterestCategory,
  LanguageCode,
  ModePreference,
  UserProfile,
} from '../types/launchpad';
import { BrandMark } from './BrandMark';
import { CategoryIcon } from './CategoryIcon';

interface OnboardingFlowProps {
  initialProfile: UserProfile;
  language: LanguageCode;
  onComplete: (updated: UserProfile) => void;
  onBackToWelcome: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialProfile,
  language,
  onComplete,
  onBackToWelcome,
}) => {
  const { play, combo } = useSound();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [launching, setLaunching] = useState(false);
  const [countdownNum, setCountdownNum] = useState<number>(3);

  const [name, setName] = useState(initialProfile.name || 'Explorer');
  const [interests, setInterests] = useState<InterestCategory[]>(initialProfile.interests);
  const [skills, setSkills] = useState<string[]>(initialProfile.skills);
  const [skillQuery, setSkillQuery] = useState('');
  const [eventTypes, setEventTypes] = useState<EventType[]>(initialProfile.preferences.eventTypes);
  const [mode, setMode] = useState<ModePreference>(initialProfile.preferences.mode);
  const [cost, setCost] = useState<CostPreference>(initialProfile.preferences.cost);
  const [city, setCity] = useState(initialProfile.city);
  const [citySearch, setCitySearch] = useState('');

  const filteredSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    const all = Array.from(new Set([...SUGGESTED_SKILLS, ...skills]));
    return q ? all.filter((s) => s.toLowerCase().includes(q)) : all;
  }, [skillQuery, skills]);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    return q
      ? CITIES.filter(
          (c) => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
        )
      : CITIES;
  }, [citySearch]);

  const toggleInterest = (cat: InterestCategory, ev?: React.MouseEvent) => {
    const exists = interests.includes(cat);
    if (exists) {
      play('chipDeselect', { x: ev?.clientX, y: ev?.clientY });
      setInterests((prev) => prev.filter((item) => item !== cat));
    } else {
      combo({ x: ev?.clientX, y: ev?.clientY });
      setInterests((prev) => [...prev, cat]);
    }
  };

  const toggleSkill = (skill: string, ev?: React.MouseEvent) => {
    const exists = skills.includes(skill);
    if (exists) {
      play('chipDeselect', { x: ev?.clientX, y: ev?.clientY });
      setSkills((prev) => prev.filter((s) => s !== skill));
    } else {
      combo({ x: ev?.clientX, y: ev?.clientY });
      setSkills((prev) => [...prev, skill]);
    }
  };

  const handleAddCustomSkill = () => {
    const trimmed = skillQuery.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      combo();
      setSkills((prev) => [...prev, trimmed]);
    }
    setSkillQuery('');
  };

  const toggleEventType = (type: EventType, ev?: React.MouseEvent) => {
    const exists = eventTypes.includes(type);
    if (exists) {
      play('chipDeselect', { x: ev?.clientX, y: ev?.clientY });
      setEventTypes((prev) => prev.filter((item) => item !== type));
    } else {
      combo({ x: ev?.clientX, y: ev?.clientY });
      setEventTypes((prev) => [...prev, type]);
    }
  };

  useEffect(() => {
    if (!launching) return;
    setCountdownNum(3);
    const t1 = window.setTimeout(() => setCountdownNum(2), 480);
    const t2 = window.setTimeout(() => setCountdownNum(1), 960);
    const t3 = window.setTimeout(() => setCountdownNum(0), 1440);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [launching]);

  const handleFinish = () => {
    setLaunching(true);
    play('launch');
    const updated: UserProfile = {
      ...initialProfile,
      name: name.trim() || 'Explorer',
      interests: interests.length > 0 ? interests : ['Tech', 'Design'],
      skills,
      city,
      preferences: {
        eventTypes,
        mode,
        cost,
      },
      onboardingComplete: true,
      points: Math.max(initialProfile.points, 80),
      unlockedBadges: Array.from(new Set([...initialProfile.unlockedBadges, 'first-liftoff'])),
    };
    window.setTimeout(() => {
      onComplete(updated);
    }, 2200);
  };

  return (
    <div className="min-h-screen flex flex-col px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            play('tap');
            if (step === 1) onBackToWelcome();
            else setStep((s) => (s - 1) as 1 | 2);
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-900/75 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/10"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t(language, 'backBtn')}</span>
        </button>

        <BrandMark showWordmark={false} />

        <div className="font-mono-tabular text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
          Step {step}/3
        </div>
      </div>

      {/* Progress bar */}
      <div className="mx-auto mt-4 w-full max-w-3xl">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
          <motion.div
            className="aurora-cta-bg h-full rounded-full"
            initial={false}
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* Full-Screen Rocket Launch Overlay */}
      <AnimatePresence>
        {launching && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070B1A]/95 p-6 text-center text-white backdrop-blur-xl"
          >
            <motion.div
              key={countdownNum}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1.1, opacity: 1 }}
              className="font-display font-mono-tabular text-6xl sm:text-7xl font-bold aurora-gradient-text"
            >
              {countdownNum > 0 ? countdownNum : 'LIFTOFF!'}
            </motion.div>

            <motion.div
              initial={{ y: 40, scale: 0.9 }}
              animate={
                countdownNum === 0
                  ? { y: -220, scale: 1.35, opacity: 0.2 }
                  : { y: [0, -6, 0], scale: 1.05 }
              }
              transition={
                countdownNum === 0
                  ? { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
                  : { duration: 0.45, repeat: Infinity }
              }
              className="mt-8 relative flex h-24 w-24 items-center justify-center rounded-3xl aurora-cta-bg shadow-2xl shadow-[#EC4899]/40"
            >
              <Rocket className="w-12 h-12 text-white" />
              <motion.div
                animate={{ scaleY: [0.8, 1.4, 0.9], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 0.25, repeat: Infinity }}
                className="absolute -bottom-6 h-8 w-6 rounded-full bg-gradient-to-b from-amber-300 via-orange-500 to-transparent blur-[2px]"
              />
            </motion.div>

            <h2 className="mt-10 font-display text-2xl font-bold">
              {language === 'hi' ? 'लॉन्चपैड तैयार हो रहा है...' : 'Calibrating your Aurora Launchpad...'}
            </h2>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-indigo-200">
              <Sparkles className="w-4 h-4 text-[#2DD4BF]" />
              <span>
                {language === 'hi'
                  ? `${city} में आपके लिए सर्वश्रेष्ठ अवसर खोजे जा रहे हैं।`
                  : `Matching verified opportunities in ${city} with zero data leakage.`}
              </span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Wizard Card */}
      <div className="mx-auto mt-6 flex w-full max-w-3xl flex-1 flex-col justify-between">
        {!launching && (
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-6 sm:p-8 shadow-xl backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70"
            >
              {/* Privacy Reassurance on every step */}
              <div className="mb-5 flex items-center gap-2 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>{t(language, 'privacyPromise')}</span>
              </div>

              {step === 1 && (
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {t(language, 'step1Title')}
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-900/70 dark:text-[#94A3B8]">
                    {t(language, 'step1Subtitle')}
                  </p>

                  <div className="mt-5">
                    <label
                      htmlFor="onboard-name"
                      className="block text-xs font-medium text-slate-900/75 dark:text-[#94A3B8]"
                    >
                      {language === 'hi' ? 'हम आपको किस नाम से बुलाएँ?' : 'First name or nickname'}
                    </label>
                    <input
                      id="onboard-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aarav"
                      className="mt-1.5 w-full max-w-xs rounded-xl border border-slate-900/15 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0EA5E9] focus:outline-none dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                    />
                  </div>

                  <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {INTEREST_CATEGORIES.map((cat) => {
                      const active = interests.includes(cat.id);
                      return (
                        <motion.button
                          key={cat.id}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => toggleInterest(cat.id)}
                          aria-pressed={active}
                          className={`relative flex min-h-[52px] items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${
                            active
                              ? 'border-transparent text-white shadow-md'
                              : 'border-slate-200/90 bg-white/70 text-[#0F172A] hover:border-slate-900/25 dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-[#F8FAFC] dark:hover:bg-white/10'
                          }`}
                          style={
                            active
                              ? {
                                  background: `linear-gradient(135deg, ${cat.gradientFrom}, ${cat.gradientTo})`,
                                }
                              : undefined
                          }
                        >
                          <CategoryIcon category={cat.id} className="w-4 h-4 shrink-0" />
                          <span className="truncate">
                            {language === 'hi' ? cat.labelHi : cat.id}
                          </span>
                          {active && <Check className="ml-auto w-4 h-4 shrink-0" />}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {t(language, 'step2Title')}
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-900/70 dark:text-[#94A3B8]">
                    {t(language, 'step2Subtitle')}
                  </p>

                  {/* Search & custom add */}
                  <div className="mt-5 flex gap-2">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-900/45 dark:text-[#94A3B8]" />
                      <input
                        type="text"
                        value={skillQuery}
                        onChange={(e) => setSkillQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomSkill();
                          }
                        }}
                        placeholder={
                          language === 'hi'
                            ? 'कौशल खोजें या नया जोड़ें (उदा. Figma, Python)...'
                            : 'Search skills or type custom skill...'
                        }
                        className="w-full min-h-[44px] rounded-xl border border-slate-900/15 bg-white pl-10 pr-4 text-sm text-[#0F172A] focus:border-[#0EA5E9] focus:outline-none dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCustomSkill}
                      disabled={!skillQuery.trim()}
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#0284C7] dark:bg-[#0EA5E9] px-4 text-sm font-semibold text-white disabled:opacity-40 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add</span>
                    </button>
                  </div>

                  {skills.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {skills.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#2DD4BF]/15 px-3 py-1 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]"
                        >
                          <span>{skill}</span>
                          <X className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-1">
                    {filteredSkills.map((skill) => {
                      const active = skills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          aria-pressed={active}
                          className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                              : 'border-slate-200/90 bg-white/70 text-[#0F172A] hover:border-slate-900/25 dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
                          }`}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t(language, 'step3Title')}
                    </h1>
                    <p className="mt-1.5 text-sm text-slate-900/70 dark:text-[#94A3B8]">
                      {t(language, 'step3Subtitle')}
                    </p>
                  </div>

                  {/* Event types */}
                  <div>
                    <h2 className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                      {language === 'hi' ? 'अवसर का प्रकार' : 'Opportunity types'}
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {EVENT_TYPES.map((type) => {
                        const active = eventTypes.includes(type.id);
                        return (
                          <button
                            key={type.id}
                            type="button"
                            onClick={() => toggleEventType(type.id)}
                            aria-pressed={active}
                            className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                              active
                                ? 'border-transparent aurora-cta-bg text-white'
                                : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
                            }`}
                          >
                            {language === 'hi' ? type.labelHi : type.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mode & Free/Paid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h2 className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                        {language === 'hi' ? 'मोड' : 'Participation mode'}
                      </h2>
                      <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
                        {(['in-person', 'online', 'both'] as ModePreference[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMode(m)}
                            className={`min-h-[40px] rounded-lg text-xs font-semibold capitalize transition ${
                              mode === m
                                ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#0EA5E9] dark:text-white'
                                : 'text-slate-900/65 dark:text-[#94A3B8]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h2 className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                        {language === 'hi' ? 'शुल्क प्राथमिकता' : 'Cost preference'}
                      </h2>
                      <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
                        {(['free', 'paid', 'any'] as CostPreference[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCost(c)}
                            className={`min-h-[40px] rounded-lg text-xs font-semibold capitalize transition ${
                              cost === c
                                ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#0EA5E9] dark:text-white'
                                : 'text-slate-900/65 dark:text-[#94A3B8]'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* City Searchable Selector */}
                  <div>
                    <label
                      htmlFor="city-search"
                      className="text-xs font-semibold text-slate-900/70 dark:text-[#94A3B8]"
                    >
                      {language === 'hi' ? 'आपका शहर चुनें' : 'Choose your city'}
                    </label>
                    <div className="relative mt-2">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#2DD4BF]" />
                      <input
                        id="city-search"
                        type="text"
                        value={citySearch}
                        onChange={(e) => setCitySearch(e.target.value)}
                        placeholder={`Selected: ${city} — type to filter cities...`}
                        className="w-full min-h-[44px] rounded-xl border border-slate-900/15 bg-white pl-10 pr-4 text-sm text-[#0F172A] focus:border-[#0EA5E9] focus:outline-none dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
                      />
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-40 overflow-y-auto pr-1">
                      {filteredCities.map((c) => {
                        const selected = city === c.name;
                        return (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => setCity(c.name)}
                            className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                              selected
                                ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                                : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
                            }`}
                          >
                            <div className="font-semibold truncate">{c.name}</div>
                            <div className="text-[11px] opacity-70 truncate">{c.country}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-200/90 dark:border-slate-800/90 pt-5">
                <div className="text-xs text-slate-900/60 dark:text-[#94A3B8]">
                  {step === 1 && `${interests.length} selected`}
                  {step === 2 && `${skills.length} skills added`}
                  {step === 3 && `${city} · ${mode}`}
                </div>

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s + 1) as 2 | 3)}
                    className="aurora-cta-bg inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-110"
                  >
                    <span>{t(language, 'continueBtn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinish}
                    className="aurora-cta-bg inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#0EA5E9]/25 transition hover:brightness-110"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>{t(language, 'launchBtn')}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};
