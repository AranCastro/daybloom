/** 4.3: typed dates, search, one-time tasks with a time, held tabs and damaged data. */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('@/lib/kv', () => {
  const mem = new Map<string, string>();
  return {
    mem,
    readItem: (k: string) => mem.get(k) ?? null,
    writeItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
});

import { quickRead } from '@/lib/quick-add';
import { isTimed } from '@/lib/reminders';
import { searchAll } from '@/lib/search';
import * as store from '@/lib/store';
import { addDays, dayKey } from '@/lib/dates';

const { mem } = jest.requireMock<{ mem: Map<string, string> }>('@/lib/kv');

/** Thursday, 24 December 2026, 10:00. */
const TODAY = '2026-12-24';
const read = (s: string) => quickRead(s, TODAY, 600);

describe('typed dates', () => {
  it.each([
    ['Pay rent tomorrow 6 pm', { title: 'Pay rent', due: '2026-12-25', at: '18:00' }],
    ['pay rent at 6 tomorrow', { title: 'pay rent', due: '2026-12-25', at: '18:00' }],
    ['Call Amma tonight', { title: 'Call Amma', due: TODAY, at: '20:00' }],
    ['Submit report by Friday', { title: 'Submit report', due: '2026-12-25' }],
    ['Dentist on thu 9:30am', { title: 'Dentist', due: '2026-12-31', at: '09:30' }],
    ['Dentist Monday', { title: 'Dentist', due: '2026-12-28' }],
    ['Renew passport 5 Jan', { title: 'Renew passport', due: '2027-01-05' }],
    ['Renew passport on January 5th, 2028', { title: 'Renew passport', due: '2028-01-05' }],
    ['Pay fees 15/01/27', { title: 'Pay fees', due: '2027-01-15' }],
    ['Book tickets in 2 weeks', { title: 'Book tickets', due: '2027-01-07' }],
    ['Water plants day after tomorrow morning', { title: 'Water plants', due: '2026-12-26', at: '09:00' }],
    ['Team call 18:30', { title: 'Team call', guessed: true, due: TODAY, at: '18:30' }],
    ['Walk 7 am', { title: 'Walk', guessed: true, due: '2026-12-25', at: '07:00' }],
    ['Lunch at noon', { title: 'Lunch', guessed: true, due: TODAY, at: '12:00' }],
    ['Exam 12 am tomorrow', { title: 'Exam', due: '2026-12-25', at: '00:00' }],
    ['Take tablet every day at 8 pm', { title: 'Take tablet', at: '20:00', repeat: { kind: 'daily' } }],
    ['Yoga every morning', { title: 'Yoga', at: '09:00', repeat: { kind: 'daily' } }],
    ['Gym every mon, wed and fri 6:30 am', { title: 'Gym', at: '06:30', repeat: { kind: 'weekly', weekdays: [1, 3, 5] } }],
    ['Water plants every 3 days', { title: 'Water plants', repeat: { kind: 'interval', every: 3 } }],
    ['Stretch daily', { title: 'Stretch', repeat: { kind: 'daily' } }],
  ])('%s', (typed, want) => expect(read(typed)).toEqual(want));

  it.each([
    'Read the Monday report',
    'Send the daily report',
    'Add 1/2 cup sugar',
    'Buy 6 pens',
    'Meet at 221 Baker Street',
    'I may call 2 people',
    'Chapter 31/2',
    'Plan the sun room',
    'tomorrow',
    'Pay on 31 Feb',
    'Fix version 4:75',
    '',
  ])('leaves alone: %s', (typed) => expect(read(typed)).toBeNull());
});

describe('search', () => {
  const task = (id: string, title: string, more = {}) => ({ id, title, quadrant: 1 as const, done: false, createdAt: 1, ...more });
  const s = {
    tasks: [task('a', 'Call the bank', { done: true, doneAt: 5 }), task('b', 'Bank papers: call first'), task('c', 'Trip', { steps: [{ id: 's', title: 'Book café', done: false }] }), task('r:2026-12-24:0', 'Bank walk', { routineId: 'r' })],
    routines: [{ id: 'r', title: 'Bank walk' }],
    dayNotes: { '2026-12-01': [{ id: 'n', text: 'Quiet day by the river bank', at: 1 }] },
    goodNotes: { '2026-12-03': 'The bank called back' },
  } as unknown as Parameters<typeof searchAll>[0];

  it('needs every word, in any order, open tasks first, and shows a routine once', () => {
    expect(searchAll(s, 'bank call').tasks.map((t) => t.id)).toEqual(['b', 'a']);
    const all = searchAll(s, 'BANK');
    expect(all.tasks.map((t) => t.id)).toEqual(['b', 'a']);
    expect(all.routines).toHaveLength(1);
    expect(all.notes.map((n) => n.day)).toEqual(['2026-12-03', '2026-12-01']);
    expect(all.total).toBe(5);
  });
  it('looks in steps, without minding accents, and finds nothing for nothing', () => {
    expect(searchAll(s, 'cafe').tasks.map((t) => t.id)).toEqual(['c']);
    expect(searchAll(s, '  ').total).toBe(0);
  });
});

describe('one-time tasks with a time', () => {
  beforeEach(() => store.resetAll());
  it('keeps a time only with a day, and gets a reminder only while open', () => {
    const a = store.addTask('Bank', 1, TODAY, undefined, '18:00');
    expect(a.at).toBe('18:00');
    expect(isTimed(a)).toBe(true);
    expect(store.addTask('Bank', 1, undefined, undefined, '18:00').at).toBeUndefined();
    store.toggleTask(a.id);
    expect(store.getState().tasks.filter(isTimed)).toHaveLength(0);
  });
  it('Tomorrow keeps the time and moves the day', () => {
    const a = store.addTask('Bank', 1, dayKey(), undefined, '18:00');
    store.putOffTask(a.id);
    expect(store.getState().tasks[0]).toMatchObject({ due: dayKey(addDays(new Date(), 1)), at: '18:00', done: false });
  });
  it('survives a save and a reload', () => {
    store.addTask('Bank', 1, TODAY, undefined, '18:00');
    store.reloadState();
    expect(store.getState().tasks[0].at).toBe('18:00');
  });
});

describe('held tabs and damaged data', () => {
  it('a hidden tab keeps its state, then catches up once', () => {
    store.resetAll();
    const h = store.newHold(false);
    const seen = jest.fn();
    h.subs.add(seen);
    store.holdStill(h);
    const held = h.held;
    store.addTask('New', 1);
    expect(h.held).toBe(held);
    expect(held?.tasks).toHaveLength(0);
    store.letGo(h);
    store.letGo(h);
    expect(h.held).toBeNull();
    expect(seen).toHaveBeenCalledTimes(1);
  });
  it('damaged data is put aside and says so until answered', () => {
    store.flushState();
    mem.set('nudge.state.v1', '{"tasks":[');
    store.reloadState();
    expect(store.needsRecovery()).toBe(true);
    expect(mem.get('nudge.state.v1.damaged')).toBe('{"tasks":[');
    store.recoveryAnswered();
    expect(store.needsRecovery()).toBe(false);
    // The next start reads sound data and asks nothing.
    store.reloadState();
    expect(store.needsRecovery()).toBe(false);
    expect(mem.get('nudge.state.v1.damaged')).toBe('{"tasks":[');
  });
});
