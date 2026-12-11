import React, { useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  Bell,
  Compass,
  Download,
  Globe,
  Info,
  Lock,
  Music,
  Palette,
  RefreshCw,
  Search,
  Shuffle,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { auth } from '../firebase';
import { SoundName } from '../audio/SoundManager';
import { useSettings } from '../context/SettingsContext';
import {
  ACCENT_SWATCHES,
  SOUND_PACKS,
  THEME_DEFINITIONS,
} from '../data/themes';
import { LAUNCHPAD_CHANGELOG } from '../data/socialData';
import { useSound } from '../hooks/useSound';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import {
  CardHoverStyle,
  CardStyle,
  FontChoice,
  LanguageCode,
  MotionLevel,
  PageTransitionStyle,
  ThemeId,
  UserProfile,
} from '../types/launchpad';

type SettingsSectionId =
  | 'appearance'
  | 'sound'
  | 'animations'
  | 'notifications'
  | 'privacy'
  | 'discovery'
  | 'language'
  | 'accessibility'
  | 'account'
  | 'about';

interface SettingsViewProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onExportUserData: () => void;
  onClearHistory: () => void;
  onDeleteAccount: () => void;
  onOpenWhatsNew: () => void;
  onOpenShortcuts: () => void;
  onSoundCustomized?: () => void;
  onToast: (msg: string) => void;
}

const SECTIONS: {
  id: SettingsSectionId;
  label: string;
  keywords: string;
  icon: React.ReactNode;
}[] = [
  { id: 'appearance', label: 'Appearance', keywords: 'theme aurora accent card roundness font stars grain cursor', icon: <Palette className="w-4 h-4" /> },
  { id: 'sound', label: 'Sound & Haptics', keywords: 'audio volume mute pack lab reverb ambient lofi pentatonic vibration', icon: <Volume2 className="w-4 h-4" /> },
  { id: 'animations', label: 'Animations', keywords: 'motion speed confetti transition hover tilt glow', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'notifications', label: 'Notifications', keywords: 'alerts quiet hours reminder digest matches', icon: <Bell className="w-4 h-4" /> },
  { id: 'privacy', label: 'Privacy & Security', keywords: 'hide email phone anonymous visibility export data history delete', icon: <Lock className="w-4 h-4" /> },
  { id: 'discovery', label: 'Discovery Preferences', keywords: 'radius distance difficulty weekend morning mode cost', icon: <Compass className="w-4 h-4" /> },
  { id: 'language', label: 'Language & Region', keywords: 'hindi marathi tamil bengali spanish french date time km miles', icon: <Globe className="w-4 h-4" /> },
  { id: 'accessibility', label: 'Accessibility', keywords: 'contrast text scale dyslexia focus targets screen reader colorblind', icon: <Accessibility className="w-4 h-4" /> },
  { id: 'account', label: 'Account & Backup', keywords: 'password change security reauthenticate export import json reset defaults backup', icon: <UserCheck className="w-4 h-4" /> },
  { id: 'about', label: 'About Launchpad 2.0', keywords: 'changelog version shortcuts credits', icon: <Info className="w-4 h-4" /> },
];

const SOUND_PADS: { cue: SoundName; label: string }[] = [
  { cue: 'tap', label: '1. UI Tap' },
  { cue: 'chipSelect', label: '2. Chip Select' },
  { cue: 'toggle', label: '3. Toggle' },
  { cue: 'sparkle', label: '4. Bookmark Sparkle' },
  { cue: 'notification', label: '5. Notification' },
  { cue: 'success', label: '6. Success Chime' },
  { cue: 'levelUp', label: '7. Level-Up Fanfare' },
  { cue: 'error', label: '8. Error Buzz' },
  { cue: 'whoosh', label: '9. Whoosh' },
  { cue: 'rocketLaunch', label: '10. Rocket Launch' },
  { cue: 'golden', label: '★ Golden Sparkle' },
];

