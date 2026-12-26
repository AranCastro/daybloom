/**
 * Reads the day, time and repeat out of a typed task: "Pay rent tomorrow 6 pm" becomes "Pay rent",
 * due tomorrow at 6:00 pm. Words are only taken where they clearly mean a date, and the sheet shows
 * what was understood, so a title such as "Read the Monday report" stays as typed. No React here.
 */
import { addDays, dayKey, fromKey } from '@/lib/dates';
import { MAX_EVERY, MIN_EVERY } from '@/lib/routines';

export type QuickRead = {
  title: string;
  due?: string;
  at?: string;
  /** Only a time was typed; the day was worked out from it. */
  guessed?: boolean;
  repeat?: { kind: 'daily' | 'weekly' | 'interval'; weekdays?: number[]; every?: number };
};

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY = '(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|weds|wed|thurs|thur|thu|fri|sat)';
const FULL_DAY = '(sunday|monday|tuesday|wednesday|thursday|friday|saturday)';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const PART: Record<string, string> = { morning: '09:00', afternoon: '15:00', evening: '18:00', night: '20:00' };

const pad = (n: number) => String(n).padStart(2, '0');
const dayNumber = (word: string) => DAYS.findIndex((d) => d.startsWith(word.toLowerCase().slice(0, 3)));

