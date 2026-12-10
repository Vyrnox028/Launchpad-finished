import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Globe,
  Laptop,
  Loader2,
  MapPin,
  PlusCircle,
  Search,
  Check,
  X,
} from 'lucide-react';
import { IndiaCity, LocationSelectionMode } from '../types/launchpad';
import {
  ALL_INDIA_STATES_AND_UTS,
  findNearestIndiaCity,
  groupCitiesByState,
  searchIndiaCities,
} from '../data/indiaCities';

export interface LocationSelection {
  mode: LocationSelectionMode;
  city: string;
  state?: string;
  district?: string;
  lat?: number;
  lng?: number;
}

interface IndiaLocationPickerProps {
  value: string;
  selectedMode?: LocationSelectionMode;
  onSelect: (selection: LocationSelection) => void;
  customCities?: IndiaCity[];
  allowAnywhere?: boolean;
  allowOnline?: boolean;
  placeholder?: string;
  label?: string;
  compact?: boolean;
  onRequestMissingCity?: (payload: { name: string; state: string; district: string }) => Promise<boolean> | boolean;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onPlayClick?: () => void;
}

export const IndiaLocationPicker: React.FC<IndiaLocationPickerProps> = ({
  value,
  selectedMode = 'city',
  onSelect,
  customCities = [],
  allowAnywhere = true,
  allowOnline = true,
  placeholder = 'Search any Indian city, town, or district (min 2 letters)...',
  label,
  compact = false,
  onRequestMissingCity,
  isAuthenticated = true,
  onRequireAuth,
  onPlayClick,
}) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [locating, setLocating] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Missing city request state
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqState, setReqState] = useState('Maharashtra');
  const [reqDistrict, setReqDistrict] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqFeedback, setReqFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useRef(`india-city-listbox-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const matches = useMemo(() => {
    if (debouncedQuery.length < 2) return [];
    return searchIndiaCities(debouncedQuery, customCities, 48);
  }, [debouncedQuery, customCities]);

  const groupedMatches = useMemo(() => groupCitiesByState(matches), [matches]);

  const flatMatches = useMemo(
    () => groupedMatches.flatMap((group) => group.cities),
    [groupedMatches]
  );

  const handleSelectCity = (city: IndiaCity) => {
    onPlayClick?.();
    onSelect({
      mode: 'city',
      city: city.name,
      state: city.state,
      district: city.district,
      lat: city.lat,
      lng: city.lng,
    });
    setQuery('');
    setDebouncedQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    setGeoError(null);
    setGeoStatus(`${city.name}, ${city.state}`);
  };

  const handleSelectSpecial = (mode: 'anywhere' | 'online') => {
    onPlayClick?.();
    onSelect({
      mode,
      city: mode === 'anywhere' ? 'Anywhere in India' : 'Online',
      state: undefined,
      district: undefined,
    });
    setQuery('');
    setDebouncedQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    setGeoError(null);
    setGeoStatus(null);
  };

  const handleUseMyLocation = () => {
    onPlayClick?.();
    setGeoError(null);
    setGeoStatus(null);
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable on this device.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { city, distanceKm } = findNearestIndiaCity(
          pos.coords.latitude,
          pos.coords.longitude,
          customCities
        );
        setLocating(false);
        setGeoStatus(`Matched ${city.name}, ${city.state} (~${distanceKm} km away)`);
        onSelect({
          mode: 'city',
          city: city.name,
          state: city.state,
          district: city.district,
          lat: city.lat,
          lng: city.lng,
        });
        setIsOpen(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Location permission denied. Type 2+ letters to pick your city manually.');
        } else {
          setGeoError('Unable to detect GPS coordinates right now. Please search below.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!isOpen || flatMatches.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatMatches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatMatches.length - 1 : prev - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(flatMatches.length - 1);
    } else if (e.key === 'Enter' && activeIndex >= 0 && flatMatches[activeIndex]) {
      e.preventDefault();
      handleSelectCity(flatMatches[activeIndex]);
    }
  };

  const handleSubmitMissingCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    const cleanName = reqName.trim();
    const cleanDistrict = reqDistrict.trim() || cleanName;
    if (cleanName.length < 2) {
      setReqFeedback({ ok: false, msg: 'Enter at least 2 characters for the city or town name.' });
      return;
    }
    if (!onRequestMissingCity) return;
    setReqSubmitting(true);
    setReqFeedback(null);
    try {
      const ok = await onRequestMissingCity({
        name: cleanName,
        state: reqState,
        district: cleanDistrict,
      });
      if (ok) {
        setReqFeedback({
          ok: true,
          msg: `Submitted "${cleanName}, ${reqState}" to Admin for approval.`,
        });
        setReqName('');
        setReqDistrict('');
      } else {
        setReqFeedback({ ok: false, msg: 'Could not submit city request. Please try again.' });
      }
    } catch {
      setReqFeedback({ ok: false, msg: 'Request failed. Check your connection and try again.' });
    } finally {
      setReqSubmitting(false);
    }
  };

  const displayLabel =
    selectedMode === 'anywhere'
      ? 'Anywhere in India'
      : selectedMode === 'online'
        ? 'Online / Remote'
        : value || 'Select a city in India';

  const activeOptionId =
    activeIndex >= 0 && flatMatches[activeIndex]
      ? `${listboxId}-opt-${flatMatches[activeIndex].id}`
      : undefined;

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider opacity-75">
          {label}
        </label>
      )}

      {/* Quick Action Bar */}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors hover:opacity-90 disabled:opacity-60"
          style={{
            borderColor: 'var(--lp-border)',
            backgroundColor: 'var(--lp-surface-2)',
            color: 'var(--lp-text)',
          }}
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--lp-accent)]" />
          ) : (
            <Crosshair className="h-3.5 w-3.5 text-[var(--lp-accent)]" />
          )}
          Use my location
        </button>

        {allowAnywhere && (
          <button
            type="button"
            onClick={() => handleSelectSpecial('anywhere')}
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={{
              borderColor:
                selectedMode === 'anywhere' ? 'var(--lp-accent)' : 'var(--lp-border)',
              backgroundColor:
                selectedMode === 'anywhere'
                  ? 'color-mix(in srgb, var(--lp-accent) 16%, transparent)'
                  : 'var(--lp-surface-2)',
              color: selectedMode === 'anywhere' ? 'var(--lp-accent)' : 'var(--lp-text)',
            }}
          >
            <Globe className="h-3.5 w-3.5" />
            Anywhere in India
          </button>
        )}

        {allowOnline && (
          <button
            type="button"
            onClick={() => handleSelectSpecial('online')}
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors"
            style={{
              borderColor: selectedMode === 'online' ? 'var(--lp-accent)' : 'var(--lp-border)',
              backgroundColor:
                selectedMode === 'online'
                  ? 'color-mix(in srgb, var(--lp-accent) 16%, transparent)'
                  : 'var(--lp-surface-2)',
              color: selectedMode === 'online' ? 'var(--lp-accent)' : 'var(--lp-text)',
            }}
          >
            <Laptop className="h-3.5 w-3.5" />
            Online / Remote
          </button>
        )}

        <span
          className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium"
          style={{ color: 'var(--lp-muted)' }}
        >
          <MapPin className="h-3.5 w-3.5 text-[var(--lp-accent)]" />
          <span style={{ color: 'var(--lp-text)' }}>{displayLabel}</span>
        </span>
      </div>

      {/* Search Combobox Input */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
          style={{ color: 'var(--lp-muted)' }}
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`w-full rounded-xl border pl-9 pr-9 text-sm outline-none transition-colors focus:border-[var(--lp-accent)] ${
            compact ? 'py-2' : 'py-2.5'
          }`}
          style={{
            borderColor: 'var(--lp-border)',
            backgroundColor: 'var(--lp-surface)',
            color: 'var(--lp-text)',
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear city search"
            onClick={() => {
              setQuery('');
              setDebouncedQuery('');
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 hover:opacity-80"
            style={{ color: 'var(--lp-muted)' }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {geoStatus && !geoError && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-400">
          <Check className="h-3.5 w-3.5" /> {geoStatus}
        </p>
      )}
      {geoError && <p className="mt-1.5 text-xs text-amber-400">{geoError}</p>}

      {/* Dropdown Listbox */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          className="lp-glass absolute left-0 right-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl border p-2 shadow-2xl"
          style={{
            borderColor: 'var(--lp-border)',
            backgroundColor: 'var(--lp-surface)',
          }}
        >
          {debouncedQuery.length < 2 ? (
            <div className="px-3 py-3 text-xs" style={{ color: 'var(--lp-muted)' }}>
              Type at least <strong>2 letters</strong> to search across all 28 States &amp; 8 Union
              Territories in India (cities, towns, and districts).
            </div>
          ) : groupedMatches.length === 0 ? (
            <div className="px-3 py-4 text-center">
              <p className="text-sm font-semibold" style={{ color: 'var(--lp-text)' }}>
                No city or town matched &ldquo;{debouncedQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--lp-muted)' }}>
                You can request this city below and our Admin team will review &amp; add it.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {groupedMatches.map((group) => (
                <div key={group.state}>
                  <div
                    className="sticky top-0 z-10 flex items-center justify-between rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                    style={{
                      backgroundColor: 'var(--lp-surface-2)',
                      color: 'var(--lp-muted)',
                    }}
                  >
                    <span>{group.state}</span>
                    <span>{group.stateType === 'ut' ? 'Union Territory' : 'State'}</span>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {group.cities.map((city) => {
                      const idx = flatMatches.findIndex((c) => c.id === city.id);
                      const isActive = idx === activeIndex;
                      const isCurrent =
                        selectedMode === 'city' &&
                        value.toLowerCase() === city.name.toLowerCase();
                      return (
                        <button
                          key={city.id}
                          id={`${listboxId}-opt-${city.id}`}
                          type="button"
                          role="option"
                          aria-selected={isActive || isCurrent}
                          onClick={() => handleSelectCity(city)}
                          onMouseEnter={() => setActiveIndex(idx)}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors"
                          style={{
                            backgroundColor: isActive
                              ? 'color-mix(in srgb, var(--lp-accent) 18%, transparent)'
                              : isCurrent
                                ? 'color-mix(in srgb, var(--lp-accent) 10%, transparent)'
                                : 'transparent',
                            color: 'var(--lp-text)',
                          }}
                        >
                          <div className="min-w-0">
                            <span className="font-semibold">{city.name}</span>
                            {city.district && city.district !== city.name && (
                              <span
                                className="ml-2 text-xs"
                                style={{ color: 'var(--lp-muted)' }}
                              >
                                {city.district} district
                              </span>
                            )}
                          </div>
                          {isCurrent && (
                            <Check className="h-4 w-4 shrink-0 text-[var(--lp-accent)]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Missing city trigger + inline request form */}
          {onRequestMissingCity && (
            <div
              className="mt-2 border-t pt-2"
              style={{ borderColor: 'var(--lp-border)' }}
            >
              {!showRequestForm ? (
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick?.();
                    setReqName(debouncedQuery.length >= 2 ? debouncedQuery : '');
                    setReqFeedback(null);
                    setShowRequestForm(true);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--lp-surface-2)',
                    color: 'var(--lp-accent)',
                  }}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Missing your city or town? Submit it to Admin
                </button>
              ) : (
                <form onSubmit={handleSubmitMissingCity} className="space-y-2 p-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold" style={{ color: 'var(--lp-text)' }}>
                      Request Missing City / Town
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowRequestForm(false)}
                      className="text-xs opacity-70 hover:opacity-100"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      placeholder="City / Town name"
                      className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                      style={{
                        borderColor: 'var(--lp-border)',
                        backgroundColor: 'var(--lp-surface-2)',
                        color: 'var(--lp-text)',
                      }}
                    />
                    <select
                      value={reqState}
                      onChange={(e) => setReqState(e.target.value)}
                      className="rounded-lg border px-2 py-1.5 text-xs outline-none"
                      style={{
                        borderColor: 'var(--lp-border)',
                        backgroundColor: 'var(--lp-surface-2)',
                        color: 'var(--lp-text)',
                      }}
                    >
                      {ALL_INDIA_STATES_AND_UTS.map((s) => (
                        <option key={s.name} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={reqDistrict}
                      onChange={(e) => setReqDistrict(e.target.value)}
                      placeholder="District"
                      className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                      style={{
                        borderColor: 'var(--lp-border)',
                        backgroundColor: 'var(--lp-surface-2)',
                        color: 'var(--lp-text)',
                      }}
                    />
                  </div>
                  {reqFeedback && (
                    <p
                      className={`text-xs ${
                        reqFeedback.ok ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {reqFeedback.msg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={reqSubmitting}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition-opacity disabled:opacity-60"
                    style={{ backgroundColor: 'var(--lp-accent)' }}
                  >
                    {reqSubmitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <PlusCircle className="h-3.5 w-3.5" />
                    )}
                    {isAuthenticated ? 'Send to Admin Queue' : 'Sign in to Submit City'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
