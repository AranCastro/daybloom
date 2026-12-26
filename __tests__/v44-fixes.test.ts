/** 4.4: fixes from the audit: typed times, routine changes, widget ticks and moods of one's own. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
jest.mock('@/lib/kv', () => {
  const mem = new Map<string, string>();
  return {
    readItem: (k: string) => mem.get(k) ?? null,
    writeItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
});
jest.mock('@/widgets/sync', () => ({ refreshWidgets: jest.fn(async () => undefined) }));
jest.mock('@/lib/reminders', () => ({
  scheduleFocusAlarm: jest.fn(async () => undefined),
  cancelFocusAlarm: jest.fn(async () => undefined),
  syncRoutineReminders: jest.fn(async () => undefined),
  syncDailyReminder: jest.fn(async () => undefined),
}));

import { addDays, dayKey, fromKey } from '@/lib/dates';
import { quickRead } from '@/lib/quick-add';
import { syncRoutineReminders } from '@/lib/reminders';
import { occursOn } from '@/lib/routines';
import * as store from '@/lib/store';
import { widgetTaskHandler } from '@/widgets/task-handler';

const TODAY = dayKey();
const day = (n: number) => dayKey(addDays(fromKey(TODAY), n));

beforeEach(() => {
  store.replaceState({ onboarded: true });
  jest.clearAllMocks();
});

describe('typed parts of the day', () => {
  const read = (s: string) => quickRead(s, '2026-12-26', 10 * 60);
  it.each([
    ['Dinner tonight at 7', { title: 'Dinner', due: '2026-12-26', at: '19:00' }],
    ['Dinner at 7 tonight', { title: 'Dinner', due: '2026-12-26', at: '19:00' }],
    ['Dinner tonight 7:30', { title: 'Dinner', due: '2026-12-26', at: '19:30' }],
    ['Call Ravi tomorrow morning at 10', { title: 'Call Ravi', due: '2026-12-27', at: '10:00' }],
    ['Call Ravi tomorrow evening', { title: 'Call Ravi', due: '2026-12-27', at: '18:00' }],
    ['Tablet every morning at 6', { title: 'Tablet', at: '06:00', repeat: { kind: 'daily' } }],
    ['Tablet every night', { title: 'Tablet', at: '20:00', repeat: { kind: 'daily' } }],
    ['Train tonight 11 pm', { title: 'Train', due: '2026-12-26', at: '23:00' }],
    ['Walk at 6', { title: 'Walk', guessed: true, due: '2026-12-26', at: '18:00' }],
  ])('%s', (text, want) => expect(read(text)).toEqual(want));
  it('says when only a time was typed, so a day already chosen is kept', () => {
    expect(read('Dentist 6 pm')?.guessed).toBe(true);
    expect(read('Dentist tomorrow 6 pm')?.guessed).toBeUndefined();
  });
});

describe('routines', () => {
  it('a new time of day keeps the days of an "every 14 days" routine', () => {
    const r = store.addRoutine({ title: 'Injection', quadrant: 1, kind: 'interval', every: 14, times: ['08:00'], remind: true, start: day(-15) });
    store.editRoutine(r.id, { times: ['09:00'] });
    const now = store.getRoutine(r.id)!;
    expect(Array.from({ length: 30 }, (_, i) => i).filter((i) => occursOn(now, day(i)))).toEqual([13, 27]);
  });
  it('a new interval starts today', () => {
    const r = store.addRoutine({ title: 'Injection', quadrant: 1, kind: 'interval', every: 14, times: [], remind: false, start: day(-15) });
    store.editRoutine(r.id, { every: 7 });
    expect(store.getRoutine(r.id)!.start).toBe(TODAY);
  });
  it('a task turned into a routine keeps its open steps', () => {
    const t = store.addTask('Thesis', 2);
    store.addStep(t.id, 'Outline');
    store.addStep(t.id, 'Draft');
    store.toggleStep(t.id, store.getState().tasks[0].steps![0].id);
    const r = store.makeRoutineFrom(t.id, { title: 'Thesis', quadrant: 2, kind: 'daily', times: [], remind: false });
    expect(store.getState().tasks.filter((x) => x.routineId === r.id).map((x) => x.steps?.map((s) => s.title))).toEqual([['Draft']]);
  });
});

it('a timed task ticked on a widget has its reminder taken away', async () => {
  const t = store.addTask('Post the form', 1, TODAY, undefined, '23:59');
  await widgetTaskHandler({
    widgetInfo: { widgetName: 'Tasks', widgetId: 1, width: 320, height: 320, screenInfo: {} as never },
    widgetAction: 'WIDGET_CLICK',
    clickAction: 'TASK_DONE',
    clickActionData: { id: t.id },
    renderWidget: jest.fn(),
  } as never);
  expect(store.getState().tasks[0].done).toBe(true);
  expect(syncRoutineReminders).toHaveBeenCalledTimes(1);
});
