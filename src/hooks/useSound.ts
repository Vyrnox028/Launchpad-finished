import { useCallback, useEffect } from 'react';
import { PlayOptions, SoundName, soundManager } from '../audio/SoundManager';
import { useSettings } from '../context/SettingsContext';
import { SoundPackId } from '../types/launchpad';

export function useSound() {
  const { settings, updateSound } = useSettings();

  // Keep SoundManager synced whenever sound settings update
  useEffect(() => {
    soundManager.updateSettings(settings.sound);
  }, [settings.sound]);

  // Lazy unlock AudioContext on first user interaction
  useEffect(() => {
    const unlockOnce = () => {
      soundManager.unlock();
      if (settings.sound.ambientMusic && !settings.sound.muted) {
        soundManager.startAmbientLoop();
      }
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, [settings.sound.ambientMusic, settings.sound.muted]);

  const play = useCallback((name: SoundName, opts?: PlayOptions) => {
    soundManager.play(name, opts);
  }, []);

  const combo = useCallback((opts?: PlayOptions) => {
    return soundManager.combo(opts);
  }, []);

  const playNote = useCallback((index: number, panX?: number) => {
    soundManager.playNoteIndex(index, panX);
  }, []);

  const setPack = useCallback(
    (pack: SoundPackId) => {
      updateSound({ pack });
      soundManager.setPack(pack);
    },
    [updateSound]
  );

  const toggleMute = useCallback(() => {
    updateSound({ muted: !settings.sound.muted });
  }, [settings.sound.muted, updateSound]);

  return {
    play,
    combo,
    playNote,
    setPack,
    toggleMute,
    muted: settings.sound.muted,
    pack: settings.sound.pack,
    volume: settings.sound.masterVolume,
  };
}
