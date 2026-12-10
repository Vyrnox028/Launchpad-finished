import { SoundPackId, SoundSettings } from '../types/launchpad';
import { DEFAULT_SETTINGS } from '../utils/storage';

export type SoundName =
  | 'tap'
  | 'chipSelect'
  | 'chipDeselect'
  | 'toggle'
  | 'toggleOn'
  | 'toggleOff'
  | 'hover'
  | 'sparkle'
  | 'save'
  | 'swipe'
  | 'whoosh'
  | 'warp'
  | 'slider'
  | 'tick'
  | 'matchComplete'
  | 'notification'
  | 'success'
  | 'register'
  | 'levelUp'
  | 'badge'
  | 'streak3'
  | 'streak7'
  | 'streak30'
  | 'error'
  | 'warning'
  | 'rocketLaunch'
  | 'launch'
  | 'intro'
  | 'pullRefresh'
  | 'modalOpen'
  | 'modalClose'
  | 'cardOpen'
  | 'tabSwitch'
  | 'messageSend'
  | 'streak'
  | 'themeSwitch'
  | 'delete'
  | 'keystroke'
  | 'golden';

export interface PlayOptions {
  x?: number; // clientX for stereo panning
  y?: number; // clientY for visual combo / sparkle coordinates
  value?: number; // 0..1 for slider/swipe speed
  showCombo?: boolean;
  comboLabel?: string;
}

export interface ComboEventDetail {
  count: number;
  x: number;
  y: number;
  golden: boolean;
}

// C Major Pentatonic across 3 octaves (C4..A6) in Hz
const PENTATONIC_HZ = [
  261.63, 293.66, 329.63, 392.0, 440.0,
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
];

const PACK_CHARACTER: Record<
  SoundPackId,
  {
    bodyWave: OscillatorType;
    overtoneWave: OscillatorType;
    attackMs: number;
    decayMs: number;
    filterHz: number;
    transientGain: number;
    octaveMultiplier: number;
  }
> = {
  crystal: {
    bodyWave: 'sine',
    overtoneWave: 'triangle',
    attackMs: 5,
    decayMs: 185,
    filterHz: 5200,
    transientGain: 0.08,
    octaveMultiplier: 2,
  },
  marimba: {
    bodyWave: 'triangle',
    overtoneWave: 'sine',
    attackMs: 4,
    decayMs: 145,
    filterHz: 2600,
    transientGain: 0.12,
    octaveMultiplier: 2,
  },
  arcade: {
    bodyWave: 'square',
    overtoneWave: 'square',
    attackMs: 3,
    decayMs: 120,
    filterHz: 3400,
    transientGain: 0.05,
    octaveMultiplier: 2,
  },
  scifi: {
    bodyWave: 'sawtooth',
    overtoneWave: 'sine',
    attackMs: 10,
    decayMs: 210,
    filterHz: 2900,
    transientGain: 0.07,
    octaveMultiplier: 1.5,
  },
  bubble: {
    bodyWave: 'sine',
    overtoneWave: 'sine',
    attackMs: 6,
    decayMs: 135,
    filterHz: 4200,
    transientGain: 0.04,
    octaveMultiplier: 2,
  },
  minimal: {
    bodyWave: 'sine',
    overtoneWave: 'sine',
    attackMs: 3,
    decayMs: 75,
    filterHz: 2100,
    transientGain: 0.06,
    octaveMultiplier: 1,
  },
  silent: {
    bodyWave: 'sine',
    overtoneWave: 'sine',
    attackMs: 5,
    decayMs: 50,
    filterHz: 1000,
    transientGain: 0,
    octaveMultiplier: 1,
  },
};

const ESSENTIAL_SOUNDS = new Set<SoundName>([
  'register',
  'badge',
  'notification',
  'error',
  'warning',
  'launch',
  'streak3',
  'streak7',
  'streak30',
]);

class SoundManager {
  private static instance: SoundManager;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fxGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: SoundSettings = { ...DEFAULT_SETTINGS.sound };
  private activeVoices = 0;
  private readonly maxVoices = 16;

