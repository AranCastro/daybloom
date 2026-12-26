/**
 * App lock: a 4-digit PIN, with fingerprint or face unlock where the phone supports it.
 * Kept in its own storage key, outside the app state, so it is never written into a backup
 * file and a restored backup cannot change the PIN. On the phone the record lives in
 * expo-secure-store (encrypted with a keystore key, and left out of Android auto-backup);
 * on the web it stays in the kv store. Only a slow salted hash of the PIN is kept.
 */
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as ScreenCapture from 'expo-screen-capture';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform, AppState as RNAppState } from 'react-native';

import { readItem, removeItem, writeItem } from '@/lib/kv';
import { isDreaming } from '@/lib/standby';

const KEY = 'daybloom.lock.v1';
const ATTEMPTS_KEY = 'daybloom.lock-attempts.v1';
/** When the lock was last turned on, changed or turned off here (for device sync; not secret). */
const CHANGED_KEY = 'daybloom.lock-changed.v1';
export const PIN_LENGTH = 4;
/** Wrong PINs allowed before a wait. */
const MAX_TRIES = 5;
/** Each wait in a row is longer: 30 s, 1 min, 5 min, 15 min, then an hour each time. */
const WAITS_MS = [30_000, 60_000, 300_000, 900_000, 3_600_000];
/**
 * Hash strength: rounds of SHA-256 over a 16 KB block (1024 × 16 KB = 16 MB hashed per try,
 * about 0.1 s on a mid-range phone). Stored with each record, so older records still check out.
 */
const ROUNDS = 1024;
const BLOCK = 16_384;
/** "Immediately" still lets you glance at another app for a moment. */
const GRACE_MS = 5_000;
/** How long a picker, share sheet or call may keep the app in the background without locking. */
const EXPECT_MS = 120_000;

export type LockAfter = 0 | 60 | 300;
export const LOCK_AFTER: { value: LockAfter; label: string }[] = [
  { value: 0, label: 'Immediately' },
  { value: 60, label: 'After 1 min' },
  { value: 300, label: 'After 5 min' },
];

/** `rounds` is missing on records from before 2.4 (a single SHA-256). */
type Saved = { hash: string; salt: string; biometric: boolean; after: LockAfter; rounds?: number };
type Attempts = { tries: number; strikes: number; waitUntil: number };
const NO_ATTEMPTS: Attempts = { tries: 0, strikes: 0, waitUntil: 0 };

/** Secure store on the phone, kv on the web (secure-store has no web version). */
const secure = Platform.OS !== 'web';

/** The lock record could not be read: stay locked (only "Forgot PIN" helps) rather than open. */
let unreadable = false;

function readSecure(key: string): string | null {
  if (!secure) return readItem(key);
  try {
    return SecureStore.getItem(key) || null;
  } catch {
    if (key === KEY) unreadable = true;
    return null;
  }
}

