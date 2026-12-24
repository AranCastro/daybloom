/** 4.2: the desk clock's sums, its settings and its pictures. */
import { describe, expect, it } from '@jest/globals';

import { DIGIT_ART, DIGIT_ASPECT, FLOWER_ART, HOUR_ART, HOUR_NIGHT_ART, MOOD_ART, PLANT_ART, STEM_ART } from '@/lib/art';
import { clockDigits, deskTasks, driftAt, isNight, longDate, nextLine, petalsAt, skyColors, skyOrb, spokenTime } from '@/lib/desk-clock';
import { FLOWERS } from '@/lib/flowers';
import { MOODS } from '@/lib/moods';
import { sanitise } from '@/lib/sanitise';

const at = (h: number, m = 0) => new Date(2026, 11, 24, h, m);
const task = (id: string, x: object = {}) => ({ id, title: id, quadrant: 2 as const, done: false, createdAt: 1, ...x });
const TODAY = '2026-12-24';

describe('time', () => {
  it('shows 12 and 24 hour clocks', () => {
    expect([at(0, 5), at(9, 7), at(12), at(22, 30)].map((d) => clockDigits(d, false))).toEqual(['12:05', '9:07', '12:00', '10:30']);
    expect([at(0, 5), at(9, 7), at(22, 30)].map((d) => clockDigits(d, true))).toEqual(['00:05', '09:07', '22:30']);
    expect(spokenTime(at(22, 30), false)).toBe('10:30 pm');
    expect(longDate(at(1))).toBe('Thursday 24 December');
  });
  it('opens one petal an hour, all twelve at noon and midnight', () => {
    expect([0, 1, 11, 12, 13, 23].map((h) => petalsAt(at(h)))).toEqual([12, 1, 11, 12, 1, 11]);
  });
  it('keeps night from 10 pm to 6 am', () => {
    expect([21, 22, 0, 5, 6].map((h) => isNight(at(h, h === 21 ? 59 : 0)))).toEqual([false, true, true, true, false]);
  });
  it('drifts by a few pixels only, and moves every minute', () => {
    for (let m = 0; m < 59; m++) {
      const [a, b] = [driftAt(at(3, m)), driftAt(at(3, m + 1))];
      expect(Math.max(Math.abs(a.x), Math.abs(a.y))).toBeLessThanOrEqual(6);
      expect(a).not.toEqual(b);
    }
  });
});

describe('sky', () => {
  it('raises the sun by day and the moon by night', () => {
    expect(skyOrb(at(12))).toEqual({ body: 'sun', x: 0.5, y: 1 });
    expect(skyOrb(at(0))).toEqual({ body: 'moon', x: 0.5, y: 1 });
    expect([skyOrb(at(6)).x, skyOrb(at(18)).x]).toEqual([0, 0]);
    expect(skyOrb(at(5, 30)).x).toBeCloseTo(0.958, 2);
  });
  it('has a colour for every minute of the day', () => {
    for (let m = 0; m < 1440; m += 7) for (const c of skyColors(at(0, m))) expect(c).toMatch(/^rgb\(\d{1,3},\d{1,3},\d{1,3}\)$/);
  });
});

describe('tasks', () => {
  const list = [
    task('undated later'),
    task('do first', { quadrant: 1 }),
    task('tomorrow', { due: '2026-12-25' }),
    task('today', { due: TODAY }),
    task('late', { due: '2026-12-20' }),
    task('walk', { due: TODAY, at: '18:00' }),
    task('pills', { due: TODAY, at: '09:00' }),
    task('finished', { due: TODAY, done: true }),
  ];
  it('lists timed tasks first, then late, due today and Do first', () => {
    expect(deskTasks(list, TODAY).map((x) => x.id)).toEqual(['pills', 'walk', 'late', 'today', 'do first']);
  });
  it('names the next timed task, or counts what is left', () => {
    expect(nextLine(list, TODAY, at(10))).toBe('walk at 6:00 pm');
    expect(nextLine(list, TODAY, at(19))).toBe('5 tasks left today');
    expect(nextLine([task('one', { quadrant: 1 })], TODAY, at(9))).toBe('1 task left: one');
    expect(nextLine([], TODAY, at(9))).toBeNull();
  });
});

describe('pictures and settings', () => {
  it('has a render for every flower, mood, hour, stage and numeral', () => {
    for (const f of FLOWERS) expect([FLOWER_ART[f.id], STEM_ART[f.id]].every(Boolean)).toBe(true);
    for (const m of MOODS) expect([MOOD_ART[m.value], MOOD_ART[`${m.value}-plain`]].every(Boolean)).toBe(true);
    for (let h = 1; h <= 12; h++) expect([HOUR_ART[h], HOUR_NIGHT_ART[h]].every(Boolean)).toBe(true);
    for (let s = 0; s <= 12; s++) expect(PLANT_ART[s]).toBeTruthy();
    for (const set of Object.values(DIGIT_ART)) for (const c of '0123456789:') expect([set[c], DIGIT_ASPECT[c] > 0]).toEqual([expect.anything(), true]);
  });
  it('drops unknown desk clock settings', () => {
    const s = sanitise({ settings: { deskFace: 'x', deskFinish: 'leaf', clock24: 'yes', deskNight: false } }).settings;
    expect(s).toEqual({ deskFinish: 'leaf', deskNight: false });
  });
});