  private scaleCursor = 0;
  private comboCount = 0;
  private lastComboTime = 0;
  private interactionCounter = 0;
  private lastPlayTimes: Partial<Record<SoundName, number>> = {};

  // Ambient Space-Lofi state
  private ambientGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private ambientChordIdx = 0;
  private ambientVinylSource: AudioBufferSourceNode | null = null;
  private wasAmbientPlayingBeforeHide = false;

  // Subscribers for visual combo / golden sparkle sync
  private listeners = new Set<(detail: ComboEventDetail) => void>();

  private constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.ambientTimer !== null) {
            this.wasAmbientPlayingBeforeHide = true;
            this.stopAmbientLoop(true);
          }
        } else if (this.wasAmbientPlayingBeforeHide && this.settings.ambientMusic && !this.settings.muted) {
          this.wasAmbientPlayingBeforeHide = false;
          this.startAmbientLoop();
        }
      });
    }
  }

  static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  subscribeCombo(fn: (detail: ComboEventDetail) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emitCombo(detail: ComboEventDetail) {
    this.listeners.forEach((fn) => fn(detail));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 8;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.masterVolume;

      this.fxGain = this.ctx.createGain();
      this.fxGain.gain.value = 1;

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 1;

      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.value = this.settings.reverbAmount * 0.45;

      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this.createImpulseResponse(1.15, 2.8);

      this.fxGain.connect(this.dryGain);
      this.fxGain.connect(this.convolver);
      this.convolver.connect(this.wetGain);

      this.dryGain.connect(this.compressor);
      this.wetGain.connect(this.compressor);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.compressor);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(1.2);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  updateSettings(next: SoundSettings): void {
    const prevAmbient = this.settings.ambientMusic;
    const prevMuted = this.settings.muted;
    this.settings = { ...next };

    if (this.ctx && this.masterGain && this.wetGain) {
      const now = this.ctx.currentTime;
      const targetMaster = next.muted || next.pack === 'silent' ? 0 : Math.min(1, Math.max(0, next.masterVolume));
      this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.03);
      this.wetGain.gain.setTargetAtTime(next.reverbAmount * 0.45, now, 0.04);
      if (this.ambientGain) {
        const ambTarget = next.ambientMusic && !next.muted && next.pack !== 'silent' ? next.ambientVolume * 0.35 : 0;
        this.ambientGain.gain.setTargetAtTime(ambTarget, now, 0.15);
      }
    }

    if ((next.ambientMusic && !next.muted && next.pack !== 'silent') && (!prevAmbient || prevMuted)) {
      if (this.ctx) this.startAmbientLoop();
    } else if ((!next.ambientMusic || next.muted || next.pack === 'silent') && prevAmbient) {
      this.stopAmbientLoop();
    }
  }

  setPack(pack: SoundPackId): void {
    this.updateSettings({ ...this.settings, pack });
  }

  private createImpulseResponse(durationSec: number, decay: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private getTimeOfDayMultiplier(): number {
    if (!this.settings.timeOfDayTone) return 1;
    const h = new Date().getHours();
    // Night (20..06): warmer softer filter; Daytime: brighter
    return h >= 20 || h < 6 ? 0.72 : 1.12;
  }

  private semitoneShift(hz: number, semitones: number): number {
    return hz * Math.pow(2, semitones / 12);
  }

  private getHumanizedFreq(baseHz: number): number {
    const shift = this.settings.keyShift || 0;
    const centsRange = this.settings.pitchVariation ?? 12;
    const randomCents = (Math.random() * 2 - 1) * centsRange;
    return baseHz * Math.pow(2, shift / 12 + randomCents / 1200);
  }

  private createPanNode(clientX?: number): StereoPannerNode | null {
    if (!this.ctx || typeof this.ctx.createStereoPanner !== 'function') return null;
    const panner = this.ctx.createStereoPanner();
    if (typeof clientX === 'number' && typeof window !== 'undefined' && window.innerWidth > 0) {
      const normalized = (clientX / window.innerWidth) * 2 - 1;
      panner.pan.value = Math.max(-0.55, Math.min(0.55, normalized * 0.55));
    } else {
      panner.pan.value = 0;
    }
    return panner;
  }

  private duckAmbient() {
    if (!this.ctx || !this.ambientGain || !this.settings.ambientMusic) return;
    const now = this.ctx.currentTime;
    const base = this.settings.ambientVolume * 0.35;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(base * 0.45, now, 0.03);
    this.ambientGain.gain.setTargetAtTime(base, now + 0.25, 0.28);
  }

  private triggerHaptic(ms: number | number[]) {
    if (!this.settings.haptics || this.settings.muted) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore unsupported
      }
    }
  }

  private canPlayCategory(name: SoundName): boolean {
    if (this.settings.muted || this.settings.pack === 'silent') return false;
    if (this.settings.reduceSounds && !ESSENTIAL_SOUNDS.has(name)) return false;

    if (
      (name === 'tap' ||
        name === 'chipSelect' ||
        name === 'chipDeselect' ||
        name === 'toggle' ||
        name === 'toggleOn' ||
        name === 'toggleOff' ||
        name === 'hover' ||
        name === 'slider' ||
        name === 'keystroke' ||
        name === 'swipe' ||
        name === 'whoosh' ||
        name === 'warp' ||
        name === 'modalOpen' ||
        name === 'modalClose' ||
        name === 'cardOpen' ||
        name === 'tabSwitch' ||
        name === 'messageSend' ||
        name === 'themeSwitch') &&
      !this.settings.uiClicks
    ) {
      return false;
    }

    if (
      (name === 'sparkle' ||
        name === 'save' ||
        name === 'success' ||
        name === 'register' ||
        name === 'levelUp' ||
        name === 'badge' ||
        name === 'matchComplete' ||
        name === 'streak' ||
        name === 'streak3' ||
        name === 'streak7' ||
        name === 'streak30' ||
        name === 'golden') &&
      !this.settings.successChimes
    ) {
      return false;
    }

    if ((name === 'notification' || name === 'warning' || name === 'error') && !this.settings.notificationSounds) {
      return false;
    }

    if ((name === 'rocketLaunch' || name === 'launch') && !this.settings.rocketLaunchSound) {
      return false;
    }

    return true;
  }

  private scheduleTone(params: {
    freq: number;
    endFreq?: number;
    delay?: number;
    duration?: number;
    gain?: number;
    wave?: OscillatorType;
    filterHz?: number;
    panX?: number;
    addSparkle?: boolean;
    addTransient?: boolean;
  }) {
    if (!this.ctx || !this.fxGain || this.activeVoices >= this.maxVoices) return;
    const ctx = this.ctx;
    const pack = PACK_CHARACTER[this.settings.pack] || PACK_CHARACTER.crystal;
    const microJitter = Math.random() * 0.005;
    const start = ctx.currentTime + (params.delay ?? 0) + microJitter;
    const duration = params.duration ?? pack.decayMs / 1000;
    const volJitter = 0.92 + Math.random() * 0.16;
    const targetGain = Math.min(0.45, (params.gain ?? 0.16) * volJitter);

    const freq = this.getHumanizedFreq(params.freq);
    const endFreq = params.endFreq ? this.getHumanizedFreq(params.endFreq) : undefined;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const baseFilter = params.filterHz ?? pack.filterHz;
    filter.frequency.value = Math.max(
      400,
      Math.min(12000, baseFilter * (this.settings.brightness ?? 1) * this.getTimeOfDayMultiplier())
    );
    filter.Q.value = 0.85;

    const env = ctx.createGain();
    const attack = pack.attackMs / 1000;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(targetGain, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    const panner = this.createPanNode(params.panX);
    if (panner) {
      filter.connect(env);
      env.connect(panner);
      panner.connect(this.fxGain);
    } else {
      filter.connect(env);
      env.connect(this.fxGain);
    }

    const osc = ctx.createOscillator();
    osc.type = params.wave ?? pack.bodyWave;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration * 0.75);
    }
    osc.connect(filter);

    this.activeVoices++;
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
    osc.start(start);
    osc.stop(start + duration + 0.02);

    // Optional light octave sparkle overtone
    if (params.addSparkle && this.settings.pack !== 'minimal' && this.activeVoices < this.maxVoices) {
      const over = ctx.createOscillator();
      const overGain = ctx.createGain();
      over.type = pack.overtoneWave;
      over.frequency.setValueAtTime(freq * pack.octaveMultiplier, start);
      overGain.gain.setValueAtTime(0.0001, start);
      overGain.gain.linearRampToValueAtTime(targetGain * 0.28, start + 0.008);
      overGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.7);
      over.connect(overGain);
      overGain.connect(filter);
      this.activeVoices++;
      over.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      over.start(start);
      over.stop(start + duration);
    }

    // Soft 5-10ms noise transient
    if (params.addTransient && this.noiseBuffer && pack.transientGain > 0 && this.activeVoices < this.maxVoices) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.value = 3200;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(pack.transientGain * targetGain * 4, start);
      nGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.009);
      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(filter);
      this.activeVoices++;
      noise.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      noise.start(start);
      noise.stop(start + 0.012);
    }
  }

  private scheduleNoiseSweep(params: {
    startHz: number;
    endHz: number;
    duration: number;
    gain: number;
    delay?: number;
    panX?: number;
  }) {
    if (!this.ctx || !this.fxGain || !this.noiseBuffer || this.activeVoices >= this.maxVoices) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + (params.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(params.startHz, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, params.endHz), start + params.duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(params.gain, start + params.duration * 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, start + params.duration);

    const panner = this.createPanNode(params.panX);
    src.connect(filter);
    filter.connect(env);
    if (panner) {
      env.connect(panner);
      panner.connect(this.fxGain);
    } else {
      env.connect(this.fxGain);
    }

    this.activeVoices++;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
    src.start(start);
    src.stop(start + params.duration + 0.02);
  }

  playNoteIndex(index: number, panX?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || this.settings.muted || this.settings.pack === 'silent') return;
    const safeIdx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, index));
    this.scheduleTone({
      freq: PENTATONIC_HZ[safeIdx],
      duration: 0.24,
      gain: 0.2,
      panX,
      addSparkle: true,
      addTransient: true,
    });
  }

  combo(opts?: PlayOptions): number {
    const now = performance.now();
    if (now - this.lastComboTime <= 1500) {
      this.comboCount = Math.min(14, this.comboCount + 1);
    } else {
      this.comboCount = 1;
    }
    this.lastComboTime = now;

    this.play('chipSelect', { ...opts, showCombo: opts?.showCombo ?? true });
    return this.comboCount;
  }

  play(name: SoundName, opts?: PlayOptions): void {
    const nowMs = performance.now();
    const minGap = name === 'hover' ? 85 : name === 'slider' || name === 'keystroke' || name === 'tick' ? 32 : 20;
    const last = this.lastPlayTimes[name] ?? 0;
    if (nowMs - last < minGap) return;
    this.lastPlayTimes[name] = nowMs;

    if (!this.canPlayCategory(name)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.duckAmbient();

    const panX = opts?.x;
    const isInteractiveTap = name === 'tap' || name === 'chipSelect' || name === 'save';

    // Rare 1-in-25 Golden Sparkle surprise-and-delight
    if (isInteractiveTap) {
      this.interactionCounter += 1;
      if (this.interactionCounter % 25 === 0 && !this.settings.reduceSounds) {
        this.playGoldenSparkle(opts);
        return;
      }
    }

    switch (name) {
      case 'tap': {
        if (nowMs - this.lastComboTime <= 1500) {
          this.comboCount = Math.min(14, this.comboCount + 1);
        } else {
          this.comboCount = 1;
        }
        this.lastComboTime = nowMs;
        const noteHz = PENTATONIC_HZ[(this.scaleCursor++) % 10];
        this.scheduleTone({
          freq: noteHz,
          duration: 0.14,
          gain: 0.14,
          panX,
          addSparkle: this.comboCount >= 3,
          addTransient: true,
        });
        this.triggerHaptic(8);
        break;
      }

      case 'chipSelect': {
        if (nowMs - this.lastComboTime <= 1500) {
          this.comboCount = Math.min(14, this.comboCount + 1);
        } else {
          this.comboCount = 1;
        }
        this.lastComboTime = nowMs;
        const idx = Math.min(PENTATONIC_HZ.length - 1, this.comboCount - 1);
        const f = PENTATONIC_HZ[idx];
        this.scheduleTone({
          freq: f * 0.88,
          endFreq: f * 1.04,
          duration: 0.16,
          gain: 0.16,
          panX,
          addSparkle: true,
          addTransient: true,
        });
        if (opts?.showCombo && this.comboCount >= 2 && typeof opts.x === 'number' && typeof opts.y === 'number') {
          this.emitCombo({ count: this.comboCount, x: opts.x, y: opts.y, golden: false });
        }
        this.triggerHaptic(10);
        break;
      }

      case 'chipDeselect': {
        this.scheduleTone({
          freq: 440,
          endFreq: 293.66,
          duration: 0.12,
          gain: 0.11,
          panX,
        });
        break;
      }

      case 'toggle': {
        this.scheduleTone({ freq: 523.25, duration: 0.1, gain: 0.13, panX, addTransient: true });
        this.scheduleTone({ freq: 783.99, delay: 0.05, duration: 0.14, gain: 0.14, panX, addSparkle: true });
        this.triggerHaptic(12);
        break;
      }

      case 'toggleOn': {
        this.scheduleTone({ freq: 523.25, duration: 0.11, gain: 0.14, panX, addTransient: true });
        this.scheduleTone({ freq: 783.99, delay: 0.06, duration: 0.16, gain: 0.15, panX, addSparkle: true });
        this.triggerHaptic(12);
        break;
      }

      case 'toggleOff': {
        this.scheduleTone({ freq: 587.33, duration: 0.1, gain: 0.12, panX });
        this.scheduleTone({ freq: 392.0, delay: 0.055, duration: 0.14, gain: 0.11, panX });
        break;
      }

      case 'hover': {
        this.scheduleTone({
          freq: 1046.5,
          duration: 0.045,
          gain: 0.028,
          filterHz: 2400,
          panX,
          addTransient: true,
        });
        break;
      }

      case 'sparkle':
      case 'save': {
        [523.25, 659.25, 1046.5].forEach((freq, i) => {
          this.scheduleTone({
            freq,
            delay: i * 0.055,
            duration: 0.2,
            gain: 0.15,
            panX,
            addSparkle: i === 2,
            addTransient: i === 0,
          });
        });
        this.triggerHaptic([10, 25, 12]);
        break;
      }

      case 'whoosh': {
        this.scheduleNoiseSweep({
          startHz: 350,
          endHz: 1800,
          duration: 0.22,
          gain: 0.09,
          panX,
        });
        this.scheduleTone({ freq: 329.63, endFreq: 659.25, duration: 0.22, gain: 0.08, panX });
        break;
      }

      case 'swipe': {
        const speed = opts?.value ?? 0.5;
        this.scheduleNoiseSweep({
          startHz: speed > 0 ? 420 : 1200,
          endHz: speed > 0 ? 1800 : 380,
          duration: 0.18,
          gain: 0.08,
          panX,
        });
        break;
      }

      case 'warp': {
        this.scheduleNoiseSweep({ startHz: 300, endHz: 1650, duration: 0.21, gain: 0.06 });
        this.scheduleTone({
          freq: 261.63,
          endFreq: 523.25,
          duration: 0.22,
          gain: 0.1,
          wave: 'sine',
        });
        break;
      }

      case 'slider': {
        const v = Math.max(0, Math.min(1, opts?.value ?? 0.5));
        const idx = Math.floor(v * (PENTATONIC_HZ.length - 4));
        this.scheduleTone({
          freq: PENTATONIC_HZ[idx],
          duration: 0.07,
          gain: 0.08,
          panX,
          addTransient: true,
        });
        break;
      }

      case 'tick': {
        this.scheduleTone({
          freq: 659.25,
          duration: 0.05,
          gain: 0.06,
          panX,
          addTransient: true,
        });
        break;
      }

      case 'matchComplete': {
        [523.25, 659.25, 783.99].forEach((f, i) => {
          this.scheduleTone({ freq: f, delay: i * 0.045, duration: 0.14, gain: 0.12 });
        });
        this.scheduleTone({
          freq: 1046.5,
          delay: 0.15,
          duration: 0.24,
          gain: 0.18,
          addSparkle: true,
        });
        break;
      }

      case 'notification': {
        // Launchpad 3-note signature jingle: E5 -> G5 -> C6
        [659.25, 783.99, 1046.5].forEach((f, i) => {
          this.scheduleTone({
            freq: f,
            delay: i * 0.09,
            duration: 0.22,
            gain: 0.14,
            addSparkle: i === 2,
          });
        });
        break;
      }

      case 'success':
      case 'register': {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.scheduleTone({
            freq: f,
            delay: i * 0.07,
            duration: 0.24,
            gain: 0.17,
            addSparkle: true,
          });
        });
        // Shimmering chord tail
        [523.25, 659.25, 783.99, 1318.51].forEach((f) => {
          this.scheduleTone({ freq: f, delay: 0.3, duration: 0.55, gain: 0.1, addSparkle: true });
        });
        this.triggerHaptic([15, 35, 25]);
        break;
      }

      case 'levelUp':
      case 'badge': {
        // Triumphant 5-note fanfare + bass punch + crackle
        this.scheduleTone({ freq: 130.81, endFreq: 65.41, duration: 0.24, gain: 0.24, wave: 'sine' });
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.scheduleTone({
            freq: f,
            delay: i * 0.08,
            duration: i === 4 ? 0.45 : 0.18,
            gain: 0.17,
            addSparkle: true,
          });
        });
        this.scheduleNoiseSweep({ startHz: 2200, endHz: 5200, duration: 0.22, gain: 0.05, delay: 0.32 });
        this.triggerHaptic([20, 40, 30]);
        break;
      }

      case 'streak3': {
        [523.25, 659.25, 783.99].forEach((f, i) =>
          this.scheduleTone({ freq: f, delay: i * 0.08, duration: 0.24, gain: 0.16, addSparkle: true })
        );
        break;
      }

      case 'streak7': {
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) =>
          this.scheduleTone({ freq: f, delay: i * 0.075, duration: 0.28, gain: 0.17, addSparkle: true })
        );
        break;
      }

      case 'streak30': {
        this.scheduleTone({ freq: 130.81, duration: 0.45, gain: 0.24, wave: 'triangle' });
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) =>
          this.scheduleTone({ freq: f, delay: i * 0.07, duration: 0.42, gain: 0.18, addSparkle: true })
        );
        this.scheduleNoiseSweep({ startHz: 1800, endHz: 6000, duration: 0.35, gain: 0.06, delay: 0.35 });
        break;
      }

      case 'error': {
        this.scheduleTone({
          freq: 196,
          endFreq: 130.81,
          duration: 0.18,
          gain: 0.16,
          wave: 'triangle',
          filterHz: 900,
        });
        this.triggerHaptic([30, 30, 30]);
        break;
      }

      case 'warning': {
        this.scheduleTone({ freq: 440, duration: 0.11, gain: 0.12 });
        this.scheduleTone({ freq: 440, delay: 0.14, duration: 0.11, gain: 0.12 });
        break;
      }

      case 'rocketLaunch':
      case 'launch': {
        // Countdown beeps (3, 2, 1) + engine rumble + huge whoosh + sparkle shower
        [523.25, 659.25, 783.99].forEach((f, i) => {
          this.scheduleTone({ freq: f, delay: i * 0.72, duration: 0.18, gain: 0.18, addSparkle: true });
        });
        // Engine build-up noise
        this.scheduleNoiseSweep({ startHz: 110, endHz: 2400, duration: 1.5, gain: 0.18, delay: 1.9 });
        this.scheduleTone({
          freq: 65.41,
          endFreq: 196,
          delay: 2.0,
          duration: 1.2,
          gain: 0.24,
          wave: 'sawtooth',
          filterHz: 650,
        });
        // Celebratory sparkle shower
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
          this.scheduleTone({
            freq: f,
            delay: 2.6 + i * 0.075,
            duration: 0.42,
            gain: 0.16,
            addSparkle: true,
          });
        });
        this.triggerHaptic([30, 50, 30, 50, 90]);
        break;
      }

      case 'intro': {
        this.scheduleNoiseSweep({ startHz: 240, endHz: 1900, duration: 0.45, gain: 0.07 });
        [261.63, 392.0, 523.25, 659.25].forEach((f, i) => {
          this.scheduleTone({
            freq: f,
            delay: 0.16 + i * 0.04,
            duration: 0.55,
            gain: 0.1,
            addSparkle: i >= 2,
          });
        });
        break;
      }

      case 'pullRefresh': {
        this.scheduleTone({ freq: 392.0, endFreq: 783.99, duration: 0.16, gain: 0.14, addSparkle: true });
        break;
      }

      case 'modalOpen': {
        this.scheduleNoiseSweep({ startHz: 320, endHz: 1200, duration: 0.14, gain: 0.045 });
        this.scheduleTone({ freq: 392, endFreq: 523.25, duration: 0.14, gain: 0.1 });
        break;
      }

      case 'modalClose': {
        this.scheduleNoiseSweep({ startHz: 1100, endHz: 280, duration: 0.12, gain: 0.04 });
        this.scheduleTone({ freq: 392, endFreq: 261.63, duration: 0.12, gain: 0.09 });
        break;
      }

      case 'delete': {
        this.scheduleNoiseSweep({ startHz: 1500, endHz: 320, duration: 0.14, gain: 0.08 });
        this.scheduleTone({ freq: 329.63, endFreq: 164.81, duration: 0.14, gain: 0.12 });
        break;
      }

      case 'keystroke': {
        const f = PENTATONIC_HZ[5 + (Math.floor(Math.random() * 5))];
        this.scheduleTone({
          freq: f,
          duration: 0.045,
          gain: 0.045,
          panX,
          addTransient: true,
        });
        break;
      }

      case 'cardOpen': {
        this.scheduleNoiseSweep({ startHz: 320, endHz: 1300, duration: 0.14, gain: 0.045, panX });
        this.scheduleTone({ freq: 392, endFreq: 523.25, duration: 0.15, gain: 0.1, panX, addSparkle: true });
        break;
      }

      case 'tabSwitch': {
        this.scheduleTone({ freq: 523.25, duration: 0.075, gain: 0.08, panX, addTransient: true });
        break;
      }

      case 'messageSend': {
        this.scheduleTone({ freq: 523.25, endFreq: 783.99, duration: 0.14, gain: 0.12, panX, addSparkle: true });
        break;
      }

      case 'streak': {
        [523.25, 659.25, 783.99].forEach((f, i) =>
          this.scheduleTone({ freq: f, delay: i * 0.08, duration: 0.24, gain: 0.16, addSparkle: true })
        );
        break;
      }

      case 'themeSwitch': {
        this.scheduleNoiseSweep({ startHz: 300, endHz: 1700, duration: 0.22, gain: 0.06, panX });
        this.scheduleTone({ freq: 392, endFreq: 783.99, duration: 0.24, gain: 0.11, panX, addSparkle: true });
        break;
      }

      case 'golden': {
        this.playGoldenSparkle(opts);
        break;
      }
    }
  }

  private playGoldenSparkle(opts?: PlayOptions) {
    [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this.scheduleTone({
        freq: f,
        delay: i * 0.05,
        duration: 0.28,
        gain: 0.15,
        panX: opts?.x,
        addSparkle: true,
      });
    });
    if (typeof opts?.x === 'number' && typeof opts?.y === 'number') {
      this.emitCombo({ count: Math.max(2, this.comboCount), x: opts.x, y: opts.y, golden: true });
    }
  }

  startAmbientLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || this.ambientTimer !== null) return;
    if (!this.settings.ambientMusic || this.settings.muted || this.settings.pack === 'silent') return;

    const now = ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(this.settings.ambientVolume * 0.35, now, 0.45);

    // Subtle warm vinyl floor texture
    if (this.noiseBuffer && !this.ambientVinylSource) {
      const vinyl = ctx.createBufferSource();
      vinyl.buffer = this.noiseBuffer;
      vinyl.loop = true;
      const vFilter = ctx.createBiquadFilter();
      vFilter.type = 'bandpass';
      vFilter.frequency.value = 950;
      const vGain = ctx.createGain();
      vGain.gain.value = 0.015;
      vinyl.connect(vFilter);
      vFilter.connect(vGain);
      vGain.connect(this.ambientGain);
      vinyl.start();
      this.ambientVinylSource = vinyl;
    }

    // Space-lofi chord progression in C major pentatonic (Cmaj9, Am9, Fmaj7, G6)
    const chords = [
      [261.63, 329.63, 392.0, 587.33],
      [220.0, 261.63, 329.63, 493.88],
      [174.61, 261.63, 329.63, 440.0],
      [196.0, 293.66, 392.0, 440.0],
    ];

    const playChordCycle = () => {
      if (!this.ctx || !this.ambientGain || !this.settings.ambientMusic || this.settings.muted) return;
      const chord = chords[this.ambientChordIdx % chords.length];
      this.ambientChordIdx++;
      const t0 = this.ctx.currentTime;

      chord.forEach((baseHz, i) => {
        if (!this.ctx || !this.ambientGain) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.value = this.semitoneShift(baseHz, this.settings.keyShift || 0);

        filter.type = 'lowpass';
        filter.frequency.value = 900 * this.getTimeOfDayMultiplier();

        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.11, t0 + 0.8);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.6);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.ambientGain);

        osc.start(t0);
        osc.stop(t0 + 3.7);
      });

      // Soft arpeggio sparkle over the chord
      [0, 1, 2].forEach((step) => {
        if (!this.ctx || !this.ambientGain) return;
        const spark = this.ctx.createOscillator();
        const sEnv = this.ctx.createGain();
        const noteHz = chord[(step + 1) % chord.length] * 2;
        const st = t0 + 0.7 + step * 0.65;
        spark.type = 'sine';
        spark.frequency.value = this.semitoneShift(noteHz, this.settings.keyShift || 0);
        sEnv.gain.setValueAtTime(0.0001, st);
        sEnv.gain.linearRampToValueAtTime(0.035, st + 0.04);
        sEnv.gain.exponentialRampToValueAtTime(0.0001, st + 0.7);
        spark.connect(sEnv);
        sEnv.connect(this.ambientGain);
        spark.start(st);
        spark.stop(st + 0.75);
      });
    };

    playChordCycle();
    this.ambientTimer = window.setInterval(playChordCycle, 3400);
  }

  stopAmbientLoop(immediate = false): void {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ambientVinylSource) {
      try {
        this.ambientVinylSource.stop();
      } catch {
        // Ignore
      }
      this.ambientVinylSource = null;
    }
    if (this.ctx && this.ambientGain) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(0, now, immediate ? 0.02 : 0.25);
    }
  }
}

export const soundManager = SoundManager.getInstance();
