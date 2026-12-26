/**
 * Routine tasks: a task that comes back on its own (every day, on chosen weekdays, or every few
 * days), up to three times a day. The routine itself is a template; on each day it is due the store
 * keeps exactly one task of it in its quadrant (see ensureRoutines in store.ts): the one for the
 * current time of day. When the next time arrives, that task replaces the earlier one, so a routine
 * never shows more than once. Ticking, flowers, widgets and the energy filter work as for any task.
 * Pure helpers only: no store or notification imports, so both can use this file.
 */
import { addDays, daysBetween, dayKey, fromKey } from '@/lib/dates';
import type { Quadrant, Task } from '@/lib/store';

export type RepeatKind = 'daily' | 'weekly' | 'interval';

export type Routine = {
  id: string;
  title: string;
  quadrant: Quadrant;
  effort?: Task['effort'];
  kind: RepeatKind;
  /** Weekly: the weekdays it is due (0 Sunday … 6 Saturday). */
  weekdays?: number[];
  /** Every few days: the gap in days (2–30), counted from `start`. */
  every?: number;
  /** First day (YYYY-MM-DD). */
  start: string;
  /** Times of day, "HH:MM", one to three. One task is added per time. */
  times: string[];
  /** A quiet notification at each time. */
  remind: boolean;
  createdAt: number;
  /** Smaller steps, copied unticked to each new task. */
  steps?: string[];
  /** Its place in the quadrant once arranged by hand, passed on to each new task. */
  order?: number;
  /** Earlier schedules, oldest first, so past days are judged by the schedule that applied then. */
  past?: PastSchedule[];
};

/** How a routine repeated before an edit, and the last day (inclusive) it applied. */
export type PastSchedule = Pick<Routine, 'kind' | 'weekdays' | 'every' | 'start' | 'times'> & { until: string };
export type Schedule = Pick<Routine, 'kind' | 'weekdays' | 'every' | 'start' | 'times'>;

/** Earlier schedules kept per routine; the oldest are dropped first. */
export const MAX_PAST = 24;

/** The schedule a routine followed on a day: an earlier one kept from before an edit, or the current one. */
export function scheduleOn(r: Routine, day: string): Schedule {
  for (const p of r.past ?? []) if (day >= p.start && day <= p.until) return p;
  return r;
}

export const MAX_TIMES = 3;
export const MAX_STEPS = 20;
export const MIN_EVERY = 2;
export const MAX_EVERY = 30;

/** Sensible first times for 1, 2 or 3 times a day. */
export const DEFAULT_TIMES: Record<1 | 2 | 3, string[]> = {
  1: ['08:00'],
  2: ['08:00', '20:00'],
  3: ['08:00', '13:00', '20:00'],
};

export const REPEAT_CHOICES: { id: RepeatKind | 'once'; label: string }[] = [
  { id: 'once', label: 'One time' },
  { id: 'daily', label: 'Every day' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'interval', label: 'Every few days' },
];

export const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Is the routine due on this day? */
export function occursOn(r: Pick<Routine, 'kind' | 'weekdays' | 'every' | 'start'>, day: string): boolean {
  if (day < r.start) return false;
  if (r.kind === 'daily') return true;
  if (r.kind === 'weekly') return !!r.weekdays?.includes(fromKey(day).getDay());
  const every = Math.min(MAX_EVERY, Math.max(MIN_EVERY, r.every ?? MIN_EVERY));
  return daysBetween(r.start, day) % every === 0;
}

/** The next days (from `from`, inclusive, up to `days` ahead) on which the routine is due. */
export function nextDays(r: Routine, from: string, days: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = dayKey(addDays(fromKey(from), i));
    if (occursOn(r, d)) out.push(d);
  }
  return out;
}

