/** 4.4: the Earth, talk timer, card, countdown and set-up of the desk clock. */
import { describe, expect, it } from '@jest/globals';

import { dayBloom } from '@/lib/day-glance';
import { cardCodes, cleanCard, cleanUrl, contactCode, EXAMPLE_CARD, hasCard, NO_CARD, qrPath } from '@/lib/desk-card';
import { countdowns, cleanDates } from '@/lib/desk-dates';
import { faceForHour, monthCells, moveFace, shownFaces } from '@/lib/desk-setup';
import { CITIES, cityOf, coordText, dayWord, globeView, homeCity, moonAt, nightPath, onGlobe, sunAt, sunDay, sunHeight, timeIn } from '@/lib/earth';
import { GLOBE_DAY, GLOBE_NIGHT } from '@/lib/globe-art';
import { sanitise } from '@/lib/sanitise';
import { alarmText } from '@/lib/standby';
import { DESK_FACES } from '@/lib/store';
import { cleanTalk, countText, Talk, talkText, timeLeft, toneOf } from '@/lib/talk';

const utc = (s: string) => Date.parse(`${s}Z`);
const city = (id: string) => cityOf(id)!;

describe('sun and moon', () => {
  it('stands over the equator at the equinox and the tropics at the solstices', () => {
    expect(Math.abs(sunAt(utc('2026-03-20T14:46:00')).lat)).toBeLessThan(0.03);
    expect(sunAt(utc('2026-06-21T08:25:00')).lat).toBeCloseTo(23.44, 1);
    expect(sunAt(utc('2026-12-21T20:50:00')).lat).toBeCloseTo(-23.44, 1);
  });
  it('is overhead near Greenwich at noon UTC, moved by the equation of time', () => {
    // Early November: the sundial runs about 16.4 minutes ahead, which is 4.1 degrees.
    const s = sunAt(utc('2026-11-03T12:00:00'));
    expect(s.ahead).toBeCloseTo(16.4, 0);
    expect(s.lon).toBeCloseTo(-4.1, 0);
  });
  it('gives equal day and night at the equinox, long days in summer, and none in polar night', () => {
    expect(Math.abs(sunDay(city('kochi'), utc('2026-03-20T07:00:00')).light - 727)).toBeLessThan(4);
    const london = sunDay(city('london'), utc('2026-06-21T12:00:00'));
    expect(Math.abs(london.light - (16 * 60 + 38))).toBeLessThan(4);
    const north = { lat: 78.22, lon: 15.63 };
    expect(sunDay(north, utc('2026-12-21T12:00:00'))).toMatchObject({ rise: null, set: null, light: 0 });
    expect(sunDay(north, utc('2026-06-21T12:00:00')).light).toBe(1440);
  });
  it('puts the sun on the horizon at sunrise and sunset, on the right day', () => {
    for (const c of CITIES) {
      const t = utc('2026-12-26T06:30:00');
      const d = sunDay(c, t);
      if (d.rise === null || d.set === null) continue;
      // In most of these the sun climbs over 0.15 degrees a minute, so this is within about a minute.
      expect(Math.abs(sunHeight(c, d.rise) + 0.833)).toBeLessThan(0.1);
      expect(Math.abs(sunHeight(c, d.set) + 0.833)).toBeLessThan(0.1);
      expect(Math.abs(d.noon - t)).toBeLessThanOrEqual(12.01 * 3_600_000);
      expect(d.set).toBeGreaterThan(d.rise);
    }
  });
  it('knows the new moon of the 2026 solar eclipse and the full moon of the lunar one', () => {
    expect(moonAt(utc('2026-08-12T17:37:00'))).toMatchObject({ name: 'New moon' });
    expect(moonAt(utc('2026-08-12T17:37:00')).lit).toBeLessThan(0.005);
    expect(moonAt(utc('2026-03-03T11:38:00'))).toMatchObject({ name: 'Full moon' });
    expect(moonAt(utc('2026-03-03T11:38:00')).lit).toBeGreaterThan(0.995);
    expect(moonAt(utc('2026-08-16T12:00:00')).name).toBe('Waxing crescent');
  });
});

describe('cities', () => {
  it('has every id once and a zone the clock can read', () => {
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length);
    for (const c of CITIES) expect(timeIn(utc('2026-12-26T06:30:00'), c.tz, true)).toMatch(/^\d\d:\d\d$/);
  });
  it('tells the time and the day elsewhere', () => {
    const t = utc('2026-12-26T19:00:00');
    expect(timeIn(t, 'Asia/Kolkata', false)).toBe('12:30 am');
    expect(timeIn(t, 'Europe/London', true)).toBe('19:00');
    expect(dayWord(t, 'Europe/London', 'Asia/Kolkata')).toBe('yesterday');
    expect(dayWord(t, 'Asia/Tokyo', 'Europe/London')).toBe('tomorrow');
    expect(dayWord(t, 'Asia/Colombo', 'Asia/Kolkata')).toBeNull();
    expect(timeIn(t, 'Nowhere/Here', true)).toBeNull();
  });
  it('guesses home from the time zone, also by its old name', () => {
    expect(homeCity(null, 'Asia/Calcutta')?.name).toBe('Kochi');
    expect(homeCity(null, 'Europe/Paris')?.name).toBe('Paris');
    expect(homeCity('tokyo', 'Europe/Paris')?.name).toBe('Tokyo');
    // Never another zone's time on the big clock.
    expect(homeCity(null, 'Europe/Warsaw')).toBeNull();
    expect(coordText(city('sydney'))).toBe('33.87° S, 151.21° E');
  });
});