const PIANO_LABELS = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  onChangeLanguage,
  onExportUserData,
  onClearHistory,
  onDeleteAccount,
  onOpenWhatsNew,
  onOpenShortcuts,
  onSoundCustomized,
  onToast,
}) => {
  const {
    settings,
    language,
    resolvedTheme,
    updateAppearance,
    updateSound,
    updateAnimations,
    updateNotificationPrefs,
    updateDiscovery,
    updateRegion,
    updateAccessibility,
    setThemeWithReveal,
    resetAllSettings,
    exportSettingsJson,
    importSettingsJson,
  } = useSettings();
  const { play, playNote, setPack } = useSound();

  const [activeSection, setActiveSection] = useState<SettingsSectionId>('appearance');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !auth.currentUser.email) {
      onToast('You must be signed in with email/password to change password.');
      return;
    }
    if (newPassword.length < 6) {
      onToast('New password must be at least 6 characters.');
      return;
    }
    setPasswordLoading(true);
    try {
      const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, newPassword);
      play('success');
      onToast('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      play('error');
      onToast(err?.message || 'Failed to update password. Check your current password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const visibleSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter(
      (s) => s.label.toLowerCase().includes(q) || s.keywords.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const effectiveSection = useMemo(() => {
    if (visibleSections.some((s) => s.id === activeSection)) return activeSection;
    return visibleSections[0]?.id || 'appearance';
  }, [visibleSections, activeSection]);

  const ToggleRow: React.FC<{
    label: string;
    desc?: string;
    checked: boolean;
    onChange: (next: boolean) => void;
  }> = ({ label, desc, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{label}</div>
        {desc && <div className="text-xs text-slate-900/65 dark:text-[#94A3B8]">{desc}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={(e) => {
          play(checked ? 'toggleOff' : 'toggleOn', { x: e.clientX });
          onChange(!checked);
        }}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-[#2DD4BF]' : 'bg-slate-900/20 dark:bg-white/20'
        }`}
      >
        <span
          className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  const handleImportSettings = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && importSettingsJson(reader.result)) {
        play('save');
        onToast('Settings imported and applied live!');
      } else {
        play('error');
        onToast('Could not parse settings JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/75 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Control Center & Settings
          </h1>
          <p className="mt-1 text-xs text-slate-900/70 dark:text-[#94A3B8]">
            Every visual, audio, motion, and privacy preference applies instantaneously across Launchpad 2.0.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              play('tap');
              resetAllSettings();
              onToast('All settings restored to Launchpad 2.0 defaults');
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 bg-white px-3.5 text-xs font-semibold text-[#0F172A] dark:border-white/15 dark:bg-white/5 dark:text-[#F8FAFC]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Searchable Sidebar */}
        <aside className="lg:col-span-4 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-4 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-3 lg:sticky lg:top-20">
          <div className="flex items-center gap-2 rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-white/5">
            <Search className="w-4 h-4 text-[#22D3EE]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search settings (theme, sound, quiet...)"
              className="w-full min-h-[40px] bg-transparent text-xs text-[#0F172A] focus:outline-none dark:text-[#F8FAFC]"
            />
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5" aria-label="Settings sections">
            {visibleSections.map((sec) => {
              const active = effectiveSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={(e) => {
                    play('tap', { x: e.clientX });
                    setActiveSection(sec.id);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? 'aurora-cta-bg text-white shadow-sm'
                      : 'text-slate-900/75 hover:bg-slate-900/5 dark:text-[#94A3B8] dark:hover:bg-white/5'
                  }`}
                >
                  {sec.icon}
                  <span className="truncate">{sec.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Settings Panel */}
        <div className="lg:col-span-8 glass-surface rounded-3xl border border-slate-200/90 bg-white/85 p-5 sm:p-7 dark:border-slate-800/90 dark:bg-slate-900/75 space-y-6">
          {/* 1. APPEARANCE */}
          {effectiveSection === 'appearance' && (
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Launchpad 3.0 Themes</h2>
                    <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                      Active resolved palette: <strong className="capitalize">{resolvedTheme.replace('-', ' ')}</strong>
                    </p>
                  </div>

                  {/* Refined / Bold intensity switch */}
                  <div className="flex items-center gap-1.5 p-1 rounded-xl border border-slate-200/90 bg-white/70 dark:border-white/10 dark:bg-white/5">
                    <span className="text-[11px] font-semibold px-2 text-slate-500 dark:text-slate-400">Intensity:</span>
                    <button
                      type="button"
                      onClick={() => {
                        play('chipSelect');
                        updateAppearance({ intensity: 'refined' });
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                        (settings.appearance.intensity || 'refined') === 'refined'
                          ? 'aurora-cta-bg text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Refined
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        play('chipSelect');
                        updateAppearance({ intensity: 'bold' });
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                        settings.appearance.intensity === 'bold'
                          ? 'aurora-cta-bg text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Bold
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(
                    [
                      'midnight-aurora',
                      'obsidian-pro',
                      'arctic-light',
                      'cosmic',
                      'emerald-matrix',
                      'sunset-studio',
                      'cosmic-blaze',
                      'cyber-neon',
                      'royal-gold',
                      'ocean-abyss',
                      'system',
                    ] as ThemeId[]
                  ).map((tid) => {
                    const active = settings.appearance.theme === tid;
                    const def =
                      tid === 'system' || tid === 'auto'
                        ? THEME_DEFINITIONS['midnight-aurora']
                        : THEME_DEFINITIONS[tid] || THEME_DEFINITIONS['midnight-aurora'];
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={(e) => {
                          play('tap', { x: e.clientX });
                          setThemeWithReveal(tid, { clientX: e.clientX, clientY: e.clientY });
                        }}
                        className={`rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-[#22D3EE] ring-2 ring-[#22D3EE]/35 shadow-md'
                            : 'border-slate-200/90 dark:border-white/10 hover:border-[#22D3EE]/50'
                        }`}
                      >
                        <div
                          className="h-12 w-full rounded-xl mb-2.5 border border-white/15 flex items-center justify-between px-3 overflow-hidden"
                          style={{
                            background:
                              tid === 'system' || tid === 'auto'
                                ? 'linear-gradient(135deg, #070B1A 50%, #F8FAFC 50%)'
                                : `linear-gradient(135deg, ${def.canvasBg} 0%, ${def.defaultAccent} 55%, ${def.accentSecondary} 100%)`,
                          }}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-3 w-3 rounded-full border border-white/40"
                              style={{ backgroundColor: def.defaultAccent }}
                            />
                            <span
                              className="h-3 w-3 rounded-full border border-white/40"
                              style={{ backgroundColor: def.accentSecondary }}
                            />
                          </div>
                          {active && (
                            <span className="rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#0F172A] shadow-sm">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="font-display text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {tid === 'system' || tid === 'auto' ? 'System Default' : def.name}
                        </div>
                        <div className="text-[11px] opacity-70 line-clamp-1 text-slate-600 dark:text-slate-400">
                          {tid === 'system' || tid === 'auto' ? 'Matches OS light / dark preference' : def.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Corner Roundness Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-white/10">
                <div>
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Corner Roundness</div>
                  <div className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    Control edge sharpness across all cards, buttons, and inputs
                  </div>
                </div>
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/5 dark:bg-white/10">
                  {(['sharp', 'default', 'pill'] as const).map((cr) => (
                    <button
                      key={cr}
                      type="button"
                      onClick={() => {
                        play('chipSelect');
                        updateAppearance({
                          cornerRoundness: cr,
                          roundness: cr === 'sharp' ? 4 : cr === 'pill' ? 28 : 16,
                        });
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition ${
                        (settings.appearance.cornerRoundness || 'default') === cr
                          ? 'aurora-cta-bg text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent Color Swatches + Custom Picker */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-2">
                  <span>Accent Color & Gradient Core</span>
                  <span className="font-mono-tabular uppercase">{settings.appearance.accentColor}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {ACCENT_SWATCHES.map((sw) => {
                    const selected =
                      settings.appearance.accentColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => {
                          play('chipSelect');
                          updateAppearance({ accentColor: sw.hex });
                        }}
                        title={sw.name}
                        className={`h-8 w-8 rounded-full border-2 transition ${
                          selected ? 'border-white scale-110 ring-2 ring-[#22D3EE]' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-900/15 bg-white/60 px-2.5 py-1 text-xs font-semibold cursor-pointer dark:border-white/15 dark:bg-white/5">
                    <span>Custom</span>
                    <input
                      type="color"
                      value={settings.appearance.accentColor}
                      onChange={(e) => updateAppearance({ accentColor: e.target.value })}
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                </div>
              </div>

              {/* Card Style, Roundness, Font, Density */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-2">Card Surface Style</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['glass', 'solid', 'outlined', 'neumorphic'] as CardStyle[]).map((cs) => (
                      <button
                        key={cs}
                        type="button"
                        onClick={() => {
                          play('tick');
                          updateAppearance({ cardStyle: cs });
                        }}
                        className={`min-h-[38px] rounded-xl border text-xs font-semibold capitalize ${
                          settings.appearance.cardStyle === cs
                            ? 'aurora-cta-bg border-transparent text-white'
                            : 'border-slate-200/90 dark:border-white/10'
                        }`}
                      >
                        {cs}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-2">
                    Corner Roundness ({settings.appearance.roundness}px)
                  </label>
                  <input
                    type="range"
                    min={4}
                    max={28}
                    step={2}
                    value={settings.appearance.roundness}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      play('slider', { value: (val - 4) / 24 });
                      updateAppearance({ roundness: val });
                    }}
                    className="w-full accent-[#22D3EE]"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs font-semibold">
                    <span>Density</span>
                    <div className="inline-flex rounded-xl bg-slate-900/5 p-1 dark:bg-white/5">
                      {(['comfortable', 'compact'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            play('tick');
                            updateAppearance({ density: d });
                          }}
                          className={`rounded-lg px-2.5 py-1 text-[11px] capitalize ${
                            settings.appearance.density === d
                              ? 'aurora-cta-bg text-white'
                              : 'opacity-70'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Display Typography</label>
                <div className="flex flex-wrap gap-2">
                  {(['Outfit', 'Sora', 'Inter', 'Poppins', 'Space Grotesk'] as FontChoice[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => {
                        play('tick');
                        updateAppearance({ fontChoice: f });
                      }}
                      className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold ${
                        settings.appearance.fontChoice === f
                          ? 'aurora-cta-bg border-transparent text-white'
                          : 'border-slate-200/90 dark:border-white/10'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                <ToggleRow
                  label="Animated Aurora Orbs"
                  desc="Drifting multi-color atmospheric glow blobs"
                  checked={settings.appearance.showAurora}
                  onChange={(v) => updateAppearance({ showAurora: v })}
                />
                <ToggleRow
                  label="Twinkling Starfield & Shooting Stars"
                  desc="Subtle celestial canvas particles with periodic meteors"
                  checked={settings.appearance.showStars}
                  onChange={(v) => updateAppearance({ showStars: v })}
                />
                <ToggleRow
                  label="Film Grain Texture"
                  desc="Tactile organic micro-noise overlay"
                  checked={settings.appearance.showGrain}
                  onChange={(v) => updateAppearance({ showGrain: v })}
                />
                <ToggleRow
                  label="Pointer Parallax Depth"
                  desc="Subtle depth shift synced with mouse movement"
                  checked={settings.appearance.showParallax}
                  onChange={(v) => updateAppearance({ showParallax: v })}
                />
                <ToggleRow
                  label="Rocket Cursor Spark Trail (Desktop)"
                  desc="Glowing particle wake when moving mouse rapidly"
                  checked={settings.appearance.rocketCursorTrail}
                  onChange={(v) => updateAppearance({ rocketCursorTrail: v })}
                />
              </div>
            </div>
          )}

          {/* 2. SOUND & HAPTICS + EMBEDDED SOUND LAB */}
          {effectiveSection === 'sound' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold">Sound Engine & Haptics</h2>
                  <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                    Zero audio files — 100% Web Audio synthesis tuned to C Major Pentatonic. Press <kbd className="rounded border px-1">M</kbd> anytime to mute.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateSound({ muted: !settings.sound.muted })}
                  className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold ${
                    settings.sound.muted
                      ? 'bg-rose-500 text-white'
                      : 'aurora-cta-bg text-white'
                  }`}
                >
                  {settings.sound.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{settings.sound.muted ? 'Audio Muted' : 'Audio Active'}</span>
                </button>
              </div>

              {/* Master Volume */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.03] p-4 dark:border-white/10 dark:bg-white/[0.03] space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Master Volume</span>
                  <span className="font-mono-tabular text-[#22D3EE]">
                    {Math.round(settings.sound.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sound.masterVolume}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateSound({ masterVolume: val, muted: val === 0 });
                    play('slider', { value: val });
                    onSoundCustomized?.();
                  }}
                  className="w-full accent-[#22D3EE]"
                />
              </div>

              {/* Sound Pack Selector */}
              <div>
                <div className="text-xs font-semibold mb-2">Instrument Sound Pack</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {SOUND_PACKS.map((pk) => {
                    const active = settings.sound.pack === pk.id;
                    return (
                      <button
                        key={pk.id}
                        type="button"
                        onClick={() => {
                          setPack(pk.id);
                          updateSound({ pack: pk.id });
                          onSoundCustomized?.();
                          if (pk.id !== 'silent') {
                            window.setTimeout(() => play('chipSelect', { showCombo: false }), 25);
                          }
                        }}
                        className={`rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-[#22D3EE] bg-[#22D3EE]/10'
                            : 'border-slate-200/80 dark:border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>{pk.name}</span>
                          <span className="text-[10px] uppercase opacity-65">{pk.waveform}</span>
                        </div>
                        <p className="mt-1 text-[11px] opacity-75">{pk.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                <ToggleRow
                  label="UI Clicks & Chip Taps"
                  desc="Musical pentatonic feedback on buttons, chips, and tabs"
                  checked={settings.sound.uiClicks}
                  onChange={(v) => updateSound({ uiClicks: v })}
                />
                <ToggleRow
                  label="Success Chimes & Fanfare"
                  desc="Celebration arpeggios when saving, registering, or unlocking badges"
                  checked={settings.sound.successChimes}
                  onChange={(v) => updateSound({ successChimes: v })}
                />
                <ToggleRow
                  label="Notification Jingles"
                  checked={settings.sound.notificationSounds}
                  onChange={(v) => updateSound({ notificationSounds: v })}
                />
                <ToggleRow
                  label="Rocket Launch Sequence Audio"
                  checked={settings.sound.rocketLaunchSound}
                  onChange={(v) => updateSound({ rocketLaunchSound: v })}
                />
                <ToggleRow
                  label="Space-Lofi Ambient Background Music"
                  desc="Gentle procedural ambient pad loop (auto-ducks under UI sounds)"
                  checked={settings.sound.ambientMusic}
                  onChange={(v) => {
                    updateSound({ ambientMusic: v });
                    onSoundCustomized?.();
                  }}
                />
                <ToggleRow
                  label="Mobile Haptic Vibrations"
                  checked={settings.sound.haptics}
                  onChange={(v) => updateSound({ haptics: v })}
                />
                <ToggleRow
                  label="Reduce Sounds Mode"
                  desc="Play only essential confirmations, warnings, and milestones"
                  checked={settings.sound.reduceSounds}
                  onChange={(v) => updateSound({ reduceSounds: v })}
                />
                <ToggleRow
                  label="Time-of-Day Warmth Shifting"
                  desc="Automatically softens filter brightness at night for late sessions"
                  checked={settings.sound.timeOfDayTone}
                  onChange={(v) => updateSound({ timeOfDayTone: v })}
                />
              </div>

              {/* Embedded Interactive SOUND LAB */}
              <div className="rounded-3xl border border-[#22D3EE]/30 bg-gradient-to-br from-[#7C3AED]/10 via-[#22D3EE]/5 to-[#EC4899]/10 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music className="w-5 h-5 text-[#22D3EE]" />
                    <h3 className="font-display text-base font-bold">Launchpad Sound Lab</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const packs = SOUND_PACKS.filter((p) => p.id !== 'silent');
                      const pick = packs[Math.floor(Math.random() * packs.length)].id;
                      const nextKey = Math.floor(Math.random() * 9) - 4;
                      updateSound({
                        pack: pick,
                        keyShift: nextKey,
                        reverbAmount: Number((0.2 + Math.random() * 0.6).toFixed(2)),
                        brightness: Number((0.75 + Math.random() * 0.55).toFixed(2)),
                      });
                      onSoundCustomized?.();
                      window.setTimeout(() => play('golden'), 30);
                      onToast(`Randomized Sound Lab -> ${pick} (${nextKey >= 0 ? `+${nextKey}` : nextKey} st)`);
                    }}
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-white/80 dark:bg-white/10 px-3 text-xs font-semibold"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-[#EC4899]" />
                    <span>Randomize Synth</span>
                  </button>
                </div>

                {/* Trigger Pads */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider opacity-70 mb-2">
                    Interactive Cue Trigger Pads
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {SOUND_PADS.map((pad) => (
                      <button
                        key={pad.cue}
                        type="button"
                        onClick={(e) => play(pad.cue, { x: e.clientX, y: e.clientY, showCombo: true })}
                        className="min-h-[44px] rounded-xl border border-slate-900/10 bg-white/80 px-2.5 text-xs font-semibold hover:border-[#22D3EE] active:scale-95 transition dark:border-white/10 dark:bg-white/10"
                      >
                        {pad.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 15-note Pentatonic Piano */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider opacity-70 mb-2">
                    Playable 3-Octave Pentatonic Synth (Tap or Drag)
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-15 gap-1">
                    {PIANO_LABELS.map((note, idx) => (
                      <button
                        key={note}
                        type="button"
                        onClick={(e) => playNote(idx, e.clientX)}
                        onMouseEnter={(e) => {
                          if (e.buttons === 1) playNote(idx, e.clientX);
                        }}
                        className="h-14 rounded-lg border border-slate-900/15 bg-white/90 text-[10px] font-mono-tabular font-bold text-[#0F172A] hover:bg-[#22D3EE] hover:text-white active:scale-95 transition dark:border-white/15 dark:bg-white/10 dark:text-white"
                      >
                        {note}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Acoustic Sliders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold">
                      <span>Space Reverb Tail</span>
                      <span className="font-mono-tabular">{Math.round(settings.sound.reverbAmount * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.sound.reverbAmount}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        updateSound({ reverbAmount: v });
                        play('slider', { value: v });
                      }}
                      className="mt-1 w-full accent-[#22D3EE]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold">
                      <span>Transpose Key</span>
                      <span className="font-mono-tabular">
                        {settings.sound.keyShift >= 0 ? `+${settings.sound.keyShift}` : settings.sound.keyShift} st
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-6}
                      max={6}
                      step={1}
                      value={settings.sound.keyShift}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        updateSound({ keyShift: v });
                        playNote(7);
                      }}
                      className="mt-1 w-full accent-[#EC4899]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold">
                      <span>Humanize Micro-Pitch</span>
                      <span className="font-mono-tabular">{settings.sound.pitchVariation} cents</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={2}
                      value={settings.sound.pitchVariation}
                      onChange={(e) => updateSound({ pitchVariation: Number(e.target.value) })}
                      className="mt-1 w-full accent-[#2DD4BF]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold">
                      <span>Tone Filter Brightness</span>
                      <span className="font-mono-tabular">{Math.round(settings.sound.brightness * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={1.5}
                      step={0.05}
                      value={settings.sound.brightness}
                      onChange={(e) => {
                        updateSound({ brightness: Number(e.target.value) });
                        play('tick');
                      }}
                      className="mt-1 w-full accent-[#FACC15]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. ANIMATIONS */}
          {effectiveSection === 'animations' && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold">Animations & Motion Physics</h2>

              <div>
                <div className="text-xs font-semibold mb-2">Motion Level</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['full', 'reduced', 'off'] as MotionLevel[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        play('tick');
                        updateAnimations({ motionLevel: m });
                      }}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold capitalize ${
                        settings.animations.motionLevel === m
                          ? 'aurora-cta-bg border-transparent text-white'
                          : 'border-slate-200/90 dark:border-white/10'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Animation Speed Multiplier</span>
                  <span className="font-mono-tabular">{settings.animations.speed}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.75}
                  step={0.25}
                  value={settings.animations.speed}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    play('slider', { value: (v - 0.5) / 1.25 });
                    updateAnimations({ speed: v });
                  }}
                  className="mt-2 w-full accent-[#22D3EE]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-semibold mb-2">Page Transition Style</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['fade', 'slide', 'zoom', 'warp'] as PageTransitionStyle[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => {
                          play('warp');
                          updateAnimations({ pageTransition: pt });
                        }}
                        className={`min-h-[38px] rounded-xl border text-xs font-semibold capitalize ${
                          settings.animations.pageTransition === pt
                            ? 'aurora-cta-bg border-transparent text-white'
                            : 'border-slate-200/90 dark:border-white/10'
                        }`}
                      >
                        {pt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold mb-2">Card Hover Physics</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['tilt', 'lift', 'glow', 'subtle'] as CardHoverStyle[]).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => {
                          play('tick');
                          updateAnimations({ cardHover: ch });
                        }}
                        className={`min-h-[38px] rounded-xl border text-xs font-semibold capitalize ${
                          settings.animations.cardHover === ch
                            ? 'aurora-cta-bg border-transparent text-white'
                            : 'border-slate-200/90 dark:border-white/10'
                        }`}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <ToggleRow
                label="Celebratory Confetti Bursts"
                desc="Fire multicolor confetti on onboarding, RSVP confirmation, and badges"
                checked={settings.animations.confetti}
                onChange={(v) => updateAnimations({ confetti: v })}
              />
            </div>
          )}

          {/* 4. NOTIFICATIONS */}
          {effectiveSection === 'notifications' && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold">Notifications & Quiet Hours</h2>
              <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                <ToggleRow
                  label="High-Fit Match Alerts (85%+)"
                  checked={settings.notificationPrefs.newMatches}
                  onChange={(v) => updateNotificationPrefs({ newMatches: v })}
                />
                <ToggleRow
                  label="Closing Soon Deadline Warnings"
                  checked={settings.notificationPrefs.closingSoon}
                  onChange={(v) => updateNotificationPrefs({ closingSoon: v })}
                />
                <ToggleRow
                  label="Calendar Event Reminders"
                  checked={settings.notificationPrefs.eventReminders}
                  onChange={(v) => updateNotificationPrefs({ eventReminders: v })}
                />
                <ToggleRow
                  label="Organiser Inbox Replies"
                  checked={settings.notificationPrefs.organiserMessages}
                  onChange={(v) => updateNotificationPrefs({ organiserMessages: v })}
                />
                <ToggleRow
                  label="Weekly Launchpad Digest Summary"
                  checked={settings.notificationPrefs.weeklyDigest}
                  onChange={(v) => updateNotificationPrefs({ weeklyDigest: v })}
                />
                <ToggleRow
                  label="Quiet Hours Schedule"
                  desc="Silence alert jingles while sleeping or deep in focus"
                  checked={settings.notificationPrefs.quietHoursEnabled}
                  onChange={(v) => updateNotificationPrefs({ quietHoursEnabled: v })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Quiet Start</label>
                  <input
                    type="time"
                    value={settings.notificationPrefs.quietStart}
                    onChange={(e) => updateNotificationPrefs({ quietStart: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-white/5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Quiet End</label>
                  <input
                    type="time"
                    value={settings.notificationPrefs.quietEnd}
                    onChange={(e) => updateNotificationPrefs({ quietEnd: e.target.value })}
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-white/5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Reminder Lead Time</label>
                  <select
                    value={settings.notificationPrefs.reminderLeadTime}
                    onChange={(e) =>
                      updateNotificationPrefs({
                        reminderLeadTime: e.target.value as '1h' | '1d' | '3d',
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-[#0F172E]"
                  >
                    <option value="1h">1 hour before</option>
                    <option value="1d">1 day before</option>
                    <option value="3d">3 days before</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 5. PRIVACY & SECURITY */}
          {effectiveSection === 'privacy' && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold">Privacy Vault & Data Control</h2>

              <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                <ToggleRow
                  label="Hide email address by default"
                  checked={profile.privacy.hideEmail}
                  onChange={(v) =>
                    onUpdateProfile({ ...profile, privacy: { ...profile.privacy, hideEmail: v } })
                  }
                />
                <ToggleRow
                  label="Hide phone number by default"
                  checked={profile.privacy.hidePhone}
                  onChange={(v) =>
                    onUpdateProfile({ ...profile, privacy: { ...profile.privacy, hidePhone: v } })
                  }
                />
                <ToggleRow
                  label="Anonymous discovery browsing"
                  checked={profile.privacy.anonymousBrowsing}
                  onChange={(v) =>
                    onUpdateProfile({
                      ...profile,
                      privacy: { ...profile.privacy, anonymousBrowsing: v },
                    })
                  }
                />
                <ToggleRow
                  label="Default share matched skills on RSVP"
                  checked={profile.privacy.defaultShareSkills}
                  onChange={(v) =>
                    onUpdateProfile({
                      ...profile,
                      privacy: { ...profile.privacy, defaultShareSkills: v },
                    })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Who can view my public profile?</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['everyone', 'organisers-only', 'private'] as const).map((vis) => (
                    <button
                      key={vis}
                      type="button"
                      onClick={() => {
                        play('tick');
                        onUpdateProfile({
                          ...profile,
                          privacy: { ...profile.privacy, profileVisibility: vis },
                        });
                      }}
                      className={`min-h-[38px] rounded-xl border text-xs font-semibold capitalize ${
                        profile.privacy.profileVisibility === vis
                          ? 'aurora-cta-bg border-transparent text-white'
                          : 'border-slate-200/90 dark:border-white/10'
                      }`}
                    >
                      {vis.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    play('save');
                    onExportUserData();
                  }}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 text-xs font-semibold text-[#0891B2] dark:text-[#22D3EE]"
                >
                  <Download className="w-4 h-4" />
                  <span>Download My Data (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    play('delete');
                    onClearHistory();
                  }}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-900/15 px-4 text-xs font-semibold dark:border-white/15"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Clear Browsing & Dismissed History</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    play('warning');
                    setConfirmDeleteOpen(true);
                  }}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-rose-500/15 px-4 text-xs font-semibold text-rose-500 hover:bg-rose-500 hover:text-white transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Account & Reset Data</span>
                </button>
              </div>
            </div>
          )}

          {/* 6. DISCOVERY PREFERENCES */}
          {effectiveSection === 'discovery' && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold">Discovery & Match Radius</h2>

              <div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>In-Person Discovery Radius</span>
                  <span className="font-mono-tabular text-[#22D3EE]">
                    {settings.discovery.radiusKm} {settings.region.distanceUnit}
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={5}
                  value={settings.discovery.radiusKm}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    play('slider', { value: v / 100 });
                    updateDiscovery({ radiusKm: v });
                  }}
                  className="mt-2 w-full accent-[#22D3EE]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1.5">Default Difficulty</label>
                  <select
                    value={settings.discovery.difficulty}
                    onChange={(e) =>
                      updateDiscovery({
                        difficulty: e.target.value as typeof settings.discovery.difficulty,
                      })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-[#0F172E]"
                  >
                    <option value="any">Any difficulty</option>
                    <option value="beginner">Beginner friendly</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Preferred Days</label>
                  <select
                    value={settings.discovery.preferredDays}
                    onChange={(e) =>
                      updateDiscovery({
                        preferredDays: e.target.value as typeof settings.discovery.preferredDays,
                      })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-[#0F172E]"
                  >
                    <option value="any">Weekdays & Weekends</option>
                    <option value="weekends">Weekends only</option>
                    <option value="weekdays">Weekdays only</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 7. LANGUAGE & REGION */}
          {effectiveSection === 'language' && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold">Language & Regional Formats</h2>

              <div>
                <div className="text-xs font-semibold mb-2">App Interface Language</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        play('chipSelect');
                        onChangeLanguage(opt.code);
                      }}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold ${
                        language === opt.code
                          ? 'aurora-cta-bg border-transparent text-white'
                          : 'border-slate-200/90 dark:border-white/10'
                      }`}
                    >
                      <div>{opt.nativeLabel}</div>
                      <div className="text-[10px] opacity-75">{opt.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1.5">Date Format</label>
                  <select
                    value={settings.region.dateFormat}
                    onChange={(e) =>
                      updateRegion({
                        dateFormat: e.target.value as typeof settings.region.dateFormat,
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-[#0F172E]"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="ISO">YYYY-MM-DD (ISO)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">Time Clock</label>
                  <select
                    value={settings.region.timeFormat}
                    onChange={(e) =>
                      updateRegion({
                        timeFormat: e.target.value as '12h' | '24h',
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-[#0F172E]"
                  >
                    <option value="12h">12-hour (AM/PM)</option>
                    <option value="24h">24-hour clock</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">Distance Unit</label>
                  <select
                    value={settings.region.distanceUnit}
                    onChange={(e) =>
                      updateRegion({ distanceUnit: e.target.value as 'km' | 'mi' })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 dark:border-white/10 dark:bg-[#0F172E]"
                  >
                    <option value="km">Kilometers (km)</option>
                    <option value="mi">Miles (mi)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 8. ACCESSIBILITY */}
          {effectiveSection === 'accessibility' && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold">Accessibility & Readability</h2>

              <div>
                <div className="flex justify-between text-xs font-semibold">
                  <span>Base Text Scale</span>
                  <span className="font-mono-tabular">{settings.accessibility.textScalePx}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={20}
                  step={1}
                  value={settings.accessibility.textScalePx}
                  onChange={(e) => {
                    const px = Number(e.target.value);
                    play('slider', { value: (px - 14) / 6 });
                    updateAccessibility({ textScalePx: px });
                  }}
                  className="mt-2 w-full accent-[#22D3EE]"
                />
              </div>

              <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                <ToggleRow
                  label="High Contrast Mode"
                  checked={settings.accessibility.highContrast}
                  onChange={(v) => updateAccessibility({ highContrast: v })}
                />
                <ToggleRow
                  label="Dyslexia-Friendly Reading Typography"
                  checked={settings.accessibility.dyslexiaFont}
                  onChange={(v) => updateAccessibility({ dyslexiaFont: v })}
                />
                <ToggleRow
                  label="Larger Touch & Click Targets"
                  checked={settings.accessibility.largerTapTargets}
                  onChange={(v) => updateAccessibility({ largerTapTargets: v })}
                />
                <ToggleRow
                  label="Color-Blind Friendly Indicators"
                  checked={settings.accessibility.colorBlindPalette}
                  onChange={(v) => updateAccessibility({ colorBlindPalette: v })}
                />
                <ToggleRow
                  label="Enhanced Screen-Reader ARIA Hints"
                  checked={settings.accessibility.screenReaderHints}
                  onChange={(v) => updateAccessibility({ screenReaderHints: v })}
                />
              </div>
            </div>
          )}

          {/* 9. ACCOUNT & BACKUP */}
          {effectiveSection === 'account' && (
            <div className="space-y-6">
              <h2 className="font-display text-lg font-bold">Account, Roles & Sync</h2>

              {/* JSON Backup & Sync */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                  Settings Backup & Migration
                </h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      play('save');
                      const blob = new Blob([exportSettingsJson()], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'launchpad-3-settings.json';
                      a.click();
                      URL.revokeObjectURL(url);
                      onToast('Exported launchpad-3-settings.json');
                    }}
                    className="aurora-cta-bg min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Settings JSON</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-900/15 bg-white px-4 text-xs font-semibold dark:border-white/15 dark:bg-white/5"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Import Settings JSON</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportSettings}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Change Password */}
              <div className="p-5 rounded-2xl border border-slate-200/90 bg-slate-900/[0.03] dark:border-white/10 dark:bg-slate-900/60 space-y-4">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#0891B2] dark:text-cyan-400" />
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">Change Password</h3>
                </div>
                <form onSubmit={handleChangePassword} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Current Password</label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs text-[#0F172A] placeholder-slate-400 focus:border-cyan-400 focus:outline-none dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder-white/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">New Password (6+ chars)</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[40px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs text-[#0F172A] placeholder-slate-400 focus:border-cyan-400 focus:outline-none dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder-white/30"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="min-h-[40px] px-4 rounded-xl bg-cyan-500 font-semibold text-white hover:bg-cyan-400 transition text-xs disabled:opacity-50"
                  >
                    {passwordLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              </div>

              {/* Reset to Defaults */}
              <div className="p-4 rounded-2xl border border-rose-500/20 bg-rose-500/5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-rose-600 dark:text-rose-400">Reset All Settings</h3>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                      Restores all theme, audio, animation, accessibility, and discovery settings to default values.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      play('tap');
                      resetAllSettings();
                      onToast('All settings restored to Launchpad 3.0 defaults');
                    }}
                    className="min-h-[38px] rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 transition"
                  >
                    Reset Defaults
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 10. ABOUT */}
          {effectiveSection === 'about' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold">Launchpad 3.0</h2>
                  <p className="text-xs text-slate-900/65 dark:text-[#94A3B8]">
                    Discover. Connect. Build. Launch.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      play('tap');
                      onOpenShortcuts();
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-900/15 px-3 text-xs font-semibold dark:border-white/15"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Shortcuts (?)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      play('tap');
                      onOpenWhatsNew();
                    }}
                    className="aurora-cta-bg min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>What’s New</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {LAUNCHPAD_CHANGELOG.map((rel) => (
                  <div
                    key={rel.version}
                    className="rounded-2xl border border-slate-200/80 bg-slate-900/[0.02] p-4 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>Version {rel.version}</span>
                      <span className="opacity-65">{rel.date}</span>
                    </div>
                    <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-slate-900/75 dark:text-slate-300">
                      {rel.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-rose-500/30 bg-[#F8FAFC] p-6 shadow-2xl dark:bg-[#070B14] space-y-4">
            <h3 className="font-display text-lg font-bold text-rose-500">
              Confirm Local Account Reset
            </h3>
            <p className="text-xs leading-relaxed text-slate-900/75 dark:text-slate-300">
              This clears your profile, registrations, collection boards, Inbox messages, and points from this browser. Type <strong>RESET</strong> below to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type RESET"
              className="w-full min-h-[42px] rounded-xl border border-slate-900/15 bg-white px-3 text-xs dark:border-white/15 dark:bg-white/5"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  setDeleteConfirmText('');
                }}
                className="min-h-[40px] rounded-xl border border-slate-900/15 px-4 text-xs font-semibold dark:border-white/15"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText.trim().toUpperCase() !== 'RESET'}
                onClick={() => {
                  play('delete');
                  setConfirmDeleteOpen(false);
                  setDeleteConfirmText('');
                  onDeleteAccount();
                }}
                className="min-h-[40px] rounded-xl bg-rose-500 px-4 text-xs font-semibold text-white disabled:opacity-40"
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