/** "HH:MM" → minutes after midnight. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Minutes after midnight → "HH:MM" (wraps around the day). */
export function fromMinutes(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** A valid "HH:MM", or undefined. */
export function cleanTime(v: unknown): string | undefined {
  if (typeof v !== 'string' || !/^\d{2}:\d{2}$/.test(v)) return undefined;
  const [h, m] = v.split(':').map(Number);
  return h <= 23 && m <= 59 ? v : undefined;
}

/** Times sorted, without repeats, at most three. */
export function normaliseTimes(times: string[]): string[] {
  const clean = [...new Set(times.map(cleanTime).filter((t): t is string => !!t))].sort();
  return clean.length ? clean.slice(0, MAX_TIMES) : ['08:00'];
}

/** Steps for the time of a reminder, in minutes; holding the button moves an hour. */
export const STEP = 15;

/** `times` with one moved. It passes over the others: two equal times would become one. */
export function moveTime(times: string[], i: number, by: number): string[] {
  let next = toMinutes(times[i]) + by;
  while (times.some((x, j) => j !== i && x === fromMinutes(next))) next += Math.sign(by) * STEP;
  return times.map((x, j) => (j === i ? fromMinutes(next) : x));
}

/** `n` times a day, keeping the ones already set. */
export function withCount(times: string[], n: 1 | 2 | 3): string[] {
  const more = [...DEFAULT_TIMES[n], ...DEFAULT_TIMES[3], '10:00', '16:00'].filter((x) => !times.includes(x));
  return [...new Set([...times, ...more])].slice(0, n);
}

/** A friendly name for a time: "8:00 am · Morning". */
export function timeLabel(time: string): string {
  const min = toMinutes(time);
  const h = Math.floor(min / 60);
  const part = h < 5 ? 'Night' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : h < 21 ? 'Evening' : 'Night';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'} · ${part}`;
}

/** Short clock text for rows and widgets: "8:00 am". */
export function clockText(time: string): string {
  return timeLabel(time).split(' · ')[0];
}

/** "Every day", "Weekly on Mon, Thu", "Every 3 days", with "· twice a day" when needed. */
export function repeatLabel(r: Pick<Routine, 'kind' | 'weekdays' | 'every' | 'times'>): string {
  const base =
    r.kind === 'daily'
      ? 'Every day'
      : r.kind === 'weekly'
        ? `Weekly on ${(r.weekdays ?? []).slice().sort().map((d) => WEEKDAY_NAMES[d]).join(', ') || '—'}`
        : `Every ${r.every ?? MIN_EVERY} days`;
  const n = r.times.length;
  return n === 1 ? base : `${base} · ${n === 2 ? 'twice' : 'three times'} a day`;
}

/**
 * Which of the day's times is current at `minutes` after midnight: the latest one that has arrived,
 * or the first one before any has.
 */
export function currentSlot(times: string[], minutes: number): number {
  let slot = 0;
  times.forEach((t, i) => {
    if (toMinutes(t) <= minutes) slot = i;
  });
  return slot;
}

/** Slot number meaning "skipped for the rest of the day" in routineMade. */
export const SKIPPED_SLOT = 9;

/** routineMade holds "YYYY-MM-DD#slot": the day and the last slot added (older data: a bare day). */
export function parseMade(v: string | undefined): { day: string; slot: number } | null {
  if (!v) return null;
  const [day, slot] = v.split('#');
  return { day, slot: slot === undefined ? -1 : Number(slot) };
}

type SlotLog = Record<string, Record<string, number[]>>;

/** A time that needs no reminder: ticked or marked Not done (with or without its task), or a skipped day. */
export function answeredIn(s: { routineLog: SlotLog; routineMissed: SlotLog; routineMade: Record<string, string> }) {
  return (routineId: string, day: string, slot: number): boolean => {
    if (s.routineLog[routineId]?.[day]?.includes(slot) || s.routineMissed[routineId]?.[day]?.includes(slot)) return true;
    const made = parseMade(s.routineMade[routineId]);
    return !!made && made.day === day && made.slot === SKIPPED_SLOT;
  };
}

/** Parses a routine task id, "routineId:YYYY-MM-DD:slot". */
export function parseInstanceId(taskId: string): { routineId: string; day: string; slot: number } | null {
  const m = /^(.+):(\d{4}-\d{2}-\d{2}):(\d)$/.exec(taskId);
  return m ? { routineId: m[1], day: m[2], slot: Number(m[3]) } : null;
}

/** The id of the task a routine adds for one day and time slot. Stable, so adding is idempotent. */
export function instanceId(routineId: string, day: string, slot: number): string {
  return `${routineId}:${day}:${slot}`;
}

/** The notification identifier for one routine task (see lib/routine-reminders). */
export const REMINDER_PREFIX = 'routine:';
export function reminderId(taskId: string): string {
  return `${REMINDER_PREFIX}${taskId}`;
}
export function taskIdFromReminder(notificationId: string | undefined): string | null {
  return notificationId?.startsWith(REMINDER_PREFIX) ? notificationId.slice(REMINDER_PREFIX.length) : null;
}
