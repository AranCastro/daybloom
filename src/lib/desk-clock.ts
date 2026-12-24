/** The desk clock's sums: what each face shows for a moment in time. No React here, so it can be tested. */
import type { Task } from '@/lib/store';
import { clockText, toMinutes } from '@/lib/routines';

/** "10:24" (or "22:24"), without a leading zero on a 12-hour clock. */
export function clockDigits(d: Date, h24: boolean): string {
  const h = d.getHours();
  const shown = h24 ? String(h).padStart(2, '0') : String(h % 12 === 0 ? 12 : h % 12);
  return `${shown}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** The time as a screen reader should say it. */
export function spokenTime(d: Date, h24: boolean): string {
  return h24 ? clockDigits(d, true) : `${clockDigits(d, false)} ${d.getHours() < 12 ? 'am' : 'pm'}`;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const weekdayName = (d: Date) => DAYS[d.getDay()];
export const monthName = (d: Date) => MONTHS[d.getMonth()];
/** "Thursday 24 December" */
export const longDate = (d: Date) => `${weekdayName(d)} ${d.getDate()} ${monthName(d)}`;

/** Petals open on the hour flower: one for each hour, all twelve at 12. */
export function petalsAt(d: Date): number {
  return d.getHours() % 12 === 0 ? 12 : d.getHours() % 12;
}

/** Night runs from 10 pm to 6 am. */
export function isNight(d: Date): boolean {
  return d.getHours() >= 22 || d.getHours() < 6;
}

const DRIFT: readonly (readonly [number, number])[] = [
  [0, 0], [3, 1], [5, 3], [3, 5], [0, 4], [-3, 5], [-5, 3], [-3, 1], [0, -2], [3, -4], [5, -2], [0, -5], [-5, -2], [-3, -4],
];
/** A few pixels of drift each minute, so a face left on for hours does not mark an OLED screen. */
export function driftAt(d: Date): { x: number; y: number } {
  const [x, y] = DRIFT[(d.getHours() * 60 + d.getMinutes()) % DRIFT.length];
  return { x, y };
}

/**
 * Where the sun (6 am to 6 pm) or moon (6 pm to 6 am) stands on its arc:
 * `x` from 0 at rising to 1 at setting, `y` from 0 at the horizon to 1 overhead.
 */
export function skyOrb(d: Date): { body: 'sun' | 'moon'; x: number; y: number } {
  const h = d.getHours() + d.getMinutes() / 60;
  const day = h >= 6 && h < 18;
  const x = (day ? h - 6 : (h + 6) % 24) / 12;
  return { body: day ? 'sun' : 'moon', x, y: Math.sin(Math.PI * x) };
}

const SKIES: readonly (readonly [number, readonly [number, number, number], readonly [number, number, number]])[] = [
  [0, [6, 9, 28], [27, 34, 74]],
  [4.5, [14, 18, 48], [58, 52, 104]],
  [6, [62, 72, 138], [240, 150, 112]],
  [8, [44, 122, 190], [168, 212, 232]],
  [12, [28, 112, 190], [140, 204, 236]],
  [16, [42, 112, 180], [186, 208, 214]],
  [18, [72, 58, 124], [240, 126, 84]],
  [19.5, [26, 26, 72], [104, 66, 120]],
  [21, [8, 11, 34], [32, 38, 82]],
  [24, [6, 9, 28], [27, 34, 74]],
];
/** Sky colours, top and horizon, blended through the day. */
export function skyColors(d: Date): [string, string] {
  const h = d.getHours() + d.getMinutes() / 60;
  const i = SKIES.findIndex(([at], n) => h >= at && h < SKIES[n + 1][0]);
  const [a, topA, lowA] = SKIES[i];
  const [b, topB, lowB] = SKIES[i + 1];
  const t = (h - a) / (b - a);
  const mix = (p: readonly number[], q: readonly number[]) => `rgb(${p.map((v, k) => Math.round(v + (q[k] - v) * t)).join(',')})`;
  return [mix(topA, topB), mix(lowA, lowB)];
}

type Pickable = Pick<Task, 'id' | 'title' | 'quadrant' | 'due' | 'done' | 'at' | 'order' | 'createdAt'>;

/** Open tasks that ask for today: due today or late, or in Do first. Timed ones first, then late, then the rest. */
export function deskTasks<T extends Pickable>(tasks: T[], today: string): T[] {
  const rank = (x: T) => (x.at && x.due === today ? toMinutes(x.at) : 5000 + (x.due && x.due < today ? 0 : x.due ? 1 : 2));
  return tasks
    .filter((x) => !x.done && (x.due ? x.due <= today : x.quadrant === 1))
    .sort((a, b) => rank(a) - rank(b) || a.quadrant - b.quadrant || a.createdAt - b.createdAt);
}

/** One line under the clock: the next timed task of today, or how much is left. */
export function nextLine(tasks: Pickable[], today: string, now: Date): string | null {
  const list = deskTasks(tasks, today);
  if (!list.length) return null;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const next = list.find((x) => x.at && x.due === today && toMinutes(x.at) >= minutes);
  if (next?.at) return `${next.title} at ${clockText(next.at)}`;
  return list.length === 1 ? `1 task left: ${list[0].title}` : `${list.length} tasks left today`;
}

/** Off the charger with no timer running, the screen is kept on for this long, then the phone may sleep. */
export const BATTERY_AWAKE_MS = 10 * 60_000;