export function quickRead(text: string, today: string, nowMinutes: number): QuickRead | null {
  let rest = ` ${text.trim().replace(/\s+/g, ' ')} `;
  let at: string | undefined;
  let due: string | undefined;
  /** "morning", "evening": decides between am and pm, and gives the time when no hour was typed. */
  let part: string | undefined;
  let half: string | undefined;
  let repeat: QuickRead['repeat'];
  const base = fromKey(today);

  /** Takes the first match out of the text; `accept` may refuse it by returning false. */
  const take = (pattern: string, accept: (m: RegExpExecArray) => boolean | void): boolean => {
    const m = new RegExp(`(?<=[\\s,])${pattern}(?=[\\s,.!]*(?:\\s|$))`, 'i').exec(rest);
    if (!m || accept(m) === false) return false;
    rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ');
    return true;
  };
  const inDays = (n: number) => dayKey(addDays(base, n));
  /** The next such weekday after today. */
  const onDay = (word: string) => inDays(((dayNumber(word) - base.getDay() + 6) % 7) + 1);
  /** A day and month, this year or (once past) the next; false when there is no such date. */
  const onDate = (d: number, month: number, year?: number): boolean => {
    let y = year ?? base.getFullYear();
    if (y < 100) y += 2000;
    let when = new Date(y, month, d);
    if (when.getMonth() !== month || when.getDate() !== d) return false;
    if (year === undefined && dayKey(when) < today) when = new Date(y + 1, month, d);
    if (when.getDate() !== d) return false;
    due = dayKey(when);
    return true;
  };

  // Times that can only be times.
  const clock = (h: number, m: number, ampm?: string): boolean => {
    if (m > 59 || (ampm ? h < 1 || h > 12 : h > 23)) return false;
    half = ampm;
    at = `${pad(ampm ? (h % 12) + (ampm[0].toLowerCase() === 'p' ? 12 : 0) : h)}:${pad(m)}`;
    return true;
  };
  if (!take('(?:(?:at|by) )?(\\d{1,2})(?:[:.](\\d{2}))? ?(am|pm|a\\.m\\.?|p\\.m\\.?)', (m) => clock(+m[1], +(m[2] ?? 0), m[3])))
    if (!take('(?:(?:at|by) )?(\\d{1,2}):(\\d{2})', (m) => clock(+m[1], +m[2]))) take('(?:at|by) noon', () => void (at = '12:00'));

  // Repeats.
  const daily = () => void (repeat = { kind: 'daily' });
  if (
    !take('every (morning|afternoon|evening|night)', (m) => {
      daily();
      part = m[1].toLowerCase();
    }) &&
    !take('(?:every day|everyday)', daily) &&
    !take('(?:every weekday|on weekdays)', () => void (repeat = { kind: 'weekly', weekdays: [1, 2, 3, 4, 5] })) &&
    !take('every other day', () => void (repeat = { kind: 'interval', every: 2 })) &&
    !take('every (\\d{1,2}) days', (m) => {
      const n = +m[1];
      if (n < MIN_EVERY || n > MAX_EVERY) return false;
      repeat = { kind: 'interval', every: n };
    }) &&
    !take(`every ${DAY}s?(?:(?:,| and|, and) ${DAY}s?)?(?:(?:,| and|, and) ${DAY}s?)?`, (m) => {
      const days = m.slice(1, 4).filter(Boolean).map(dayNumber);
      repeat = { kind: 'weekly', weekdays: [...new Set(days)].sort((a, b) => a - b) };
    })
  )
    // "daily" describes a thing as often as a repeat ("daily report"), so only as the last word.
    take('daily(?= *$)', daily);

  // Days.
  if (!repeat) {
    const ofDay = '(?: (morning|afternoon|evening|night))?';
    const day = (n: number) => (m: RegExpExecArray) => {
      due = inDays(n);
      if (m[1]) part = m[1].toLowerCase();
    };
    void (
      take(`day after tomorrow${ofDay}`, day(2)) ||
      take(`(?:by )?(?:tomorrow|tmrw|tmr)${ofDay}`, day(1)) ||
      take('this (morning|afternoon|evening)', day(0)) ||
      take('(?:by )?today', () => void (due = today)) ||
      take('tonight', () => {
        due = today;
        part = 'night';
      }) ||
      take('in (\\d{1,3}|a) (days?|weeks?)', (m) => void (due = inDays((m[1].toLowerCase() === 'a' ? 1 : +m[1]) * (m[2][0].toLowerCase() === 'w' ? 7 : 1)))) ||
      take('next week', () => void (due = inDays(7))) ||
      take(`(?:on |by )?(\\d{1,2})(?:st|nd|rd|th)? ${MONTH}(?:,? (20\\d{2}))?`, (m) => onDate(+m[1], MONTHS.indexOf(m[2].toLowerCase().slice(0, 3)), m[3] ? +m[3] : undefined)) ||
      take(`(?:on |by )?${MONTH} (\\d{1,2})(?:st|nd|rd|th)?(?:,? (20\\d{2}))?`, (m) => onDate(+m[2], MONTHS.indexOf(m[1].toLowerCase().slice(0, 3)), m[3] ? +m[3] : undefined)) ||
      // Day first, as in India. Without a year it needs "on" or "by": "1/2 cup" is not a date.
      take('(?:on |by )?(\\d{1,2})[/-](\\d{1,2})[/-]((?:20)?\\d{2})', (m) => onDate(+m[1], +m[2] - 1, +m[3])) ||
      take('(?:on|by) (\\d{1,2})/(\\d{1,2})', (m) => onDate(+m[1], +m[2] - 1)) ||
      take(`(?:on|by|this|next) ${DAY}${ofDay}`, (m) => {
        due = onDay(m[1]);
        if (m[2]) part = m[2].toLowerCase();
      }) ||
      // A bare weekday counts only at the end: "Dentist Friday", but not "the Friday report".
      take(`${FULL_DAY}(?= *$)`, (m) => void (due = onDay(m[1])))
    );
  }

  // "at 6", at the end once the day is out of the way: 1 to 7 are taken as afternoon and evening.
  if (!at) take('at (\\d{1,2})(?= *$)', (m) => (+m[1] < 1 || +m[1] > 23 ? false : clock(+m[1] < 8 && !part ? +m[1] + 12 : +m[1], 0)));
  // "tonight at 7" and "this evening 7:30" are after noon; "every morning at 6" is not.
  if (at && part && part !== 'morning' && !half && +at.slice(0, 2) < 12) at = `${pad(+at.slice(0, 2) + 12)}${at.slice(2)}`;
  if (!at && part) at = PART[part];

  if (!at && !due && !repeat) return null;
  const title = rest.replace(/\s+([,.!?])/g, '$1').trim().replace(/^[,\-–]\s*|[\s,\-–]+$/g, '').replace(/\s+(?:on|at|by)$/i, '');
  // Only a date was typed: that is the title.
  if (!title) return null;
  // A time alone means the next time the clock shows it.
  const guessed = !!at && !due && !repeat;
  if (guessed && at) {
    const [h, m] = at.split(':').map(Number);
    due = h * 60 + m > nowMinutes ? today : inDays(1);
  }
  return { title, ...(guessed ? { guessed } : {}), ...(due ? { due } : {}), ...(at ? { at } : {}), ...(repeat ? { repeat } : {}) };
}
