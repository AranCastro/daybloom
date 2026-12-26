/** Faults found in the second full review of 4.4: routines and sync, steps, reminders, the lock and the screen saver. */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
jest.mock('@/lib/kv', () => {
  const mem = new Map<string, string>();
  return {
    readItem: (k: string) => mem.get(k) ?? null,
    writeItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
});
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4, LOW: 2 },
  AndroidNotificationVisibility: { PRIVATE: 2 },
  SchedulableTriggerInputTypes: { DATE: 'date', WEEKLY: 'weekly' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  deleteNotificationChannelAsync: jest.fn(async () => undefined),
  setNotificationCategoryAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => [{ identifier: 'routine:old:2026-01-01:0' }, { identifier: 'daily-checkin' }]),
  getPresentedNotificationsAsync: jest.fn(async () => []),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  dismissNotificationAsync: jest.fn(async () => undefined),
}));

jest.mock('@/lib/standby', () => ({ isDreaming: () => false }));

import * as Notifications from 'expo-notifications';

import { addDays } from '@/lib/dates';
import { dayGlance } from '@/lib/day-glance';
import { syncDailyReminder } from '@/lib/reminders';
import { moveTime, withCount } from '@/lib/routines';
import { sanitise } from '@/lib/sanitise';
import * as store from '@/lib/store';
import { forUpload, mergeStates } from '@/lib/sync-merge';
import { snapshot } from '@/widgets/data';

const BASE = new Date(2026, 5, 10);
const at = (h: number, m = 0, days = 0) => {
  const d = addDays(BASE, days);
  d.setHours(h, m, 0, 0);
  return d;
};
const shown = (id: string) => store.getState().tasks.filter((t) => t.routineId === id).map((t) => `${t.due}/${t.slot}${t.done ? ' done' : ''}`);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const water = (extra: Partial<store.RoutineInput> = {}, steps?: string[]) =>
  store.addRoutine({ title: 'Water', quadrant: 1, kind: 'daily', times: ['08:00', '13:00', '19:00'], remind: false, ...extra }, steps);
const go = (d: Date) => {
  jest.setSystemTime(d);
  store.ensureRoutines();
};

beforeEach(() => {
  jest.useFakeTimers({ now: at(9), doNotFake: ['nextTick', 'setImmediate'] });
  store.replaceState({ onboarded: true });
});
afterEach(() => {
  jest.useRealTimers();
});

describe('a routine shows once', () => {
  it('after a sync brings back its earlier time', () => {
    const r = water();
    const morning = copy(forUpload(store.getState()));
    go(at(14));
    store.applyRemote(morning);
    expect(shown(r.id)).toEqual(['2026-06-10/1']);
    const noon = copy(forUpload(store.getState()));
    go(at(20));
    store.applyRemote(noon);
    expect(shown(r.id)).toEqual(['2026-06-10/2']);
    expect(snapshot(store.getState()).matrix[0].tasks.map((t) => t.title)).toEqual(['Water']);
  });

  it('and a finished one is counted once, however often it syncs', () => {
    // Weekly on Wednesdays: the day after, nothing new is due.
    for (const extra of [{ times: ['08:00'] }, { times: ['08:00'], kind: 'weekly' as const, weekdays: [3] }]) {
      jest.setSystemTime(at(9));
      store.replaceState({ onboarded: true });
      const r = water(extra);
      store.toggleTask(store.getState().tasks[0].id);
      const drive = copy(forUpload(store.getState()));
      go(at(9, 0, 1));
      for (let i = 0; i < 3; i++) {
        store.applyRemote(copy(drive));
        store.ensureRoutines();
      }
      expect(store.getState().clearedWork['2026-06-10']).toBe(1);
      expect(shown(r.id).some((x) => x.startsWith('2026-06-10'))).toBe(false);
    }
  });

  it('two already side by side are put right', () => {
    const r = water();
    const first = store.getState().tasks[0];
    go(at(14));
    store.update((s) => ({ tasks: [...s.tasks, first] }));
    expect(store.ensureRoutines()).toBe(true);
    expect(shown(r.id)).toEqual(['2026-06-10/1']);
    expect(store.ensureRoutines()).toBe(false);
  });

  it('after flying west over midnight', () => {
    jest.setSystemTime(at(1, 0, 1));
    const r = water({ times: ['08:00'], start: '2026-06-01' });
    go(at(20));
    expect(shown(r.id)).toEqual(['2026-06-10/0']);
  });

  it('a task ticked on the other phone still arrives', () => {
    water({ times: ['08:00'] });
    const other = copy(store.getState());
    const id = other.tasks[0].id;
    other.tasks[0] = { ...other.tasks[0], done: true, doneAt: Date.now() + 1000 };
    other.stamps = { ...other.stamps, [id]: Date.now() + 1000 };
    const m = mergeStates(store.getState(), other);
    expect(m.tasks.map((t) => [t.id, t.done])).toEqual([[id, true]]);
  });
});

