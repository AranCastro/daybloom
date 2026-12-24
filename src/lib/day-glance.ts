/** The day in three numbers for the "Your day" card on Today: tasks, flowers and focus minutes. */
import { dayKey } from '@/lib/dates';
import { FocusSession, sessionsOn } from '@/lib/focus';
import type { Bloom, Task } from '@/lib/store';

export type DayGlance = { done: number; total: number; minutes: number; blooms: Bloom[] };

/**
 * Tasks of the day: finished today, plus the open ones that ask for today (due today or late, or in
 * Do first), so the ring fills as they are ticked off. Undated tasks elsewhere are not counted.
 */
export function dayGlance(tasks: Task[], sessions: FocusSession[], garden: Bloom[], today: string): DayGlance {
  const done = tasks.filter((x) => x.done && x.doneAt && dayKey(new Date(x.doneAt)) === today).length;
  const open = tasks.filter((x) => !x.done && (x.due ? x.due <= today : x.quadrant === 1)).length;
  return {
    done,
    total: done + open,
    minutes: sessionsOn(sessions, today).reduce((n, s) => n + s.minutes, 0),
    blooms: garden.filter((b) => dayKey(new Date(b.at)) === today),
  };
}

/** One line for the ring: what is done and what is left. */
export function glanceLine(g: Pick<DayGlance, 'done' | 'total'>): string {
  if (g.total === 0) return 'Nothing due today';
  if (g.done === g.total) return 'All done for today';
  const left = g.total - g.done;
  return `${left} ${left === 1 ? 'task' : 'tasks'} left today`;
}
