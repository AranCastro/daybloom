/**
 * The desk clock's timer for talks, class breaks and anything else that needs a clock on show.
 * Kept apart from the focus timer: it grows no flower, and it goes on counting past the end.
 * It survives leaving the clock, and closing the app.
 */
import { useSyncExternalStore } from 'react';

import { readItem, writeItem } from '@/lib/kv';

export const TALK_MODES = ['talk', 'break', 'watch'] as const;
export type TalkMode = (typeof TALK_MODES)[number];
export const TALK_MINUTES: Record<TalkMode, readonly number[]> = { talk: [5, 10, 15, 20, 30, 45, 60], break: [5, 10, 15, 30, 45, 60], watch: [] };
/** `since` is when it was last set going (null while paused); `spent` is what had run before that. Times in ms. */
export type Talk = { mode: TalkMode; total: number; since: number | null; spent: number };

const KEY = 'daybloom.talk.v1';
const MAX_MIN = 600;

export function cleanTalk(v: unknown): Talk | null {
  if (typeof v !== 'object' || v === null) return null;
  const x = v as Record<string, unknown>;
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  if (!TALK_MODES.includes(x.mode as TalkMode) || !num(x.total) || !num(x.spent) || !(x.since === null || num(x.since))) return null;
  return { mode: x.mode as TalkMode, total: Math.min(x.total, MAX_MIN * 60_000), since: x.since as number | null, spent: x.spent };
}

function load(): Talk | null {
  try {
    const raw = readItem(KEY);
    return raw ? cleanTalk(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

let talk = load();
const listeners = new Set<() => void>();
function set(next: Talk | null) {
  talk = next;
  try {
    writeItem(KEY, JSON.stringify(next));
  } catch {
    // Full disk: it still runs, and is only forgotten if the app closes.
  }
  listeners.forEach((l) => l());
}

export const getTalk = () => talk;
export function useTalk(): Talk | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getTalk,
    getTalk,
  );
}

export const elapsed = (x: Talk, now: number) => Math.max(0, x.spent + (x.since === null ? 0 : now - x.since));
/** Time left; below 0 once it has run over. */
export const timeLeft = (x: Talk, now: number) => x.total - elapsed(x, now);

export function startTalk(mode: TalkMode, minutes = 0, now = Date.now()) {
  set({ mode, total: minutes * 60_000, since: now, spent: 0 });
}
export function pauseTalk(now = Date.now()) {
  if (talk && talk.since !== null) set({ ...talk, spent: elapsed(talk, now), since: null });
}
export function resumeTalk(now = Date.now()) {
  if (talk && talk.since === null) set({ ...talk, since: now });
}
export function addMinutes(n: number) {
  if (talk && talk.mode !== 'watch') set({ ...talk, total: Math.min(MAX_MIN * 60_000, Math.max(60_000, talk.total + n * 60_000)) });
}
export const endTalk = () => set(null);

/** When a talk nears its end: the last fifth, but never more than five minutes. */
export const soonAt = (total: number) => Math.min(5 * 60_000, total / 5);
export const LAST_MS = 60_000;
export type Tone = 'go' | 'soon' | 'last' | 'over';
/** The colour the room sees: calm, then wrapping up, then the last minute, then over time. Breaks stay calm to the end. */
export function toneOf(x: Talk, now: number): Tone {
  if (x.mode === 'watch') return 'go';
  const left = timeLeft(x, now);
  if (left <= 0) return 'over';
  if (x.mode === 'break') return 'go';
  if (left <= Math.min(LAST_MS, soonAt(x.total))) return 'last';
  return left <= soonAt(x.total) ? 'soon' : 'go';
}

/** "4:05", "1:02:10" */
export function countText(ms: number): string {
  const s = Math.floor(Math.max(0, ms) / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}
/** What the big numerals show: time left rounded up, time over or run rounded down. */
export function talkText(x: Talk, now: number): string {
  if (x.mode === 'watch') return countText(elapsed(x, now));
  const left = timeLeft(x, now);
  return countText(left > 0 ? Math.ceil(left / 1000) * 1000 : -left);
}
