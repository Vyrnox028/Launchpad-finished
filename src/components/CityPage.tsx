import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BellRing,
  Building2,
  Calendar,
  Compass,
  Laptop,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CollectionBoard,
  CurrencyCode,
  DeadlineReminderLead,
  IndiaCity,
  LanguageCode,
  Opportunity,
  OpportunityMatch,
} from '../types/launchpad';
import {
  haversineDistanceKm,
  resolveIndiaCity,
} from '../data/indiaCities';
import {
  FirestoreMemberRecord,
  fetchRealMembersFromFirestore,
} from '../services/firebaseSync';
import { IndiaLocationPicker } from './IndiaLocationPicker';
import { OpportunityCard } from './OpportunityCard';

interface CityPageProps {
  cityName: string;
  stateName?: string;
  customCities: IndiaCity[];
  matches: OpportunityMatch[];
  loadingOpportunities: boolean;
  savedIds: string[];
  registeredIds: string[];
  compareIds: string[];
  collectionBoards: CollectionBoard[];
  deadlineReminders: Record<string, DeadlineReminderLead>;
  language: LanguageCode;
  currency: CurrencyCode;
  reducedMotion: boolean;
  isAlertSubscribed: boolean;
  isAuthenticated: boolean;
  onSelectCity: (cityName: string, stateName?: string) => void;
  onToggleCityAlert: (cityName: string, stateName?: string) => Promise<void> | void;
  onRequestMissingCity: (payload: { name: string; state: string; district: string }) => Promise<boolean>;
  onSelectOpportunity: (id: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSetDeadlineReminder: (id: string, lead: DeadlineReminderLead) => void;
  onAddToBoard: (boardId: string, oppId: string) => void;
  onReportListing: (opp: Opportunity) => void;
  onToast: (msg: string) => void;
  onRequireAuth: () => void;
  onExploreAll: () => void;
  onPlayClick?: () => void;
}

export const CityPage: React.FC<CityPageProps> = ({
  cityName,
  stateName,
  customCities,
  matches,
  loadingOpportunities,
  savedIds,
  registeredIds,
  compareIds,
  collectionBoards,
  deadlineReminders,
  language,
  currency,
  reducedMotion,
  isAlertSubscribed,
  isAuthenticated,
  onSelectCity,
  onToggleCityAlert,
  onRequestMissingCity,
  onSelectOpportunity,
  onToggleSave,
  onToggleCompare,
  onSetDeadlineReminder,
  onAddToBoard,
  onReportListing,
  onToast,
  onRequireAuth,
  onExploreAll,
  onPlayClick,
}) => {
  const [members, setMembers] = useState<FirestoreMemberRecord[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [togglingAlert, setTogglingAlert] = useState(false);

  const cityMeta = useMemo(
    () => resolveIndiaCity(cityName, customCities),
    [cityName, customCities]
  );

  const effectiveState = stateName || cityMeta?.state || '';
  const cityLower = cityName.trim().toLowerCase();
  const stateLower = effectiveState.trim().toLowerCase();

  useEffect(() => {
    let active = true;
    setLoadingMembers(true);
    fetchRealMembersFromFirestore(cityName)
      .then((rows) => {
        if (active) setMembers(rows);
      })
      .catch(() => {
        if (active) setMembers([]);
      })
      .finally(() => {
        if (active) setLoadingMembers(false);
      });
    return () => {
      active = false;
    };
  }, [cityName]);

  const localMatches = useMemo(
    () =>
      matches.filter(
        (m) => m.opportunity.city.trim().toLowerCase() === cityLower
      ),
    [matches, cityLower]
  );

  const localEvents = useMemo(
    () =>
      localMatches.filter((m) =>
        ['workshop', 'hackathon', 'meetup', 'competition'].includes(
          m.opportunity.eventType
        )
      ),
    [localMatches]
  );

  const nearbyMatches = useMemo(() => {
    if (!cityMeta) return [];
    return matches
      .filter(
        (m) =>
          m.opportunity.mode === 'in-person' &&
          m.opportunity.city.trim().toLowerCase() !== cityLower
      )
      .map((m) => ({
        match: m,
        dist: haversineDistanceKm(
          cityMeta.lat,
          cityMeta.lng,
          m.opportunity.lat,
          m.opportunity.lng
        ),
      }))
      .filter((item) => item.dist <= 400)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 6)
      .map((item) => item.match);
  }, [matches, cityMeta, cityLower]);

  const stateWideMatches = useMemo(() => {
    if (!stateLower) return [];
    return matches
      .filter(
        (m) =>
          m.opportunity.city.trim().toLowerCase() !== cityLower &&
          (m.opportunity.state || '').trim().toLowerCase() === stateLower
      )
      .slice(0, 6);
  }, [matches, cityLower, stateLower]);

  const onlineMatches = useMemo(
    () =>
      matches
        .filter((m) => m.opportunity.mode === 'online')
        .slice(0, 6),
    [matches]
  );

  const handleAlertToggle = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setTogglingAlert(true);
    try {
      await onToggleCityAlert(cityName, effectiveState || undefined);
    } finally {
      setTogglingAlert(false);
    }
  };

