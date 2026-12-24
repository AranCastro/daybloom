/** 4.1: the "Your day" card, due badges in plain words, and readable quadrant colours. */
import { describe, expect, it } from '@jest/globals';

import { CIRCLE } from '@/lib/circle';
import { addDays, dayKey, fromKey } from '@/lib/dates';
import { dayGlance, glanceLine } from '@/lib/day-glance';
import { dueBadge, QUADRANTS } from '@/lib/quadrants';
import type { Bloom, Task } from '@/lib/store';

const today = '2026-12-24';
const day = (n: number) => dayKey(addDays(fromKey(today), n));
const noon = (n: number) => addDays(fromKey(today), n).getTime() + 12 * 3600_000;
const task = (p: Partial<Task>): Task => ({ id: Math.random().toString(), title: 't', quadrant: 2, done: false, createdAt: 1, ...p });

describe('dayGlance', () => {
  it('counts tasks done today and the open ones that ask for today', () => {
    const tasks = [
      task({ done: true, doneAt: noon(0) }),
      task({ done: true, doneAt: noon(-1) }), // finished yesterday
      task({ due: today }),
      task({ due: day(-2) }), // late
      task({ due: day(2) }), // later
      task({ quadrant: 1 }), // Do first, no date
      task({ quadrant: 1, due: day(3) }), // Do first, but for a later day
      task({ quadrant: 4 }),
    ];
    const g = dayGlance(tasks, [], [], today);
    expect([g.done, g.total]).toEqual([1, 4]);
    expect(glanceLine(g)).toBe('3 tasks left today');
  });

  it('adds up only today\'s focus minutes and flowers', () => {
    const sessions = [{ at: noon(0), minutes: 25, flower: 'tulip' }, { at: noon(0) + 1, minutes: 15, flower: 'tulip' }, { at: noon(-1), minutes: 50, flower: 'tulip' }];
    const garden = [{ id: 'a', at: noon(0), flower: 'tulip', source: 'task' }, { id: 'b', at: noon(-1), flower: 'tulip', source: 'task' }] as Bloom[];
    const g = dayGlance([], sessions, garden, today);
    expect(g.minutes).toBe(40);
    expect(g.blooms.map((b) => b.id)).toEqual(['a']);
  });

  it('words the empty, last and finished day', () => {
    expect(glanceLine({ done: 0, total: 0 })).toBe('Nothing due today');
    expect(glanceLine({ done: 2, total: 3 })).toBe('1 task left today');
    expect(glanceLine({ done: 3, total: 3 })).toBe('All done for today');
  });
});

it('writes due badges in plain words', () => {
  expect([-3, -1, 0, 1, 5].map((n) => dueBadge(day(n), today)?.text)).toEqual(['3 days late', '1 day late', 'Today', 'Tomorrow', 'In 5 days']);
});

it('keeps quadrant and circle headings at 4.5:1 on their tint', () => {
  const lum = (h: string) => {
    const n = parseInt(h.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const q of [...QUADRANTS, ...CIRCLE]) {
    expect(ratio(q.ink.light, q.soft.light)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(q.ink.dark, q.soft.dark)).toBeGreaterThanOrEqual(4.5);
  }
});