/** Returns false if the keystore refused the write. */
function writeSecure(key: string, value: string | null): boolean {
  if (!secure) {
    if (value === null) removeItem(key);
    else writeItem(key, value);
    return true;
  }
  try {
    // There is no synchronous delete: blank it now, then remove it.
    SecureStore.setItem(key, value ?? '');
    if (value === null) void SecureStore.deleteItemAsync(key).catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

function load(): Saved | null {
  unreadable = false;
  let raw = readSecure(KEY);
  if (unreadable) return null;
  if (!raw && secure) {
    // Before 2.4 the record was in the kv store (and so in Android auto-backup): move it once.
    // If the keystore refuses, it stays where it is and keeps working.
    raw = readItem(KEY);
    if (raw && writeSecure(KEY, raw)) removeItem(KEY);
  }
  try {
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function loadAttempts(): Attempts {
  try {
    const raw = readSecure(ATTEMPTS_KEY);
    return raw ? { ...NO_ATTEMPTS, ...(JSON.parse(raw) as Partial<Attempts>) } : NO_ATTEMPTS;
  } catch {
    return NO_ATTEMPTS;
  }
}

let saved = load();
let locked = !!saved;
/** While away from the app with the lock on: an opaque cover, so nothing shows before the lock decides. */
let covered = false;
/** When expectReturn was last called; the trip out must start soon after it to count. */
let expectAt = 0;
/** Wrong tries survive a force-stop, so the wait cannot be skipped by restarting the app. */
let attempts = loadAttempts();
let backgroundAt: number | null = null;
/** Locked on the way out with "Immediately"; lifted again if back within the grace time. */
let lockedOnLeave = false;
let expectUntil = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function setAttempts(next: Attempts) {
  attempts = next;
  writeSecure(ATTEMPTS_KEY, next.tries || next.strikes || next.waitUntil ? JSON.stringify(next) : null);
}

/** Returns false if the keystore refused the change (the lock is then as it was before). */
function persist(next: Saved | null): boolean {
  const wasOn = !!saved;
  if (!writeSecure(KEY, next ? JSON.stringify(next) : null)) return false;
  saved = next;
  if (!next) unreadable = false;
  try {
    writeItem(CHANGED_KEY, String(Date.now()));
  } catch {
    // Sync then simply keeps the other phones' lock.
  }
  // A record left in kv by a refused migration must not come back later.
  if (secure && readItem(KEY) !== null) removeItem(KEY);
  if (wasOn !== !!next) shield(!!next);
  emit();
  return true;
}

/**
 * While the lock is on, the app's windows are secure: blank in the recent-apps carousel and in
 * screenshots (Android takes the recents picture before the app hears it is leaving, so locking
 * then is too late). On iOS the app switcher picture is blurred.
 */
function shield(on: boolean) {
  if (Platform.OS === 'web') return;
  const tag = 'daybloom-lock';
  const quietly = (f: () => Promise<void>) => {
    try {
      void f().catch(() => undefined);
    } catch {
      // No screen (a widget update) or no native module: nothing to protect.
    }
  };
  quietly(() => (on ? ScreenCapture.preventScreenCaptureAsync(tag) : ScreenCapture.allowScreenCaptureAsync(tag)));
  if (Platform.OS === 'ios') quietly(() => (on ? ScreenCapture.enableAppSwitcherProtectionAsync() : ScreenCapture.disableAppSwitcherProtectionAsync()));
}

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

/**
 * Salted SHA-256 of the PIN, then `rounds` more rounds, each over a 16 KB block that starts with
 * the previous digest. With only 10,000 PINs a single hash is found at once if the record leaks;
 * this makes each guess cost as much as a real unlock.
 */
async function hashPin(pin: string, salt: string, rounds: number): Promise<string> {
  const first = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
  if (!rounds) return first;
  const block = new Uint8Array(BLOCK);
  for (let i = 0; i < BLOCK; i++) block[i] = (salt.charCodeAt(i % salt.length) + i) & 255;
  let h = Uint8Array.from(first.match(/../g) ?? [], (x) => parseInt(x, 16));
  for (let r = 0; r < rounds; r++) {
    block.set(h, 0);
    h = new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, block));
  }
  return toHex(h);
}

/** The PIN check a synced copy carries, so another phone can ask for the PIN before taking the data (lib/device-sync). */
export type SyncLock = { hash: string; salt: string; rounds: number };

/** This phone's lock for the sync file, and when it last changed (0: never set here). */
export function lockForSync(): { lock: SyncLock | null; at: number } {
  let at = 0;
  try {
    at = Number(readItem(CHANGED_KEY)) || 0;
  } catch {
    // Unknown: the other phones' lock wins.
  }
  return { lock: saved ? { hash: saved.hash, salt: saved.salt, rounds: saved.rounds ?? 0 } : null, at };
}

/** Does `pin` match a lock carried by a synced copy? */
export async function pinMatches(lock: SyncLock, pin: string): Promise<boolean> {
  return (await hashPin(pin, lock.salt, lock.rounds)) === lock.hash;
}

/** `covered`: away from the app with the lock on (see LockGate). `unreadable`: the lock record could not be read. */
export type LockInfo = { enabled: boolean; locked: boolean; biometric: boolean; after: LockAfter; covered: boolean; unreadable: boolean };

let snapshot: LockInfo = info();
function info(): LockInfo {
  const on = !!saved || unreadable;
  return { enabled: on, locked: (!!saved && locked) || unreadable, biometric: !!saved?.biometric, after: saved?.after ?? 60, covered: on && covered, unreadable };
}
listeners.add(() => {
  snapshot = info();
});

/** The lock state outside React (background work, tests). */
export function isLocked(): boolean {
  return snapshot.locked;
}

export function useLock(): LockInfo {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => snapshot,
    () => snapshot,
  );
}

async function newRecord(pin: string, from: Saved | null): Promise<Saved> {
  const salt = Crypto.randomUUID();
  return { hash: await hashPin(pin, salt, ROUNDS), salt, biometric: from?.biometric ?? false, after: from?.after ?? 60, rounds: ROUNDS };
}

/** Turns the lock on (or changes the PIN). Returns false if the phone would not store it. */
export async function setPin(pin: string): Promise<boolean> {
  if (!persist(await newRecord(pin, saved))) return false;
  setAttempts(NO_ATTEMPTS);
  locked = false;
  emit();
  return true;
}

export async function checkPin(pin: string): Promise<boolean> {
  if (unreadable) {
    // Try the keystore again; until it answers, no PIN can be checked.
    saved = load();
    if (unreadable) return false;
  }
  if (!saved) return true;
  const current = saved;
  if ((await hashPin(pin, current.salt, current.rounds ?? 0)) !== current.hash) return false;
  // An older, weaker record is rehashed now that the PIN is known.
  if ((current.rounds ?? 0) < ROUNDS) {
    const next = await newRecord(pin, current);
    if (saved === current) persist(next);
  }
  return true;
}

/** Seconds to wait after too many wrong PINs (0 when free to try). */
export function waitSeconds(now = Date.now()): number {
  return Math.max(0, Math.ceil((attempts.waitUntil - now) / 1000));
}

/** The wait in words, for the lock screen: "30 seconds", "5 minutes", "1 hour". */
export function waitLabel(now = Date.now()): string {
  const s = waitSeconds(now);
  if (s < 60) return `${s} ${s === 1 ? 'second' : 'seconds'}`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `${m} ${m === 1 ? 'minute' : 'minutes'}`;
  const h = Math.ceil(m / 60);
  return `${h} ${h === 1 ? 'hour' : 'hours'}`;
}

/** Tries a PIN on the lock screen. */
export async function unlockWithPin(pin: string): Promise<'ok' | 'wrong' | 'wait'> {
  const r = await limitedTry(() => checkPin(pin));
  if (r === 'ok') {
    locked = false;
    emit();
  }
  return r;
}

/**
 * Runs a PIN check under the lock screen's limit on wrong tries (Settings' "current PIN", and the
 * PIN for a locked copy in Drive), so no PIN entry can be guessed without waits.
 */
export async function limitedTry(check: () => Promise<boolean>): Promise<'ok' | 'wrong' | 'wait'> {
  if (waitSeconds() > 0) return 'wait';
  if (await check()) {
    setAttempts(NO_ATTEMPTS);
    return 'ok';
  }
  const tries = attempts.tries + 1;
  if (tries >= MAX_TRIES) {
    const wait = WAITS_MS[Math.min(attempts.strikes, WAITS_MS.length - 1)];
    setAttempts({ tries: 0, strikes: attempts.strikes + 1, waitUntil: Date.now() + wait });
    return 'wait';
  }
  setAttempts({ ...attempts, tries });
  return 'wrong';
}

export async function biometricAvailable(): Promise<boolean> {
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

export async function unlockWithBiometric(): Promise<boolean> {
  if (!saved?.biometric) return false;
  try {
    // Strong (class 3) biometrics only: a fingerprint, or face unlock that cannot be fooled by a photo.
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Daybloom', cancelLabel: 'Use PIN', disableDeviceFallback: true, biometricsSecurityLevel: 'strong' });
    if (r.success) {
      setAttempts(NO_ATTEMPTS);
      locked = false;
      emit();
    }
    return r.success;
  } catch {
    return false;
  }
}

export function setBiometric(on: boolean) {
  if (saved) persist({ ...saved, biometric: on });
}

export function setLockAfter(after: LockAfter) {
  if (saved) persist({ ...saved, after });
}

/** Locks at once, if the lock is on (leaving the desk clock after the phone stood unattended). */
export function lockNow() {
  if (!saved || locked) return;
  locked = true;
  emit();
}

/** Turns the lock off (after the PIN was confirmed in Settings). */
export function disableLock() {
  locked = false;
  unreadable = false;
  setAttempts(NO_ATTEMPTS);
  if (!persist(null)) {
    // The keystore refused: off for now all the same (after "Forgot PIN" the data is gone anyway).
    saved = null;
    shield(false);
  }
  emit();
}

/**
 * Call just before something that briefly leaves the app and comes back: a contact or file
 * picker, the share sheet, a call or message, a permission dialog. Android reports those as
 * going to the background, so without this "Immediately" would ask for the PIN on every return.
 * Holds for the next return only, and for two minutes at most.
 */
export function expectReturn(now = Date.now()) {
  expectAt = now;
  expectUntil = now + EXPECT_MS;
}

/** A trip out counts as expected only if it starts within this long of expectReturn (the dialog opening). */
const EXPECT_LEAVE_MS = 10_000;
/** Whether the current trip out was expected (decided when the app went to the background). */
let leftExpected = false;

/** What the lock does when the app changes state (exported for tests). */
export function onAppStateChange(s: string, now = Date.now()) {
  if (!saved) return;
  // The screen saver wakes the app's code with nobody there: the time away goes on counting.
  if (s === 'active' && isDreaming()) return;
  if (s === 'background') {
    if (backgroundAt === null) leftExpected = now - expectAt <= EXPECT_LEAVE_MS && now <= expectUntil;
    backgroundAt ??= now;
    covered = true;
    // "Immediately": lock on the way out, unless a picker or share sheet is expected back.
    if (saved.after === 0 && !locked && !leftExpected) {
      locked = true;
      lockedOnLeave = true;
    }
    emit();
  }
  if (s === 'active' && backgroundAt !== null) {
    const away = now - backgroundAt;
    const expected = leftExpected && now <= expectUntil;
    if (lockedOnLeave && away < GRACE_MS) locked = false;
    else if (!expected && away >= Math.max(saved.after * 1000, GRACE_MS)) locked = true;
    backgroundAt = null;
    lockedOnLeave = false;
    leftExpected = false;
    expectUntil = 0;
    covered = false;
    emit();
  }
}

/** Locks when the app returns after being away longer than the chosen time. */
export function startLockWatch(): () => void {
  shield(!!saved || unreadable);
  const sub = RNAppState.addEventListener('change', (s) => {
    // A keystore that could not be read at launch is tried again on each return.
    if (s === 'active' && unreadable) {
      saved = load();
      if (!unreadable) {
        locked = !!saved;
        emit();
      }
    }
    onAppStateChange(s);
  });
  return () => sub.remove();
}