  const renderCard = (match: OpportunityMatch) => (
    <OpportunityCard
      key={match.opportunity.id}
      match={match}
      isSaved={savedIds.includes(match.opportunity.id)}
      isRegistered={registeredIds.includes(match.opportunity.id)}
      isCompared={compareIds.includes(match.opportunity.id)}
      language={language}
      currency={currency}
      reducedMotion={reducedMotion}
      collectionBoards={collectionBoards}
      deadlineReminder={deadlineReminders[match.opportunity.id]}
      onSetDeadlineReminder={onSetDeadlineReminder}
      onAddToBoard={onAddToBoard}
      onSelect={onSelectOpportunity}
      onToggleSave={onToggleSave}
      onToggleCompare={onToggleCompare}
      onOpenCityPage={onSelectCity}
      onReportListing={onReportListing}
      onToast={onToast}
    />
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Switcher */}
      <section
        className="lp-glass rounded-2xl border p-4 sm:p-5"
        style={{
          borderColor: 'var(--lp-border)',
          backgroundColor: 'var(--lp-surface)',
        }}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold" style={{ color: 'var(--lp-text)' }}>
              India City Explorer
            </h1>
            <p className="text-xs" style={{ color: 'var(--lp-muted)' }}>
              Switch to any city, district, or town across all 28 States &amp; 8 Union Territories.
            </p>
          </div>
          <button
            type="button"
            onClick={onExploreAll}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:opacity-90"
            style={{
              borderColor: 'var(--lp-border)',
              backgroundColor: 'var(--lp-surface-2)',
              color: 'var(--lp-text)',
            }}
          >
            <Compass className="h-3.5 w-3.5 text-[var(--lp-accent)]" />
            All Discover Filters
          </button>
        </div>

        <IndiaLocationPicker
          value={cityName}
          selectedMode="city"
          allowAnywhere={false}
          allowOnline={false}
          customCities={customCities}
          isAuthenticated={isAuthenticated}
          onRequireAuth={onRequireAuth}
          onRequestMissingCity={onRequestMissingCity}
          onPlayClick={onPlayClick}
          onSelect={(sel) => {
            if (sel.mode === 'city' && sel.city) {
              onSelectCity(sel.city, sel.state);
            }
          }}
        />
      </section>

