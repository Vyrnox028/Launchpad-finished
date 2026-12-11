import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookmarkPlus,
  LayoutGrid,
  List,
  Map as MapIcon,
  Rocket,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { EVENT_TYPES, INTEREST_CATEGORIES } from '../data/categories';
import { useSound } from '../hooks/useSound';
import { t } from '../i18n/translations';
import { PAID_CATEGORY_LABELS, formatCurrencyAmount } from '../data/earningData';
import {
  CollectionBoard,
  CurrencyCode,
  DeadlineReminderLead,
  DifficultyLevel,
  EventType,
  IndiaCity,
  InterestCategory,
  LanguageCode,
  Opportunity,
  OpportunityMatch,
  PaidCategory,
  PaymentStatus,
  SavedFilterPreset,
} from '../types/launchpad';
import { isThisWeekend } from '../utils/matching';
import { enrichOpportunity } from '../utils/opportunityEnrichment';
import { CategoryIcon } from './CategoryIcon';
import { IndiaLocationPicker } from './IndiaLocationPicker';
import { MapView } from './MapView';
import { OpportunityCard } from './OpportunityCard';

interface ExploreViewProps {
  matches: OpportunityMatch[];
  defaultCity: string;
  customCities?: IndiaCity[];
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onRequestMissingCity?: (payload: { name: string; state: string; district: string }) => Promise<boolean> | boolean;
  onOpenCityPage?: (cityName: string, state?: string) => void;
  onReportListing?: (opp: Opportunity) => void;
  savedIds: string[];
  registeredIds: string[];
  compareIds: string[];
  filterPresets?: SavedFilterPreset[];
  collectionBoards?: CollectionBoard[];
  deadlineReminders?: Record<string, DeadlineReminderLead>;
  language: LanguageCode;
  reducedMotion: boolean;
  currency?: CurrencyCode;
  onSelectOpportunity: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSetDeadlineReminder?: (oppId: string, lead: DeadlineReminderLead) => void;
  onAddToBoard?: (boardId: string, oppId: string) => void;
  onSavePreset?: (preset: SavedFilterPreset) => void;
  onDeletePreset?: (id: string) => void;
  onToast?: (msg: string) => void;
}

type SortOption = 'best' | 'soonest' | 'newest';
type ViewLayout = 'grid' | 'list' | 'map';

