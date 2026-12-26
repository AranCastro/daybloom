/** Days left to the dates that matter: ones added on the desk clock, and open tasks due later. */
import { daysBetween } from '@/lib/dates';
import type { Task } from '@/lib/store';

export type DeskDate = { id: string; title: string; day: string; /** The day it was added, for the bar. */ from: string };
export const MAX_DATES = 12;

export function cleanDates(v: unknown): DeskDate[] {
  const day = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
  const seen = new Set<string>();
  return (Array.isArray(v) ? v : [])
    .flatMap((x): DeskDate[] => {
      if (typeof x !== 'object' || x === null) return [];
      const { id, title, day: on, from } = x as Record<string, unknown>;
      if (typeof id !== 'string' || !id || seen.has(id) || typeof title !== 'string' || !title.trim() || !day(on)) return [];
      seen.add(id);
      return [{ id, title: title.trim().slice(0, 80), day: on, from: day(from) ? from : on }];
    })
    .slice(0, MAX_DATES);
}

export type Countdown = { id: string; title: string; day: string; left: number; /** Share of the wait that is over, if known. */ gone: number | null; task: boolean };
/** Nearest first. A date stays through its own day; tasks count from tomorrow, as today's are on the Today face. */
export function countdowns(dates: DeskDate[], tasks: Pick<Task, 'id' | 'title' | 'due' | 'done'>[], today: string): Countdown[] {
  const own = dates.map((x): Countdown => {
    const left = daysBetween(today, x.day);
    const span = daysBetween(x.from, x.day);
    return { id: x.id, title: x.title, day: x.day, left, gone: span > 0 ? Math.min(1, Math.max(0, 1 - left / span)) : null, task: false };
  });
  const due = tasks.filter((x) => !x.done && x.due && x.due > today).map((x): Countdown => ({ id: x.id, title: x.title, day: x.due!, left: daysBetween(today, x.due!), gone: null, task: true }));
  return [...own.filter((x) => x.left >= 0), ...due].sort((a, b) => a.left - b.left || Number(a.task) - Number(b.task));
}
