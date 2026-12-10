import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { THEME_DEFINITIONS, ThemePaletteDefinition } from '../data/themes';
import {
  AllSettings,
  LanguageCode,
  ResolvedThemeId,
  ThemeId,
} from '../types/launchpad';
import { DEFAULT_SETTINGS } from '../utils/storage';

interface SettingsContextValue {
  settings: AllSettings;
  language: LanguageCode;
  resolvedTheme: ResolvedThemeId;
  themeDef: ThemePaletteDefinition;
  setSettings: React.Dispatch<React.SetStateAction<AllSettings>>;
  updateAppearance: (patch: Partial<AllSettings['appearance']>) => void;
  updateSound: (patch: Partial<AllSettings['sound']>) => void;
  updateAnimations: (patch: Partial<AllSettings['animations']>) => void;
  updateNotificationPrefs: (patch: Partial<AllSettings['notificationPrefs']>) => void;
  updateDiscovery: (patch: Partial<AllSettings['discovery']>) => void;
  updateRegion: (patch: Partial<AllSettings['region']>) => void;
  updateAccessibility: (patch: Partial<AllSettings['accessibility']>) => void;
  setThemeWithReveal: (themeId: ThemeId, originEvent?: { clientX?: number; clientY?: number }) => void;
  toggleDaybreakWithReveal: (originEvent?: { clientX?: number; clientY?: number }) => void;
  resetAllSettings: () => void;
  exportSettingsJson: () => string;
  importSettingsJson: (jsonText: string) => boolean;
  formatDistance: (km: number | null) => string;
  formatDate: (iso: string) => string;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function resolveAutoTheme(): ResolvedThemeId {
  const hour = new Date().getHours();
  const prefersLight =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: light)').matches;
  if (prefersLight || (hour >= 6 && hour < 18)) {
    return 'arctic-light';
  }
  return 'midnight-aurora';
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '124, 58, 237';
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r}, ${g}, ${b}`;
}

export const SettingsProvider: React.FC<{
  settings: AllSettings;
  language: LanguageCode;
  onChangeSettings: React.Dispatch<React.SetStateAction<AllSettings>>;
  children: React.ReactNode;
}> = ({ settings, language, onChangeSettings, children }) => {
  const [autoTick, setAutoTick] = useState(0);

  // Listen to device color-scheme & hourly check when Auto/System theme is selected
  useEffect(() => {
    if (settings.appearance.theme !== 'auto' && settings.appearance.theme !== 'system') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    const onMq = () => setAutoTick((t) => t + 1);
    mq?.addEventListener?.('change', onMq);
    const interval = window.setInterval(() => setAutoTick((t) => t + 1), 60_000);
    return () => {
      mq?.removeEventListener?.('change', onMq);
      window.clearInterval(interval);
    };
  }, [settings.appearance.theme]);

  const resolvedTheme: ResolvedThemeId = useMemo(() => {
    void autoTick;
    const t = settings.appearance.theme;
    if (t === 'auto' || t === 'system') {
      return resolveAutoTheme();
    }
    if (t === 'aurora-night') return 'midnight-aurora';
    if (t === 'daybreak-light') return 'arctic-light';
    if (t === 'solar-flare') return 'sunset-studio';
    if (t === 'ocean-drift') return 'ocean-abyss';
    if (t === 'sakura-dusk') return 'cosmic';
    if (t === 'neon-grid') return 'cyber-neon';
    return t as ResolvedThemeId;
  }, [settings.appearance.theme, autoTick]);

  const themeDef = THEME_DEFINITIONS[resolvedTheme];

  // Apply CSS custom properties & classes onto <html> live
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', themeDef.isDark);
    root.setAttribute('data-theme', resolvedTheme);
    root.setAttribute('data-card-style', settings.appearance.cardStyle);
    root.setAttribute('data-density', settings.appearance.density);
    root.setAttribute('data-focus-style', settings.accessibility.focusStyle);

    // Accessibility classes
    root.classList.remove('text-scale-large', 'text-scale-xl');
    if (settings.accessibility.textSize === 'large') root.classList.add('text-scale-large');
    if (settings.accessibility.textSize === 'xl') root.classList.add('text-scale-xl');

    const isReduced =
      settings.animations.motionLevel !== 'full' || settings.accessibility.reducedMotion;
    root.classList.toggle('reduced-motion', isReduced);
    root.classList.toggle('motion-off', settings.animations.motionLevel === 'off');
    root.classList.toggle('high-contrast', settings.accessibility.highContrast);
    root.classList.toggle('dyslexia-font', settings.accessibility.dyslexiaFont);
    root.classList.toggle('large-targets', settings.accessibility.largerTapTargets);
    root.classList.toggle('colorblind-mode', settings.accessibility.colorBlindPalette);

    // Dynamic theme & appearance CSS variables
    const intensity = settings.appearance.intensity || 'refined';
    root.setAttribute('data-intensity', intensity);
    root.classList.toggle('theme-bold', intensity === 'bold');

    const accent = settings.appearance.accentColor || themeDef.defaultAccent;
    root.style.setProperty('--lp-canvas', themeDef.canvasBg);
    root.style.setProperty('--lp-canvas-to', themeDef.canvasTo);
    root.style.setProperty('--lp-surface', themeDef.surfaceBg);
    root.style.setProperty('--lp-surface-solid', themeDef.surfaceSolid);
    root.style.setProperty('--lp-border', themeDef.borderColor);
    root.style.setProperty('--lp-ink', themeDef.inkPrimary);
    root.style.setProperty('--lp-ink-muted', themeDef.inkSecondary);
    root.style.setProperty('--lp-accent', accent);
    root.style.setProperty('--lp-accent-rgb', hexToRgb(accent));
    root.style.setProperty('--lp-accent-2', themeDef.accentSecondary);
    root.style.setProperty('--lp-accent-warm', themeDef.accentWarm);
    root.style.setProperty('--lp-glow-a', themeDef.auroraGlowA);
    root.style.setProperty('--lp-glow-b', themeDef.auroraGlowB);
    root.style.setProperty('--lp-glow-c', themeDef.auroraGlowC);

    const roundnessVal =
      settings.appearance.cornerRoundness === 'sharp'
        ? 4
        : settings.appearance.cornerRoundness === 'pill'
        ? 28
        : settings.appearance.roundness || 16;
    root.style.setProperty('--lp-radius', `${roundnessVal}px`);
    root.style.setProperty('--lp-anim-speed', `${settings.animations.speed}`);
    root.style.setProperty(
      '--lp-font-display',
      `'${settings.appearance.fontChoice}', system-ui, sans-serif`
    );
    root.style.setProperty(
      '--lp-font-sans',
      settings.accessibility.dyslexiaFont
        ? `'Plus Jakarta Sans', 'Verdana', sans-serif`
        : settings.appearance.fontChoice === 'Inter' || settings.appearance.fontChoice === 'Poppins'
        ? `'${settings.appearance.fontChoice}', system-ui, sans-serif`
        : `'Plus Jakarta Sans', system-ui, sans-serif`
    );
    if (settings.accessibility.textScalePx && settings.accessibility.textScalePx !== 16) {
      root.style.fontSize = `${settings.accessibility.textScalePx}px`;
    } else {
      root.style.fontSize = '';
    }
  }, [settings, resolvedTheme, themeDef]);

  const updateAppearance = useCallback(
    (patch: Partial<AllSettings['appearance']>) => {
      onChangeSettings((prev) => ({ ...prev, appearance: { ...prev.appearance, ...patch } }));
    },
    [onChangeSettings]
  );

  const updateSound = useCallback(
    (patch: Partial<AllSettings['sound']>) => {
      onChangeSettings((prev) => ({ ...prev, sound: { ...prev.sound, ...patch } }));
    },
    [onChangeSettings]
  );

  const updateAnimations = useCallback(
    (patch: Partial<AllSettings['animations']>) => {
      onChangeSettings((prev) => ({
        ...prev,
        animations: { ...prev.animations, ...patch },
        accessibility:
          patch.motionLevel !== undefined
            ? { ...prev.accessibility, reducedMotion: patch.motionLevel !== 'full' }
            : prev.accessibility,
      }));
    },
    [onChangeSettings]
  );

  const updateNotificationPrefs = useCallback(
    (patch: Partial<AllSettings['notificationPrefs']>) => {
      onChangeSettings((prev) => ({
        ...prev,
        notificationPrefs: { ...prev.notificationPrefs, ...patch },
      }));
    },
    [onChangeSettings]
  );

  const updateDiscovery = useCallback(
    (patch: Partial<AllSettings['discovery']>) => {
      onChangeSettings((prev) => ({ ...prev, discovery: { ...prev.discovery, ...patch } }));
    },
    [onChangeSettings]
  );

  const updateRegion = useCallback(
    (patch: Partial<AllSettings['region']>) => {
      onChangeSettings((prev) => ({ ...prev, region: { ...prev.region, ...patch } }));
    },
    [onChangeSettings]
  );

  const updateAccessibility = useCallback(
    (patch: Partial<AllSettings['accessibility']>) => {
      onChangeSettings((prev) => ({
        ...prev,
        accessibility: { ...prev.accessibility, ...patch },
      }));
    },
    [onChangeSettings]
  );

  const triggerCircularReveal = useCallback(
    (applyUpdate: () => void, originEvent?: { clientX?: number; clientY?: number }) => {
      const reduced =
        settings.animations.motionLevel !== 'full' || settings.accessibility.reducedMotion;
      const docWithVT = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (reduced || !docWithVT.startViewTransition) {
        applyUpdate();
        return;
      }

      const x = originEvent?.clientX ?? window.innerWidth / 2;
      const y = originEvent?.clientY ?? 36;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = docWithVT.startViewTransition(() => {
        applyUpdate();
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
            },
            {
              duration: Math.round(420 / Math.max(0.5, settings.animations.speed)),
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Ignore ViewTransition abort
        });
    },
    [settings.animations.motionLevel, settings.animations.speed, settings.accessibility.reducedMotion]
  );

  const setThemeWithReveal = useCallback(
    (themeId: ThemeId, originEvent?: { clientX?: number; clientY?: number }) => {
      triggerCircularReveal(() => {
        const resolved =
          themeId === 'auto' || themeId === 'system'
            ? resolveAutoTheme()
            : themeId === 'aurora-night'
            ? 'midnight-aurora'
            : themeId === 'daybreak-light'
            ? 'arctic-light'
            : (themeId as ResolvedThemeId);
        const nextPalette = THEME_DEFINITIONS[resolved] || THEME_DEFINITIONS['midnight-aurora'];
        updateAppearance({
          theme: themeId,
          accentColor: nextPalette.defaultAccent,
        });
      }, originEvent);
    },
    [triggerCircularReveal, updateAppearance]
  );

  const toggleDaybreakWithReveal = useCallback(
    (originEvent?: { clientX?: number; clientY?: number }) => {
      const isLight = resolvedTheme === 'arctic-light' || resolvedTheme === 'daybreak-light';
      const nextTheme: ThemeId = isLight ? 'midnight-aurora' : 'arctic-light';
      setThemeWithReveal(nextTheme, originEvent);
    },
    [resolvedTheme, setThemeWithReveal]
  );

  const resetAllSettings = useCallback(() => {
    onChangeSettings(DEFAULT_SETTINGS);
  }, [onChangeSettings]);

  const exportSettingsJson = useCallback(() => {
    return JSON.stringify(settings, null, 2);
  }, [settings]);

  const importSettingsJson = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<AllSettings>;
        if (!parsed || typeof parsed !== 'object') return false;
        onChangeSettings((prev) => ({
          appearance: { ...prev.appearance, ...(parsed.appearance || {}) },
          sound: { ...prev.sound, ...(parsed.sound || {}) },
          animations: { ...prev.animations, ...(parsed.animations || {}) },
          notificationPrefs: { ...prev.notificationPrefs, ...(parsed.notificationPrefs || {}) },
          discovery: { ...prev.discovery, ...(parsed.discovery || {}) },
          region: { ...prev.region, ...(parsed.region || {}) },
          accessibility: { ...prev.accessibility, ...(parsed.accessibility || {}) },
        }));
        return true;
      } catch {
        return false;
      }
    },
    [onChangeSettings]
  );

  const formatDistance = useCallback(
    (km: number | null) => {
      if (km === null) return 'Remote';
      if (settings.region.distanceUnit === 'mi') {
        const mi = Math.max(1, Math.round(km * 0.621371));
        return `${mi} mi`;
      }
      return `${km} km`;
    },
    [settings.region.distanceUnit]
  );

  const formatDate = useCallback(
    (iso: string) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      if (settings.region.dateFormat === 'ISO') {
        return d.toISOString().slice(0, 10);
      }
      const locale =
        settings.region.dateFormat === 'MM/DD/YYYY'
          ? 'en-US'
          : language === 'hi'
          ? 'hi-IN'
          : 'en-IN';
      return d.toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    },
    [settings.region.dateFormat, language]
  );

  const value: SettingsContextValue = {
    settings,
    language,
    resolvedTheme,
    themeDef,
    setSettings: onChangeSettings,
    updateAppearance,
    updateSound,
    updateAnimations,
    updateNotificationPrefs,
    updateDiscovery,
    updateRegion,
    updateAccessibility,
    setThemeWithReveal,
    toggleDaybreakWithReveal,
    resetAllSettings,
    exportSettingsJson,
    importSettingsJson,
    formatDistance,
    formatDate,
  };

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
