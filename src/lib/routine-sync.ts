/**
 * Keeps routines running while the app is in use: keeps each routine's current task in the matrix
 * (at start-up, on returning to the app and every minute, so the next time of day takes over) and keeps their quiet reminders in step with the
 * routines and with what has been ticked. Widgets and notification buttons call ensureRoutines
 * themselves, so routine tasks also appear when the app has not been opened.
 */
import { AppState as RNAppState } from 'react-native';

import { dayKey } from '@/lib/dates';
import { isTimed, syncDailyReminder, syncRoutineReminders } from '@/lib/reminders';
import { answeredIn } from '@/lib/routines';
import { ensureRoutines, getState, subscribe } from '@/lib/store';

/** What the reminders depend on: the routines, one-time tasks with a time, which routine tasks are done, and times answered or skipped. */
function signature(): string {
  const s = getState();
  const done = s.tasks.filter((t) => t.routineId && t.done).map((t) => t.id);
  const timed = s.tasks.filter(isTimed).map((t) => [t.id, t.title, t.due, t.at]);
  return JSON.stringify([s.routines, done, timed, s.routineMade, s.routineLog, s.routineMissed]);
}

/** Schedules the reminders now; `ask` may show the notification permission prompt. */
export function syncRoutinesNow(ask = false): Promise<void> {
  const s = getState();
  return syncRoutineReminders(s.routines, s.tasks, ask, new Date(), answeredIn(s));
}

/** Brings the daily check-in reminder in step with today's check-in. */
export function syncDailyNow(): Promise<void> {
  const s = getState();
  return syncDailyReminder(s.reminder, s.checkins[dayKey()] !== undefined);
}

export function startRoutineSync(): () => void {
  let lastDaily = '';
  const daily = () => {
    const s = getState();
    const sig = JSON.stringify([s.reminder, dayKey(), s.checkins[dayKey()] !== undefined]);
    if (sig === lastDaily) return;
    lastDaily = sig;
    void syncDailyNow();
  };
  let day = dayKey();
  let last = '';
  let timer: ReturnType<typeof setTimeout> | null = null;
  const schedule = () => {
    const sig = signature();
    if (sig === last) return;
    last = sig;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void syncRoutinesNow();
    }, 1500);
  };
  const refresh = () => {
    day = dayKey();
    ensureRoutines();
    // The week of reminders moves forward each day even when nothing else changed.
    last = '';
    schedule();
    daily();
  };
  refresh();
  const unsub = subscribe(() => (schedule(), daily()));
  const app = RNAppState.addEventListener('change', (st) => {
    if (st === 'active') refresh();
    // Timers stop in the background: send a change made just before leaving now, not 1.5 s later.
    else if (timer) {
      clearTimeout(timer);
      timer = null;
      void syncRoutinesNow();
    }
  });
  // Each minute: a routine's next time of day replaces its earlier task, and a new day starts afresh.
  const tick = setInterval(() => {
    if (dayKey() !== day) refresh();
    else ensureRoutines();
  }, 60_000);
  return () => {
    unsub();
    app.remove();
    clearInterval(tick);
    if (timer) clearTimeout(timer);
  };
}