export const ExploreView: React.FC<ExploreViewProps> = ({
  matches,
  defaultCity,
  customCities = [],
  isAuthenticated = true,
  onRequireAuth,
  onRequestMissingCity,
  onOpenCityPage,
  onReportListing,
  savedIds,
  registeredIds,
  compareIds,
  filterPresets = [],
  collectionBoards = [],
  deadlineReminders = {},
  language,
  reducedMotion,
  currency = 'INR',
  onSelectOpportunity,
  onToggleSave,
  onToggleCompare,
  onSetDeadlineReminder,
  onAddToBoard,
  onSavePreset,
  onDeletePreset,
  onToast,
}) => {
  const { play } = useSound();
  const [city, setCity] = useState<string>('All');
  const [selectedInterest, setSelectedInterest] = useState<InterestCategory | 'All'>('All');
  const [selectedType, setSelectedType] = useState<EventType | 'All'>('All');
  const [freeOnly, setFreeOnly] = useState(false);
  const [paidOnly, setPaidOnly] = useState(false);
  const [selectedPaidCategory, setSelectedPaidCategory] = useState<PaidCategory | 'All'>('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus | 'All'>('All');
  const [minAmountInr, setMinAmountInr] = useState<number>(0);
  const [maxAmountInr, setMaxAmountInr] = useState<number>(100000);
  const [weekendOnly, setWeekendOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('best');
  const [viewMode, setViewMode] = useState<ViewLayout>('grid');
  const [isFilterTransitioning, setIsFilterTransitioning] = useState(false);

  // Advanced Filters Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'any'>('any');
  const [teamFormat, setTeamFormat] = useState<'any' | 'solo' | 'team'>('any');
  const [certificateOnly, setCertificateOnly] = useState(false);
  const [maxDurationHrs, setMaxDurationHrs] = useState(48);
  const [minRating, setMinRating] = useState(4.0);
  const [presetName, setPresetName] = useState('');

  // Infinite scroll paging + Back-to-top rocket
  const [visibleCount, setVisibleCount] = useState(9);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = matches.filter((m) => {
      const o = enrichOpportunity(m.opportunity);
      if (city !== 'All') {
        if (city.toLowerCase() === 'online') {
          if (o.city.toLowerCase() !== 'online' && o.mode !== 'online') return false;
        } else {
          const cityL = city.toLowerCase();
          if (o.city.toLowerCase() !== cityL && (o.district || '').toLowerCase() !== cityL) {
            return false;
          }
        }
      }
      if (selectedInterest !== 'All' && o.category !== selectedInterest) return false;
      if (selectedType !== 'All' && o.eventType !== selectedType) return false;
      if (freeOnly && !o.isFree) return false;
      if (paidOnly && !o.isPaidOpportunity) return false;
      if (selectedPaidCategory !== 'All' && o.paidCategory !== selectedPaidCategory) return false;
      if (paymentStatusFilter !== 'All' && o.paymentStatus !== paymentStatusFilter) return false;
      if (minAmountInr > 0 && (o.paidAmountInr || 0) < minAmountInr) return false;
      if (maxAmountInr < 100000 && o.isPaidOpportunity && (o.paidAmountInr || 0) > maxAmountInr) {
        return false;
      }
      if (weekendOnly && !isThisWeekend(o.dateISO)) return false;
      if (difficulty !== 'any' && o.difficulty !== difficulty) return false;
      if (teamFormat !== 'any' && o.teamFormat !== 'both' && o.teamFormat !== teamFormat) return false;
      if (certificateOnly && !o.certificateOffered) return false;
      if ((o.durationHours || 2) > maxDurationHrs) return false;
      if (o.organiser.rating < minRating) return false;
      if (q) {
        const hay = `${o.title} ${o.summary} ${o.city} ${o.organiser.name} ${o.requiredSkills.join(' ')} ${(o.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'best') {
      return [...list].sort((a, b) => b.score - a.score);
    }
    if (sortBy === 'soonest') {
      return [...list].sort(
        (a, b) => new Date(a.opportunity.dateISO).getTime() - new Date(b.opportunity.dateISO).getTime()
      );
    }
    return [...list].sort(
      (a, b) => new Date(b.opportunity.postedAtISO).getTime() - new Date(a.opportunity.postedAtISO).getTime()
    );
  }, [
    matches,
    city,
    selectedInterest,
    selectedType,
    freeOnly,
    paidOnly,
    selectedPaidCategory,
    paymentStatusFilter,
    minAmountInr,
    maxAmountInr,
    weekendOnly,
    difficulty,
    teamFormat,
    certificateOnly,
    maxDurationHrs,
    minRating,
    search,
    sortBy,
  ]);

  useEffect(() => {
    setVisibleCount(9);
  }, [
    city,
    selectedInterest,
    selectedType,
    freeOnly,
    paidOnly,
    selectedPaidCategory,
    paymentStatusFilter,
    minAmountInr,
    maxAmountInr,
    weekendOnly,
    difficulty,
    teamFormat,
    certificateOnly,
    maxDurationHrs,
    minRating,
    search,
  ]);

  // IntersectionObserver for smooth infinite scroll
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || visibleCount >= filtered.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((v) => Math.min(filtered.length, v + 6));
        }
      },
      { rootMargin: '180px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [filtered.length, visibleCount]);

  const resetFilters = () => {
    play('chipDeselect');
    setCity('All');
    setSelectedInterest('All');
    setSelectedType('All');
    setFreeOnly(false);
    setPaidOnly(false);
    setSelectedPaidCategory('All');
    setPaymentStatusFilter('All');
    setMinAmountInr(0);
    setMaxAmountInr(100000);
    setWeekendOnly(false);
    setDifficulty('any');
    setTeamFormat('any');
    setCertificateOnly(false);
    setMaxDurationHrs(48);
    setMinRating(4.0);
    setSearch('');
  };

  const applyPreset = (p: SavedFilterPreset) => {
    play('tabSwitch');
    setCity(p.city);
    setSelectedInterest(p.interest);
    setSelectedType(p.eventType);
    setFreeOnly(p.freeOnly);
    setWeekendOnly(p.weekendOnly);
    setDifficulty(p.difficulty);
    onToast?.(`Applied preset "${p.name}"`);
  };

  const handleSaveCurrentPreset = () => {
    const clean = presetName.trim() || `${selectedInterest === 'All' ? 'All' : selectedInterest} · ${city}`;
    play('save');
    onSavePreset?.({
      id: `preset-${Date.now()}`,
      name: clean,
      city,
      interest: selectedInterest,
      eventType: selectedType,
      freeOnly,
      weekendOnly,
      difficulty,
    });
    setPresetName('');
  };

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const regSet = useMemo(() => new Set(registeredIds), [registeredIds]);
  const cmpSet = useMemo(() => new Set(compareIds), [compareIds]);
  const displayed = filtered.slice(0, visibleCount);

  const activeChipCount =
    (city !== 'All' ? 1 : 0) +
    (selectedInterest !== 'All' ? 1 : 0) +
    (selectedType !== 'All' ? 1 : 0) +
    (freeOnly ? 1 : 0) +
    (paidOnly ? 1 : 0) +
    (selectedPaidCategory !== 'All' ? 1 : 0) +
    (paymentStatusFilter !== 'All' ? 1 : 0) +
    (minAmountInr > 0 || maxAmountInr < 100000 ? 1 : 0) +
    (weekendOnly ? 1 : 0) +
    (difficulty !== 'any' ? 1 : 0) +
    (teamFormat !== 'any' ? 1 : 0) +
    (certificateOnly ? 1 : 0);

  const handleSelectPaidTab = (cat: PaidCategory | 'All') => {
    play(selectedPaidCategory === cat ? 'chipDeselect' : 'chipSelect');
    setIsFilterTransitioning(true);
    setSelectedPaidCategory(cat);
    if (cat !== 'All') {
      setPaidOnly(true);
      setFreeOnly(false);
    }
    window.setTimeout(() => setIsFilterTransitioning(false), 180);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Search + City + Sort + Layout Bar */}
      <section className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-4 sm:p-5 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-900/45 dark:text-[#94A3B8]" />
            <input
              id="explore-search-input"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(language, 'searchPlaceholder')}
              aria-label="Search opportunities"
              className="w-full min-h-[44px] rounded-xl border border-slate-900/15 bg-white pl-10 pr-9 text-sm text-[#0F172A] focus:border-[#0EA5E9] focus:outline-none dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  play('chipDeselect');
                  setSearch('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-900/50 dark:text-[#94A3B8]"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="min-w-[240px] flex-1 sm:flex-initial">
              <IndiaLocationPicker
                value={city === 'All' ? 'Anywhere in India' : city}
                selectedMode={
                  city === 'All'
                    ? 'anywhere'
                    : city.toLowerCase() === 'online'
                      ? 'online'
                      : 'city'
                }
                allowAnywhere={true}
                allowOnline={true}
                compact={true}
                placeholder={`Search India cities (your city: ${defaultCity})...`}
                customCities={customCities}
                isAuthenticated={isAuthenticated}
                onRequireAuth={onRequireAuth}
                onRequestMissingCity={onRequestMissingCity}
                onPlayClick={() => play('tap')}
                onSelect={(sel) => {
                  setCity(
                    sel.mode === 'anywhere'
                      ? 'All'
                      : sel.mode === 'online'
                        ? 'Online'
                        : sel.city || 'All'
                  );
                }}
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => {
                play('tap');
                setSortBy(e.target.value as SortOption);
              }}
              aria-label="Sort opportunities"
              className="min-h-[44px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs font-semibold text-[#0F172A] focus:border-[#0EA5E9] focus:outline-none dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="best">{t(language, 'sortBestMatch')}</option>
              <option value="soonest">{t(language, 'sortSoonest')}</option>
              <option value="newest">{t(language, 'sortNewest')}</option>
            </select>

            <button
              type="button"
              onClick={() => {
                play('tap');
                setDrawerOpen((d) => !d);
              }}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                drawerOpen || activeChipCount > 0
                  ? 'border-[#22D3EE] bg-[#22D3EE]/12 text-[#0891B2] dark:text-[#22D3EE]'
                  : 'border-slate-900/15 bg-white text-[#0F172A] dark:border-slate-700/90 dark:bg-white/5 dark:text-[#F8FAFC]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeChipCount > 0 && (
                <span className="rounded-full bg-[#0EA5E9] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {activeChipCount}
                </span>
              )}
            </button>

            <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
              {(
                [
                  { id: 'grid', label: t(language, 'viewGrid'), icon: <LayoutGrid className="w-4 h-4" /> },
                  { id: 'list', label: t(language, 'viewList'), icon: <List className="w-4 h-4" /> },
                  { id: 'map', label: t(language, 'viewMap'), icon: <MapIcon className="w-4 h-4" /> },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    play('tabSwitch');
                    setViewMode(tab.id);
                  }}
                  aria-pressed={viewMode === tab.id}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap ${
                    viewMode === tab.id
                      ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#0EA5E9] dark:text-white'
                      : 'text-slate-900/65 dark:text-[#94A3B8]'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Saved Filter Presets Row */}
        {filterPresets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-900/60 dark:text-[#94A3B8]">Saved presets:</span>
            {filterPresets.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center rounded-xl border border-slate-200/90 bg-white/70 dark:border-white/10 dark:bg-white/[0.04]"
              >
                <button
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="px-3 py-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:underline"
                >
                  {p.name}
                </button>
                {onDeletePreset && (
                  <button
                    type="button"
                    onClick={() => {
                      play('chipDeselect');
                      onDeletePreset(p.id);
                    }}
                    className="pr-2 text-slate-900/45 hover:text-rose-500 dark:text-[#94A3B8]"
                    aria-label={`Delete preset ${p.name}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Expandable Advanced Filters Drawer */}
        {drawerOpen && (
          <div className="rounded-2xl border border-[#22D3EE]/30 bg-slate-900/[0.03] p-4 dark:bg-white/[0.04] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => {
                    play('tap');
                    setDifficulty(e.target.value as DifficultyLevel | 'any');
                  }}
                  className="mt-1.5 w-full min-h-[38px] rounded-xl border border-slate-900/15 bg-white px-2.5 font-medium dark:border-white/15 dark:bg-[#0F172A]"
                >
                  <option value="any">Any Level</option>
                  <option value="beginner">Beginner Friendly</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  Team Format
                </label>
                <select
                  value={teamFormat}
                  onChange={(e) => {
                    play('tap');
                    setTeamFormat(e.target.value as 'any' | 'solo' | 'team');
                  }}
                  className="mt-1.5 w-full min-h-[38px] rounded-xl border border-slate-900/15 bg-white px-2.5 font-medium dark:border-white/15 dark:bg-[#0F172A]"
                >
                  <option value="any">Solo or Team</option>
                  <option value="solo">Solo Friendly</option>
                  <option value="team">Team Sprints</option>
                </select>
              </div>

              <div>
                <label className="flex justify-between font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  <span>Max Duration</span>
                  <span className="font-mono-tabular">{maxDurationHrs}h</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={48}
                  step={2}
                  value={maxDurationHrs}
                  onChange={(e) => {
                    play('slider');
                    setMaxDurationHrs(Number(e.target.value));
                  }}
                  className="mt-2.5 w-full accent-[#0EA5E9]"
                />
              </div>

              <div>
                <label className="flex justify-between font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                  <span>Min Organiser Rating</span>
                  <span className="font-mono-tabular">{minRating.toFixed(1)}★</span>
                </label>
                <input
                  type="range"
                  min={3.5}
                  max={5.0}
                  step={0.1}
                  value={minRating}
                  onChange={(e) => {
                    play('slider');
                    setMinRating(Number(e.target.value));
                  }}
                  className="mt-2.5 w-full accent-[#FACC15]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-white/10">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={certificateOnly}
                  onChange={(e) => {
                    play(e.target.checked ? 'toggleOn' : 'toggleOff');
                    setCertificateOnly(e.target.checked);
                  }}
                  className="h-4 w-4 accent-[#2DD4BF]"
                />
                <span>Certificate / Verified Credentials only</span>
              </label>

              {onSavePreset && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="Preset name..."
                    className="min-h-[36px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs dark:border-white/15 dark:bg-white/5"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCurrentPreset}
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl aurora-cta-bg px-3 text-xs font-semibold text-white"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Save Preset</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Interest filter chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              play('tap');
              setSelectedInterest('All');
            }}
            className={`min-h-[38px] shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition whitespace-nowrap ${
              selectedInterest === 'All'
                ? 'border-transparent aurora-cta-bg text-white'
                : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
            }`}
          >
            All Interests
          </button>
          {INTEREST_CATEGORIES.map((cat) => {
            const active = selectedInterest === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  play(active ? 'chipDeselect' : 'chipSelect');
                  setSelectedInterest(active ? 'All' : cat.id);
                }}
                className={`min-h-[38px] inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'border-transparent text-white shadow-sm'
                    : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
                }`}
                style={
                  active
                    ? { background: `linear-gradient(135deg, ${cat.gradientFrom}, ${cat.gradientTo})` }
                    : undefined
                }
              >
                <CategoryIcon category={cat.id} className="w-3.5 h-3.5" />
                <span>{language === 'hi' ? cat.labelHi : cat.id}</span>
              </button>
            );
          })}
        </div>

        {/* Secondary filter row + Active filter chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={selectedType}
            onChange={(e) => {
              play('tap');
              setSelectedType(e.target.value as EventType | 'All');
            }}
            aria-label="Filter by event type"
            className="min-h-[38px] rounded-xl border border-slate-900/15 bg-white px-3 font-medium text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="All">All Formats</option>
            {EVENT_TYPES.map((et) => (
              <option key={et.id} value={et.id}>
                {language === 'hi' ? et.labelHi : et.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              play(!freeOnly ? 'toggleOn' : 'toggleOff');
              setFreeOnly((v) => !v);
            }}
            aria-pressed={freeOnly}
            className={`min-h-[38px] rounded-xl border px-3 font-medium transition ${
              freeOnly
                ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
            }`}
          >
            Free only
          </button>

          <button
            type="button"
            onClick={() => {
              play(!paidOnly ? 'toggleOn' : 'toggleOff');
              setPaidOnly((v) => !v);
            }}
            aria-pressed={paidOnly}
            className={`min-h-[38px] rounded-xl border px-3 font-semibold transition ${
              paidOnly
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
            }`}
          >
            Paid only
          </button>

          <button
            type="button"
            onClick={() => {
              play(!weekendOnly ? 'toggleOn' : 'toggleOff');
              setWeekendOnly((v) => !v);
            }}
            aria-pressed={weekendOnly}
            className={`min-h-[38px] rounded-xl border px-3 font-medium transition ${
              weekendOnly
                ? 'border-[#EC4899] bg-[#EC4899]/15 text-[#EC4899]'
                : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
            }`}
          >
            {t(language, 'thisWeekend')}
          </button>

          {activeChipCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl px-2.5 text-rose-500 hover:bg-rose-500/10 font-semibold"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear all</span>
            </button>
          )}

          <span className="ml-auto font-mono-tabular text-slate-900/60 dark:text-[#94A3B8]">
            {filtered.length} results
          </span>
        </div>
        {/* 7 Paid Categories Tabs + Amount Range + Payment Status */}
        <div className="space-y-3 border-t border-slate-200/80 pt-3 dark:border-white/10">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Paid Opportunity Categories">
            <button
              type="button"
              role="tab"
              aria-selected={selectedPaidCategory === 'All'}
              onClick={() => handleSelectPaidTab('All')}
              className={`min-h-[36px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap ${
                selectedPaidCategory === 'All'
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200/90 bg-white/70 text-[#0F172A] dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
              }`}
            >
              All Paid & Free
            </button>
            {(Object.keys(PAID_CATEGORY_LABELS) as PaidCategory[]).map((cat) => {
              const active = selectedPaidCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectPaidTab(active ? 'All' : cat)}
                  className={`min-h-[36px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? 'border-transparent aurora-cta-bg text-white shadow-sm'
                      : 'border-slate-200/90 bg-white/70 text-[#0F172A] hover:border-emerald-500/40 dark:border-slate-800/90 dark:bg-white/[0.04] dark:text-slate-200'
                  }`}
                >
                  {PAID_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <label htmlFor="explore-payment-status" className="font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Payment Status:
              </label>
              <select
                id="explore-payment-status"
                value={paymentStatusFilter}
                onChange={(e) => {
                  play('tap');
                  setPaymentStatusFilter(e.target.value as PaymentStatus | 'All');
                }}
                className="min-h-[34px] rounded-xl border border-slate-900/15 bg-white px-2.5 font-medium text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="All">Any Status</option>
                <option value="Escrow Funded">Escrow Funded</option>
                <option value="Open">Open</option>
                <option value="Booking Required">Booking Required</option>
                <option value="Released">Released</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900/70 dark:text-[#94A3B8]">
                Payout Range ({currency}):
              </span>
              <select
                aria-label="Minimum payout amount"
                value={minAmountInr}
                onChange={(e) => {
                  play('tap');
                  setMinAmountInr(Number(e.target.value));
                  if (Number(e.target.value) > 0) setPaidOnly(true);
                }}
                className="min-h-[34px] rounded-xl border border-slate-900/15 bg-white px-2.5 font-mono-tabular font-medium text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value={0}>Min: Any</option>
                <option value={200}>Min: {formatCurrencyAmount(200, currency)}</option>
                <option value={1000}>Min: {formatCurrencyAmount(1000, currency)}</option>
                <option value={5000}>Min: {formatCurrencyAmount(5000, currency)}</option>
                <option value={15000}>Min: {formatCurrencyAmount(15000, currency)}</option>
              </select>
              <span className="opacity-50">to</span>
              <select
                aria-label="Maximum payout amount"
                value={maxAmountInr}
                onChange={(e) => {
                  play('tap');
                  setMaxAmountInr(Number(e.target.value));
                }}
                className="min-h-[34px] rounded-xl border border-slate-900/15 bg-white px-2.5 font-mono-tabular font-medium text-[#0F172A] dark:border-slate-700/90 dark:bg-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value={100000}>Max: No Limit</option>
                <option value={5000}>Max: {formatCurrencyAmount(5000, currency)}</option>
                <option value={25000}>Max: {formatCurrencyAmount(25000, currency)}</option>
                <option value={50000}>Max: {formatCurrencyAmount(50000, currency)}</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Results View (with Skeleton Loader during category switch) */}
      {isFilterTransitioning ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading opportunities">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="aurora-shimmer h-80 rounded-2xl border border-slate-200/80 bg-white/50 dark:border-slate-800/80 dark:bg-slate-900/40"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/80 p-10 text-center dark:border-slate-800/90 dark:bg-slate-900/60">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {t(language, 'emptyTitle')}
          </h2>
          <p className="mt-1.5 text-sm text-slate-900/70 dark:text-[#94A3B8]">
            {t(language, 'emptySubtitle')}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="aurora-cta-bg mt-4 min-h-[44px] rounded-xl px-5 py-2 text-xs font-semibold text-white"
          >
            {t(language, 'resetFilters')}
          </button>
        </div>
      ) : viewMode === 'map' ? (
        <MapView
          matches={filtered}
          selectedCity={city === 'All' ? 'All' : city}
          customCities={customCities}
          onSelectOpportunity={onSelectOpportunity}
        />
      ) : (
        <>
          <motion.div
            layout={!reducedMotion}
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
                : 'flex flex-col gap-4'
            }
          >
            {displayed.map((m) => (
              <OpportunityCard
                key={m.opportunity.id}
                match={m}
                isSaved={savedSet.has(m.opportunity.id)}
                isRegistered={regSet.has(m.opportunity.id)}
                isCompared={cmpSet.has(m.opportunity.id)}
                collectionBoards={collectionBoards}
                deadlineReminder={deadlineReminders[m.opportunity.id]}
                onSetDeadlineReminder={onSetDeadlineReminder}
                onAddToBoard={onAddToBoard}
                language={language}
                layout={viewMode}
                reducedMotion={reducedMotion}
                currency={currency}
                onSelect={onSelectOpportunity}
                onToggleSave={onToggleSave}
                onToggleCompare={onToggleCompare}
                onOpenCityPage={onOpenCityPage}
                onReportListing={onReportListing}
                onToast={onToast}
              />
            ))}
          </motion.div>

          {visibleCount < filtered.length && (
            <div ref={loadMoreRef} className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => {
                  play('tap');
                  setVisibleCount((v) => Math.min(filtered.length, v + 6));
                }}
                className="min-h-[44px] rounded-xl border border-slate-200/90 bg-white/80 px-6 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
              >
                Load more ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {/* Back to Top Rocket */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => {
            play('warp');
            window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
          }}
          aria-label="Back to top"
          className="aurora-cta-bg fixed bottom-20 right-4 z-30 md:bottom-20 md:right-6 flex h-11 w-11 items-center justify-center rounded-full text-white shadow-xl hover:scale-105 transition"
        >
          <Rocket className="w-4 h-4 -rotate-45" />
        </button>
      )}
    </div>
  );
};