      {/* City Hero Header */}
      <section
        className="lp-glass rounded-3xl border p-5 sm:p-7"
        style={{
          borderColor: 'var(--lp-border)',
          backgroundColor: 'var(--lp-surface)',
        }}
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--lp-accent)]/15 px-2.5 py-1 text-[var(--lp-accent)]">
                <MapPin className="h-3.5 w-3.5" />
                {cityMeta?.stateType === 'ut' ? 'Union Territory' : 'City Hub'}
              </span>
              {effectiveState && (
                <span style={{ color: 'var(--lp-muted)' }}>
                  {cityMeta?.district && cityMeta.district !== cityName
                    ? `${cityMeta.district} District · `
                    : ''}
                  {effectiveState}
                </span>
              )}
            </div>

            <h2
              className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ color: 'var(--lp-text)' }}
            >
              {cityName}
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--lp-muted)' }}>
              Verified opportunities, local campus &amp; community events, and top builders in {cityName}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleAlertToggle}
              disabled={togglingAlert}
              className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
              style={{
                borderColor: isAlertSubscribed ? 'var(--lp-accent)' : 'var(--lp-border)',
                backgroundColor: isAlertSubscribed
                  ? 'color-mix(in srgb, var(--lp-accent) 16%, transparent)'
                  : 'var(--lp-surface-2)',
                color: isAlertSubscribed ? 'var(--lp-accent)' : 'var(--lp-text)',
              }}
            >
              {isAlertSubscribed ? (
                <>
                  <BellRing className="h-4 w-4" />
                  City Alerts Active
                </>
              ) : (
                <>
                  <Bell className="h-4 w-4" />
                  Notify me when something is posted here
                </>
              )}
            </button>
          </div>
        </div>

        {/* Real Metrics Strip */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div
            className="rounded-2xl border p-4"
            style={{
              borderColor: 'var(--lp-border)',
              backgroundColor: 'var(--lp-surface-2)',
            }}
          >
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--lp-muted)' }}>
              <span>Active Opportunities</span>
              <Sparkles className="h-4 w-4 text-[var(--lp-accent)]" />
            </div>
            <div
              className="mt-1.5 font-mono-tabular text-2xl font-extrabold"
              style={{ color: 'var(--lp-text)' }}
            >
              {loadingOpportunities ? '—' : localMatches.length}
            </div>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{
              borderColor: 'var(--lp-border)',
              backgroundColor: 'var(--lp-surface-2)',
            }}
          >
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--lp-muted)' }}>
              <span>Upcoming Local Events</span>
              <Calendar className="h-4 w-4 text-emerald-400" />
            </div>
            <div
              className="mt-1.5 font-mono-tabular text-2xl font-extrabold"
              style={{ color: 'var(--lp-text)' }}
            >
              {loadingOpportunities ? '—' : localEvents.length}
            </div>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{
              borderColor: 'var(--lp-border)',
              backgroundColor: 'var(--lp-surface-2)',
            }}
          >
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--lp-muted)' }}>
              <span>Top Members</span>
              <Users className="h-4 w-4 text-sky-400" />
            </div>
            <div
              className="mt-1.5 font-mono-tabular text-2xl font-extrabold"
              style={{ color: 'var(--lp-text)' }}
            >
              {loadingMembers ? '—' : members.length}
            </div>
          </div>
        </div>
      </section>

      {/* Local Opportunities */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold" style={{ color: 'var(--lp-text)' }}>
            Opportunities in {cityName}
          </h3>
          <span className="font-mono-tabular text-xs" style={{ color: 'var(--lp-muted)' }}>
            {localMatches.length} verified listings
          </span>
        </div>

        {loadingOpportunities ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border"
                style={{
                  borderColor: 'var(--lp-border)',
                  backgroundColor: 'var(--lp-surface)',
                }}
              />
            ))}
          </div>
        ) : localMatches.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {localMatches.map(renderCard)}
          </div>
        ) : (
          <div
            className="rounded-2xl border p-6 text-center"
            style={{
              borderColor: 'var(--lp-border)',
              backgroundColor: 'var(--lp-surface)',
            }}
          >
            <Building2 className="mx-auto h-9 w-9 text-[var(--lp-accent)] opacity-80" />
            <h4 className="mt-3 font-display text-base font-bold" style={{ color: 'var(--lp-text)' }}>
              No active listings in {cityName} yet
            </h4>
            <p className="mx-auto mt-1 max-w-md text-xs" style={{ color: 'var(--lp-muted)' }}>
              Be the first to know when organisers or admins publish verified listings in {cityName}.
            </p>
            <button
              type="button"
              onClick={handleAlertToggle}
              disabled={togglingAlert}
              className="mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--lp-accent)' }}
            >
              <BellRing className="h-3.5 w-3.5" />
              {isAlertSubscribed ? 'Alert Enabled for this City' : 'Notify me when something is posted here'}
            </button>
          </div>
        )}
      </section>

      {/* Fallback Recommendations when local city has zero listings */}
      {!loadingOpportunities && localMatches.length === 0 && (
        <div className="space-y-6">
          {nearbyMatches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--lp-accent)]" />
                <h3 className="font-display text-base font-bold" style={{ color: 'var(--lp-text)' }}>
                  Nearby Cities
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {nearbyMatches.map(renderCard)}
              </div>
            </section>
          )}

          {stateWideMatches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-emerald-400" />
                <h3 className="font-display text-base font-bold" style={{ color: 'var(--lp-text)' }}>
                  Across {effectiveState}
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {stateWideMatches.map(renderCard)}
              </div>
            </section>
          )}

          {onlineMatches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Laptop className="h-4 w-4 text-sky-400" />
                <h3 className="font-display text-base font-bold" style={{ color: 'var(--lp-text)' }}>
                  Online / Remote Opportunities
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {onlineMatches.map(renderCard)}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Top Members in City (Real Firestore Users) */}
      <section
        className="lp-glass rounded-2xl border p-5"
        style={{
          borderColor: 'var(--lp-border)',
          backgroundColor: 'var(--lp-surface)',
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[var(--lp-accent)]" />
            <h3 className="font-display text-base font-bold" style={{ color: 'var(--lp-text)' }}>
              Top Members in {cityName}
            </h3>
          </div>
          <span className="text-xs" style={{ color: 'var(--lp-muted)' }}>
            Live Firestore rankings
          </span>
        </div>

        {loadingMembers ? (
          <div className="space-y-2">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-12 animate-pulse rounded-xl"
                style={{ backgroundColor: 'var(--lp-surface-2)' }}
              />
            ))}
          </div>
        ) : members.length === 0 ? (
          <p className="py-4 text-center text-xs" style={{ color: 'var(--lp-muted)' }}>
            No signed-up members from {cityName} on the leaderboard yet. Update your profile city to be first!
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--lp-border)' }}>
            {members.slice(0, 12).map((member, index) => (
              <div
                key={member.uid}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-tabular text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--lp-surface-2)',
                      color: 'var(--lp-accent)',
                    }}
                  >
                    #{index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-semibold" style={{ color: 'var(--lp-text)' }}>
                      {member.name}
                    </div>
                    <div className="truncate text-xs" style={{ color: 'var(--lp-muted)' }}>
                      @{member.username} · {member.rank}
                      {member.college ? ` · ${member.college}` : ''}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right font-mono-tabular">
                  <div className="text-sm font-bold" style={{ color: 'var(--lp-text)' }}>
                    {member.points.toLocaleString('en-IN')} pts
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--lp-muted)' }}>
                    {member.streakDays}d streak
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
