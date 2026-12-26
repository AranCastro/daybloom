/** The day in three numbers for the "Your day" card on Today: tasks, flowers and focus minutes. */
import { dayKey } from '@/lib/dates';
import { FocusSession, sessionsOn } from '@/lib/focus';
import type { Bloom, Task } from '@/lib/store';

export type DayGlance = { done: number; total: number; minutes: number; blooms: Bloom[] };

/**
 * Tasks of the day: finished today, plus the open ones that ask for today (due today or late, or in
 * Do first), so the ring fills as they are ticked off. `cleared`: finished today and since taken off the list
 * (a routine's earlier time, "Clear completed"). Undated tasks elsewhere are not counted.
 */
export function dayGlance(tasks: Task[], sessions: FocusSession[], garden: Bloom[], today: string, cleared = 0): DayGlance {
  const done = tasks.filter((x) => x.done && x.doneAt && dayKey(new Date(x.doneAt)) === today).length + cleared;
  const open = tasks.filter((x) => !x.done && (x.due ? x.due <= today : x.quadrant === 1)).length;
  return {
    done,
    total: done + open,
    minutes: sessionsOn(sessions, today).reduce((n, s) => n + s.minutes, 0),
    blooms: garden.filter((b) => dayKey(new Date(b.at)) === today),
  };
}

/** Petals of the day's flower, of twelve. */
const PETALS = 12;

/**
 * The day bloom: the flower on Today opens with the check-in, each of the day's tasks and the first focus
 * session, all counting the same. One petal is open from the start, so an early morning is a bud, not a zero.
 */
export function dayBloom(g: Pick<DayGlance, 'done' | 'total' | 'minutes'>, checkedIn: boolean): { petals: number; full: boolean; line: string } {
  const done = g.done + (checkedIn ? 1 : 0) + (g.minutes > 0 ? 1 : 0);
  const all = g.total + 2;
  const full = done >= all;
  // Never drawn full before it is.
  const petals = full ? PETALS : Math.min(PETALS - 1, 1 + Math.round((done / all) * (PETALS - 1)));
  const line = full ? 'In full bloom' : done === 0 ? 'A bud, for now' : !checkedIn ? 'Opens with your check-in' : g.done < g.total ? 'Opens with each task' : 'A focus session opens the rest';
  return { petals, full, line };
}

/** One line for the ring: what is done and what is left. */
export function glanceLine(g: Pick<DayGlance, 'done' | 'total'>): string {
  if (g.total === 0) return 'Nothing due today';
  if (g.done === g.total) return 'All done for today';
  const left = g.total - g.done;
  return `${left} ${left === 1 ? 'task' : 'tasks'} left today`;
}