describe('globe', () => {
  it('has a day and a night picture for every view', () => {
    for (let lon = -180; lon <= 180; lon += 7) {
      expect(GLOBE_DAY[globeView(lon)]).toBeDefined();
      expect(GLOBE_NIGHT[globeView(lon)]).toBeDefined();
    }
    const p = onGlobe({ lat: 15, lon: 80 }, 80);
    expect([p.x, p.y, p.z].map((n) => Math.round(n * 1000) / 1000)).toEqual([0, 0, 1]);
  });
  /** Is a point inside the path? (Even-odd rule on its corners.) */
  const inside = (d: string | null, x: number, y: number) => {
    if (!d) return false;
    const pts = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    let odd = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [[ax, ay], [bx, by]] = [pts[i], pts[j]];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
    }
    return odd;
  };
  it('shades exactly the places where the sun is that low, at any hour, season and view', () => {
    let checked = 0;
    for (const day of ['2026-03-20', '2026-06-21', '2026-09-01', '2026-12-26']) {
      for (let hour = 0; hour < 24; hour += 3) {
        const t = utc(`${day}T${String(hour).padStart(2, '0')}:10:00`);
        for (const view of [0, 80, 180, 280]) {
          for (const low of [0, -13]) {
            const d = nightPath(t, view, low, 1000, 0, 0);
            for (let lat = -80; lat <= 80; lat += 20) {
              for (let lon = -180; lon < 180; lon += 30) {
                const p = onGlobe({ lat, lon }, view);
                const s = sunHeight({ lat, lon }, t);
                // Close to the line or the rim, rounding decides.
                if (p.z < 0.1 || Math.abs(s - low) < 1) continue;
                checked++;
                if (inside(d, p.x * 1000, -p.y * 1000) !== s < low) throw new Error(`${day} ${hour} view ${view} limit ${low}: ${lat}, ${lon}`);
              }
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(5000);
  });
});

describe('talk timer', () => {
  const min = 60_000;
  const talk = (x: Partial<Talk> = {}): Talk => ({ mode: 'talk', total: 20 * min, since: 0, spent: 0, ...x });
  it('goes through its colours and counts on past the end', () => {
    expect([0, 15.9, 16, 18.9, 19, 19.99, 20, 25].map((m) => toneOf(talk(), m * min))).toEqual(['go', 'go', 'soon', 'soon', 'last', 'last', 'over', 'over']);
    expect(talkText(talk(), 100)).toBe('20:00');
    expect(talkText(talk(), 21.5 * min)).toBe('01:30');
    expect(toneOf(talk({ mode: 'break' }), 19.5 * min)).toBe('go');
    expect(toneOf(talk({ mode: 'watch', total: 0 }), 99 * min)).toBe('go');
  });
  it('keeps its place while paused', () => {
    expect(timeLeft(talk({ since: null, spent: 5 * min }), 99 * min)).toBe(15 * min);
    expect(countText(3_725_000)).toBe('1:02:05');
  });
  it('drops a damaged one', () => {
    expect(cleanTalk({ mode: 'talk', total: 'x', since: null, spent: 0 })).toBeNull();
    expect(cleanTalk(null)).toBeNull();
    expect(cleanTalk(talk())).toEqual(talk());
  });
});

describe('card', () => {
  it('completes web addresses and refuses the rest', () => {
    expect(cleanUrl(' draran.online ')).toBe('https://draran.online');
    expect(cleanUrl('http://a.in/x?y=1#z')).toBe('http://a.in/x?y=1#z');
    for (const bad of ['', 'hello', 'java' + 'script:alert(1)', 'two words.com', 'https://', 'file:///etc/x.y']) expect(cleanUrl(bad)).toBeNull();
  });
  it('keeps only well-formed links', () => {
    const c = cleanCard({ name: ' A\nB ', links: [{ url: 'x.org' }, { url: 'nope' }, null, { label: 'L', url: 'https://y.org/a' }], extra: 1 });
    expect(c).toEqual({ ...NO_CARD, name: 'A B', links: [{ label: 'x.org', url: 'https://x.org' }, { label: 'L', url: 'https://y.org/a' }] });
    expect(hasCard(cleanCard(undefined))).toBe(false);
    expect(cleanCard(EXAMPLE_CARD)).toEqual(EXAMPLE_CARD);
  });
  it('writes a contact a phone can save', () => {
    const v = contactCode({ ...NO_CARD, name: 'Dr Asha, Rao', phone: '+91 1', links: [{ label: 'W', url: 'https://x.org' }] });
    expect(v.split('\r\n')).toEqual(['BEGIN:VCARD', 'VERSION:3.0', 'N:Rao;Dr Asha\\,;;;', 'FN:Dr Asha\\, Rao', 'TEL;TYPE=CELL:+91 1', 'URL:https://x.org', 'END:VCARD']);
    expect(cardCodes(EXAMPLE_CARD).map((x) => x.label)).toEqual(['Website', 'Portfolio', 'LinkedIn', 'ORCID']);
  });
  it('draws a code with its three corner marks, and none for too long a text', () => {
    const qr = qrPath('https://draran.online')!;
    expect(qr.size).toBe(25);
    expect(qr.d.startsWith('M0 0h7v1h-7z')).toBe(true);
    expect(qrPath('മലയാളം')).not.toBeNull();
    expect(qrPath('x'.repeat(5000))).toBeNull();
  });
});

describe('countdown', () => {
  it('puts the nearest first, with later tasks, and drops what is over', () => {
    const list = countdowns(
      [{ id: 'a', title: 'Paper', day: '2027-01-05', from: '2026-12-16' }, { id: 'b', title: 'Old', day: '2026-12-01', from: '2026-11-01' }, { id: 'c', title: 'Now', day: '2026-12-26', from: '2026-12-26' }],
      [{ id: 't', title: 'Report', due: '2026-12-28', done: false }, { id: 'u', title: 'Today', due: '2026-12-26', done: false }, { id: 'v', title: 'Done', due: '2026-12-30', done: true }],
      '2026-12-26',
    );
    expect(list.map((x) => [x.id, x.left])).toEqual([['c', 0], ['t', 2], ['a', 10]]);
    expect(list[2].gone).toBeCloseTo(0.5);
  });
  it('drops damaged dates', () => {
    expect(cleanDates([{ id: 'a', title: 'x', day: '2027-01-05' }, { id: 'a', title: 'twice', day: '2027-01-05' }, { id: 'b', title: '', day: '2027-01-05' }, 7])).toEqual([{ id: 'a', title: 'x', day: '2027-01-05', from: '2027-01-05' }]);
  });
});

describe('set-up', () => {
  it('orders, hides and keeps at least one face', () => {
    expect(shownFaces({ deskOrder: ['card'], deskHidden: ['bloom'] })[0]).toBe('card');
    expect(shownFaces({ deskOrder: [], deskHidden: [...DESK_FACES] })).toEqual(['bloom']);
    expect(shownFaces({ deskOrder: [], deskHidden: ['focus'] }, ['focus'])).toContain('focus');
    expect(moveFace([], 'pair', -1).slice(0, 2)).toEqual(['pair', 'bloom']);
    expect(moveFace([], 'bloom', -1)).toEqual([...DESK_FACES]);
    expect([6, 12, 18, 23].map(faceForHour)).toEqual(['day', 'pair', 'garden', 'numerals']);
  });
  it('cleans the saved settings', () => {
    const s = sanitise({ settings: { deskOrder: ['card', 'zzz', 'card'], deskHidden: [...DESK_FACES], deskCity: 'atlantis', deskCities: ['london', 'x', 'tokyo'], deskPair: ['dial', 'nope'], deskDates: [{ id: 'a', title: 'x', day: '2027-99-05' }], deskCard: 4 } } as never) as { settings: object };
    expect(s.settings).toEqual({ deskOrder: ['card'], deskCities: ['london', 'tokyo'], deskDates: [] });
  });
  it('lays out a month from the chosen first day', () => {
    const { names, cells } = monthCells(new Date(2026, 11, 26), 1);
    expect(names.join('')).toBe('MTWTFSS');
    expect(cells.slice(0, 3)).toEqual([null, 1, 2]);
    expect(cells.length % 7).toBe(0);
  });
  it('names the next alarm only within a day', () => {
    const now = new Date(2026, 11, 26, 22, 0);
    expect(alarmText(new Date(2026, 11, 27, 6, 30).getTime(), now, false)).toBe('Alarm at 6:30 am');
    expect(alarmText(new Date(2026, 11, 28, 6, 30).getTime(), now, false)).toBeNull();
    expect(alarmText(null, now, false)).toBeNull();
  });
});

describe('day bloom', () => {
  const g = (done: number, total: number, minutes = 0) => ({ done, total, minutes });
  it('starts as a bud and opens fully only when everything is done', () => {
    expect(dayBloom(g(0, 3), false)).toMatchObject({ petals: 1, full: false });
    expect(dayBloom(g(3, 3, 25), true)).toMatchObject({ petals: 12, full: true });
    expect(dayBloom(g(0, 0, 15), true).full).toBe(true);
    // 41 of 42 done rounds to twelve petals, but one thing is left.
    expect(dayBloom(g(40, 40), true)).toMatchObject({ petals: 11, full: false });
  });
  it('never closes a petal as things are done', () => {
    let last = 0;
    for (let i = 0; i <= 7; i++) {
      const { petals } = dayBloom(g(i, 7), true);
      expect(petals).toBeGreaterThanOrEqual(last);
      last = petals;
    }
  });
});
