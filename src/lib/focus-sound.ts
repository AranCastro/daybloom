/**
 * Plays the chosen focus sound on a loop. One player for the whole app: it follows the focus
 * timer (startFocusSoundSync, started in the root layout) and plays short previews in the Focus tab.
 * On Android it keeps playing with the screen off, with a media notification to stop it.
 * The desk clock plays the same sounds to fall asleep to, for a set time (playForSleep).
 */
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { SoundId, soundOf } from '@/lib/sounds';
import type { AppState } from '@/lib/store';

const FILES: Record<SoundId, number> = {
  'white-noise': require('../../assets/sounds/white-noise.mp3'),
  rain: require('../../assets/sounds/rain.mp3'),
  fire: require('../../assets/sounds/fire.mp3'),
  wind: require('../../assets/sounds/wind.mp3'),
  thunderstorm: require('../../assets/sounds/thunderstorm.mp3'),
  birds: require('../../assets/sounds/birds.mp3'),
  gamma: require('../../assets/sounds/gamma.mp3'),
  tanpura: require('../../assets/sounds/tanpura.mp3'),
  'raga-bhairav': require('../../assets/sounds/raga-bhairav.mp3'),
  'raga-yaman': require('../../assets/sounds/raga-yaman.mp3'),
};

let player: AudioPlayer | null = null;
let playing: SoundId | null = null;
/**
 * When the session sound must stop. JS timers pause while the app is in the background, but the
 * player's status updates keep arriving (about once a second), so they stop the sound on time.
 */
let sessionEnd: number | null = null;

/** The sound playing on the desk clock, when it ends and how loud it is; it fades over the last minute. */
export type SleepSound = { id: SoundId; until: number; volume: number };
let sleep: SleepSound | null = null;
const sleepers = new Set<() => void>();
function setSleep(next: SleepSound | null) {
  if (next === sleep) return;
  sleep = next;
  sleepers.forEach((l) => l());
}
/** Forgets the sleep sound and its end, but not the end of a focus session that has just taken over. */
function endSleep() {
  if (sleep && sessionEnd === sleep.until) sessionEnd = null;
  setSleep(null);
}
const FADE_MS = 60_000;
/** Volume for the time left: full until the last minute, then down to nothing. */
export const sleepVolume = (x: SleepSound, now: number) => x.volume * Math.max(0, Math.min(1, (x.until - now) / FADE_MS));

function onStatus() {
  if (sleep && player) player.volume = sleepVolume(sleep, Date.now());
  if (sessionEnd !== null && Date.now() >= sessionEnd) {
    sessionEnd = null;
    stopSound();
  }
}
let previewTimer: ReturnType<typeof setTimeout> | undefined;
let modeSet: Promise<void> | null = null;

/** Sets the background audio mode once; a failure is forgotten so the next sound tries again. */
async function ensureMode() {
  modeSet ??= setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {
    modeSet = null;
  });
  await modeSet;
}

/** Starts (or switches to) a sound on a loop. `session` shows the media notification for background play. */
export async function playSound(id: SoundId, volume: number, session = true) {
  endSleep();
  await play(id, volume, session ? 'focus' : null);
}

/** Plays a sound for `minutes`, then fades it out, with the screen on or off. Not while a focus sound plays. */
export async function playForSleep(id: SoundId, volume: number, minutes: number) {
  const until = Date.now() + minutes * 60_000;
  sessionEnd = until;
  setSleep({ id, until, volume });
  await play(id, volume, 'sleep');
}

export function useSleepSound(): SleepSound | null {
  return useSyncExternalStore(
    (cb) => {
      sleepers.add(cb);
      return () => sleepers.delete(cb);
    },
    () => sleep,
    () => sleep,
  );
}

async function play(id: SoundId, volume: number, label: 'focus' | 'sleep' | null) {
  clearTimeout(previewTimer);
  previewTimer = undefined;
  await ensureMode();
  if (!player) {
    player = createAudioPlayer(FILES[id], { updateInterval: 1000 });
    player.addListener('playbackStatusUpdate', onStatus);
  } else if (playing !== id) player.replace(FILES[id]);
  player.loop = true;
  player.volume = volume;
  player.play();
  playing = id;
  if (label && Platform.OS !== 'web') {
    try {
      player.setActiveForLockScreen(true, { title: soundOf(id)?.label ?? 'Focus sound', artist: `Daybloom · ${label}` });
    } catch {
      // Lock screen controls are optional.
    }
  }
}

/** Plays a sound for a few seconds so the user can hear it before choosing. */
export async function previewSound(id: SoundId, volume: number, seconds = 8) {
  await playSound(id, volume, false);
  previewTimer = setTimeout(() => stopSound(), seconds * 1000);
}

export function stopSound() {
  clearTimeout(previewTimer);
  previewTimer = undefined;
  endSleep();
  if (!player) return;
  player.pause();
  if (Platform.OS !== 'web') {
    try {
      player.clearLockScreenControls();
    } catch {
      // Nothing to clear.
    }
  }
  playing = null;
}

export function setSoundVolume(volume: number) {
  if (player) player.volume = volume;
}

/**
 * Keeps the sound in step with the focus timer: plays while a focus session runs (not during
 * breaks or pauses) and stops when it ends. Returns a stop function.
 */
export function startFocusSoundSync(getState: () => AppState, subscribe: (l: () => void) => () => void): () => void {
  let key: string | null = null;
  let endTimer: ReturnType<typeof setTimeout> | undefined;
  const check = () => {
    const s = getState();
    const a = s.focus.active;
    const running = !!a && a.kind === 'focus' && a.endAt !== null && a.endAt > Date.now();
    const sound = soundOf(s.settings.focusSound);
    const next = running && sound ? `${sound.id}:${a!.endAt}` : null;
    if (next !== key) {
      key = next;
      clearTimeout(endTimer);
      sessionEnd = next ? a!.endAt : null;
      if (next && sound) {
        void playSound(sound.id, s.settings.focusVolume);
        endTimer = setTimeout(check, Math.max(0, a!.endAt! - Date.now()) + 50);
      } else if (playing && !previewTimer) {
        // Stop the session sound; a preview (started while idle) finishes on its own.
        stopSound();
      }
    }
    if (key) setSoundVolume(s.settings.focusVolume);
  };
  check();
  const unsubscribe = subscribe(check);
  return () => {
    clearTimeout(endTimer);
    unsubscribe();
  };
}