describe('routine answers and steps', () => {
  it('"Not done" and "Skip today" can be taken back', () => {
    const r = water();
    const id = store.getState().tasks[0].id;
    store.markNotDone(id);
    expect(shown(r.id)).toEqual([]);
    store.setSlotMark(r.id, '2026-06-10', 0, null);
    expect(shown(r.id)).toEqual(['2026-06-10/0']);
    expect(store.getState().routineMissed[r.id]?.['2026-06-10']).toBeUndefined();
    store.deleteTask(id);
    store.ensureRoutines();
    expect(shown(r.id)).toEqual([]);
    store.bringBack(r.id);
    expect(shown(r.id)).toEqual(['2026-06-10/0']);
  });

  it('steps come back unticked with the next time, and follow an edit', () => {
    water({}, ['Fill', 'Pour']);
    const [task] = store.getState().tasks;
    store.toggleStep(task.id, task.steps![0].id);
    store.addStep(task.id, 'Wipe');
    store.deleteStep(task.id, task.steps![1].id);
    go(at(14));
    expect(store.getState().tasks[0].steps?.map((s) => [s.title, s.done])).toEqual([['Fill', false], ['Wipe', false]]);
    expect(sanitise(copy(store.getState())).routines?.[0].steps).toEqual(['Fill', 'Wipe']);
  });

  it('an arranged routine keeps its place', () => {
    store.addTask('A', 1);
    store.addTask('B', 1);
    const r = water();
    store.moveTask(store.getState().tasks.find((t) => t.routineId === r.id)!.id, 'top');
    go(at(14));
    expect(store.openTasks(store.getState().tasks, 1)[0].routineId).toBe(r.id);
  });

  it('the day count does not go backwards when the next time comes', () => {
    water();
    store.toggleTask(store.getState().tasks[0].id);
    go(at(14));
    const s = store.getState();
    expect(snapshot(s).tasks.doneToday).toBe(1);
    expect(dayGlance(s.tasks, [], [], '2026-06-10', s.clearedWork['2026-06-10'])).toMatchObject({ done: 1, total: 2 });
  });

  it('times keep what was set and never meet', () => {
    expect(withCount(['07:45'], 2)).toEqual(['07:45', '08:00']);
    expect(withCount(['06:00', '12:00', '21:00'], 2)).toEqual(['06:00', '12:00']);
    expect(new Set(withCount(['08:00', '13:00'], 3)).size).toBe(3);
    expect(moveTime(['08:00', '08:15'], 0, 15)).toEqual(['08:30', '08:15']);
  });
});

describe('the daily reminder', () => {
  const scheduled = () => jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map(([n]) => n);
  beforeEach(() => {
    jest.mocked(Notifications.scheduleNotificationAsync).mockClear();
  });

  it('is one weekly alarm a day, so it goes on without the app', async () => {
    await syncDailyReminder({ enabled: true, hour: 21, minute: 0 }, false, at(9));
    expect(scheduled().map((n) => (n.trigger as { weekday: number }).weekday)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('skips today once checked in', async () => {
    await syncDailyReminder({ enabled: true, hour: 21, minute: 0 }, true, at(9));
    const today = scheduled()[at(9).getDay()].trigger as { type: string; date: Date };
    expect([today.type, today.date.getTime()]).toEqual(['date', at(21, 0, 7).getTime()]);
    expect(scheduled()).toHaveLength(7);
  });

  it('is gone when switched off', async () => {
    await syncDailyReminder({ enabled: false, hour: 21, minute: 0 }, false, at(9));
    expect(scheduled()).toEqual([]);
  });
});

it('sessions stay newest first after a sync', () => {
  const s = copy(store.getState());
  s.focus.sessions = [3, 2, 1].map((n) => ({ at: n * 1000, minutes: 25, flower: 'jasmine', preset: 'classic' as const }));
  expect(mergeStates(s, copy(s)).focus.sessions.map((x) => x.at)).toEqual([3000, 2000, 1000]);
});

it('erasing also removes data put aside as damaged', () => {
  const kv = jest.requireMock<{ readItem: (k: string) => string | null; writeItem: (k: string, v: string) => void }>('@/lib/kv');
  kv.writeItem('nudge.state.v1.damaged', 'moods');
  store.resetAll();
  expect(kv.readItem('nudge.state.v1.damaged')).toBeNull();
});
