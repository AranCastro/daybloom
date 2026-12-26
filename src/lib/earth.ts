/**
 * The Earth face's sums: where the sun stands, sunrise and sunset, the moon's phase, the clocks of
 * other cities, and the day and night line on the globe. All worked out on the phone, offline.
 * Latitudes and longitudes are decimal degrees, WGS 84 (EPSG:4326).
 *
 * Sun: the low-precision formulas of the Astronomical Almanac (about 0.01 degree). Moon: the main
 * terms of the phase angle in J. Meeus, Astronomical Algorithms, ch. 48. Good to a minute or two.
 */
export type City = { id: string; name: string; tz: string; lat: number; lon: number };
const c = (id: string, name: string, tz: string, lat: number, lon: number): City => ({ id, name, tz, lat, lon });
const IST = 'Asia/Kolkata';

export const CITIES: readonly City[] = [
  c('kochi', 'Kochi', IST, 9.93, 76.27),
  c('ahmedabad', 'Ahmedabad', IST, 23.02, 72.57),
  c('bengaluru', 'Bengaluru', IST, 12.97, 77.59),
  c('bhopal', 'Bhopal', IST, 23.26, 77.41),
  c('bhubaneswar', 'Bhubaneswar', IST, 20.3, 85.82),
  c('chennai', 'Chennai', IST, 13.08, 80.27),
  c('chidambaram', 'Chidambaram', IST, 11.4, 79.69),
  c('coimbatore', 'Coimbatore', IST, 11.02, 76.96),
  c('dehradun', 'Dehradun', IST, 30.32, 78.03),
  c('delhi', 'New Delhi', IST, 28.61, 77.21),
  c('guwahati', 'Guwahati', IST, 26.14, 91.74),
  c('hyderabad', 'Hyderabad', IST, 17.39, 78.49),
  c('jaipur', 'Jaipur', IST, 26.91, 75.79),
  c('kanyakumari', 'Kanniyakumari', IST, 8.08, 77.54),
  c('kolkata', 'Kolkata', IST, 22.57, 88.36),
  c('kozhikode', 'Kozhikode', IST, 11.26, 75.78),
  c('lucknow', 'Lucknow', IST, 26.85, 80.95),
  c('madurai', 'Madurai', IST, 9.93, 78.12),
  c('mumbai', 'Mumbai', IST, 19.08, 72.88),
  c('nagpur', 'Nagpur', IST, 21.15, 79.09),
  c('pune', 'Pune', IST, 18.52, 73.86),
  c('srinagar', 'Srinagar', IST, 34.08, 74.8),
  c('thiruvananthapuram', 'Thiruvananthapuram', IST, 8.52, 76.94),
  c('tiruchirappalli', 'Tiruchirappalli', IST, 10.79, 78.7),
  c('visakhapatnam', 'Visakhapatnam', IST, 17.69, 83.22),
  c('abudhabi', 'Abu Dhabi', 'Asia/Dubai', 24.45, 54.38),
  c('accra', 'Accra', 'Africa/Accra', 5.6, -0.19),
  c('addisababa', 'Addis Ababa', 'Africa/Addis_Ababa', 9.03, 38.74),
  c('amsterdam', 'Amsterdam', 'Europe/Amsterdam', 52.37, 4.9),
  c('athens', 'Athens', 'Europe/Athens', 37.98, 23.73),
  c('auckland', 'Auckland', 'Pacific/Auckland', -36.85, 174.76),
  c('bangkok', 'Bangkok', 'Asia/Bangkok', 13.76, 100.5),
  c('beijing', 'Beijing', 'Asia/Shanghai', 39.9, 116.41),
  c('berlin', 'Berlin', 'Europe/Berlin', 52.52, 13.41),
  c('buenosaires', 'Buenos Aires', 'America/Argentina/Buenos_Aires', -34.6, -58.38),
  c('cairo', 'Cairo', 'Africa/Cairo', 30.04, 31.24),
  c('capetown', 'Cape Town', 'Africa/Johannesburg', -33.92, 18.42),
  c('chicago', 'Chicago', 'America/Chicago', 41.88, -87.63),
  c('colombo', 'Colombo', 'Asia/Colombo', 6.93, 79.86),
  c('denver', 'Denver', 'America/Denver', 39.74, -104.99),
  c('dhaka', 'Dhaka', 'Asia/Dhaka', 23.81, 90.41),
  c('doha', 'Doha', 'Asia/Qatar', 25.29, 51.53),
  c('dubai', 'Dubai', 'Asia/Dubai', 25.2, 55.27),
  c('dublin', 'Dublin', 'Europe/Dublin', 53.35, -6.26),
  c('hongkong', 'Hong Kong', 'Asia/Hong_Kong', 22.32, 114.17),
  c('honolulu', 'Honolulu', 'Pacific/Honolulu', 21.31, -157.86),
  c('istanbul', 'Istanbul', 'Europe/Istanbul', 41.01, 28.98),
  c('jakarta', 'Jakarta', 'Asia/Jakarta', -6.21, 106.85),
  c('johannesburg', 'Johannesburg', 'Africa/Johannesburg', -26.2, 28.05),
  c('kathmandu', 'Kathmandu', 'Asia/Kathmandu', 27.72, 85.32),
  c('kualalumpur', 'Kuala Lumpur', 'Asia/Kuala_Lumpur', 3.14, 101.69),
  c('kuwait', 'Kuwait City', 'Asia/Kuwait', 29.38, 47.99),
  c('lagos', 'Lagos', 'Africa/Lagos', 6.52, 3.38),
  c('lima', 'Lima', 'America/Lima', -12.05, -77.04),
  c('lisbon', 'Lisbon', 'Europe/Lisbon', 38.72, -9.14),
  c('london', 'London', 'Europe/London', 51.51, -0.13),
  c('losangeles', 'Los Angeles', 'America/Los_Angeles', 34.05, -118.24),
  c('madrid', 'Madrid', 'Europe/Madrid', 40.42, -3.7),
  c('male', 'Male', 'Indian/Maldives', 4.18, 73.51),
  c('manila', 'Manila', 'Asia/Manila', 14.6, 120.98),
  c('melbourne', 'Melbourne', 'Australia/Melbourne', -37.81, 144.96),
  c('mexicocity', 'Mexico City', 'America/Mexico_City', 19.43, -99.13),
  c('moscow', 'Moscow', 'Europe/Moscow', 55.76, 37.62),
  c('muscat', 'Muscat', 'Asia/Muscat', 23.59, 58.41),
  c('nairobi', 'Nairobi', 'Africa/Nairobi', -1.29, 36.82),
  c('newyork', 'New York', 'America/New_York', 40.71, -74.01),
  c('oslo', 'Oslo', 'Europe/Oslo', 59.91, 10.75),
  c('paris', 'Paris', 'Europe/Paris', 48.86, 2.35),
  c('perth', 'Perth', 'Australia/Perth', -31.95, 115.86),
  c('reykjavik', 'Reykjavik', 'Atlantic/Reykjavik', 64.15, -21.94),
  c('riyadh', 'Riyadh', 'Asia/Riyadh', 24.71, 46.68),
  c('rome', 'Rome', 'Europe/Rome', 41.9, 12.5),
  c('santiago', 'Santiago', 'America/Santiago', -33.45, -70.67),
  c('saopaulo', 'Sao Paulo', 'America/Sao_Paulo', -23.55, -46.63),
  c('seoul', 'Seoul', 'Asia/Seoul', 37.57, 126.98),
  c('singapore', 'Singapore', 'Asia/Singapore', 1.35, 103.82),
  c('stockholm', 'Stockholm', 'Europe/Stockholm', 59.33, 18.07),
  c('sydney', 'Sydney', 'Australia/Sydney', -33.87, 151.21),
  c('tokyo', 'Tokyo', 'Asia/Tokyo', 35.68, 139.69),
  c('toronto', 'Toronto', 'America/Toronto', 43.65, -79.38),
  c('vancouver', 'Vancouver', 'America/Vancouver', 49.28, -123.12),
  c('zurich', 'Zurich', 'Europe/Zurich', 47.38, 8.54),
];
const BY_ID = new Map(CITIES.map((x) => [x.id, x]));
export const cityOf = (id: string): City | undefined => BY_ID.get(id);
export const isCity = (id: unknown): id is string => typeof id === 'string' && BY_ID.has(id);
/** Clocks beside the home city's. */
export const MAX_CITIES = 4;

/** The city chosen in the settings, or the first listed one in the phone's own time zone. Null if none is: never a guess from another zone. */
export function homeCity(chosen: string | null, zone = phoneZone()): City | null {
  // India's zone still answers to its old name on some phones.
  const tz = zone === 'Asia/Calcutta' ? IST : zone;
  return cityOf(chosen ?? '') ?? CITIES.find((x) => x.tz === tz) ?? null;
}
function phoneZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return '';
  }
}

const DAY_MS = 86_400_000;
const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const turn = (d: number) => ((d % 360) + 360) % 360;
const half = (d: number) => turn(d + 180) - 180;
const sinceJ2000 = (t: number) => t / DAY_MS + 2440587.5 - 2451545;

/** Where the sun is overhead at `t` (ms), and how far a sundial runs ahead of the clock, in minutes. */
export function sunAt(t: number): { lat: number; lon: number; ahead: number } {
  const n = sinceJ2000(t);
  const mean = turn(280.46 + 0.9856474 * n);
  const g = turn(357.528 + 0.9856003 * n);
  const long = mean + 1.915 * sin(g) + 0.02 * sin(2 * g);
  const tilt = 23.439 - 0.0000004 * n;
  const lat = Math.asin(sin(tilt) * sin(long)) / RAD;
  const ra = Math.atan2(cos(tilt) * sin(long), cos(long)) / RAD;
  const ahead = half(mean - ra) * 4;
  const utc = ((t % DAY_MS) + DAY_MS) % DAY_MS / 60_000;
  return { lat, lon: half((720 - utc - ahead) / 4), ahead };
}

/** Height of the sun above the horizon, in degrees. */
export function sunHeight(at: { lat: number; lon: number }, t: number): number {
  const s = sunAt(t);
  return Math.asin(sin(at.lat) * sin(s.lat) + cos(at.lat) * cos(s.lat) * cos(at.lon - s.lon)) / RAD;
}

export type SunDay = { rise: number | null; set: number | null; noon: number; /** Minutes of daylight. */ light: number };
/** Sunrise and sunset of the solar day around `t`. Both are null under the midnight sun or in polar night. */
export function sunDay(at: { lat: number; lon: number }, t: number): SunDay {
  const midnight = Math.floor(t / DAY_MS) * DAY_MS;
  const noonOf = (day: number) => day + (720 - 4 * at.lon - sunAt(day + DAY_MS / 2).ahead) * 60_000;
  const noon = [-1, 0, 1].map((d) => noonOf(midnight + d * DAY_MS)).reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
  // The disc's upper edge on the horizon, with the usual bending of light by the air.
  const edge = (from: number, dir: 1 | -1): number | null => {
    let x = from;
    for (let i = 0; i < 4; i++) {
      const dec = sunAt(x).lat;
      const k = (sin(-0.833) - sin(at.lat) * sin(dec)) / (cos(at.lat) * cos(dec));
      if (Math.abs(k) > 1) return null;
      x = noon + dir * (Math.acos(k) / RAD) * 4 * 60_000;
    }
    return x;
  };
  const rise = edge(noon - DAY_MS / 4, -1);
  const set = edge(noon + DAY_MS / 4, 1);
  const light = rise !== null && set !== null ? Math.round((set - rise) / 60_000) : sunHeight(at, noon) > 0 ? 1440 : 0;
  return { rise: rise !== null && set !== null ? rise : null, set: rise !== null && set !== null ? set : null, noon, light };
}

export type Moon = { /** 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */ phase: number; /** Share of the disc that is lit. */ lit: number; name: string };
export function moonAt(t: number): Moon {
  const T = sinceJ2000(t) / 36525;
  const D = turn(297.8501921 + 445267.1114034 * T);
  const M = turn(357.5291092 + 35999.0502909 * T);
  const m = turn(134.9633964 + 477198.8675055 * T);
  const away = turn(D + 6.289 * sin(m) - 2.1 * sin(M) + 1.274 * sin(2 * D - m) + 0.658 * sin(2 * D) + 0.214 * sin(2 * m) + 0.11 * sin(D));
  const phase = away / 360;
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  // The four named moments last about a day each side; the stretches between fill the rest.
  const near = Math.round(phase * 4) % 4;
  const off = Math.abs(half(away - near * 90));
  return { phase, lit: (1 - cos(away)) / 2, name: off < 7 ? names[near * 2] : names[Math.floor(phase * 4) * 2 + 1] };
}

const formats = new Map<string, Intl.DateTimeFormat>();
/** The wall clock in another zone, or null if the phone does not know the zone. */
export function zoneClock(t: number, tz: string): { hour: number; minute: number; day: number } | null {
  try {
    let f = formats.get(tz);
    if (!f) formats.set(tz, (f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hourCycle: 'h23' })));
    const p: Record<string, number> = {};
    for (const x of f.formatToParts(new Date(t))) p[x.type] = Number(x.value);
    if (![p.hour, p.minute, p.day, p.month, p.year].every(Number.isFinite)) return null;
    return { hour: p.hour % 24, minute: p.minute, day: Date.UTC(p.year, p.month - 1, p.day) / DAY_MS };
  } catch {
    return null;
  }
}

/** "6:40 am" or "06:40". */
export function hourText(x: { hour: number; minute: number }, h24: boolean): string {
  const mm = String(x.minute).padStart(2, '0');
  return h24 ? `${String(x.hour).padStart(2, '0')}:${mm}` : `${x.hour % 12 || 12}:${mm} ${x.hour < 12 ? 'am' : 'pm'}`;
}
export function timeIn(t: number, tz: string, h24: boolean): string | null {
  const x = zoneClock(t, tz);
  return x && hourText(x, h24);
}
/** How another city's day compares with home's. */
export function dayWord(t: number, tz: string, home: string): string | null {
  const [a, b] = [zoneClock(t, tz), zoneClock(t, home)];
  if (!a || !b || a.day === b.day) return null;
  return a.day > b.day ? 'tomorrow' : 'yesterday';
}

/** "9.93° N, 76.27° E" */
export function coordText(at: { lat: number; lon: number }): string {
  return `${Math.abs(at.lat).toFixed(2)}° ${at.lat < 0 ? 'S' : 'N'}, ${Math.abs(at.lon).toFixed(2)}° ${at.lon < 0 ? 'W' : 'E'}`;
}

/* The globe: an orthographic view from above 15° N, as in scripts/3d/globe.py. */
export const VIEW_LAT = 15;
/** Degrees of longitude from one picture to the next. */
const GLOBE_STEP = 20;
/** The picture whose centre is nearest to a longitude. */
export const globeView = (lon: number): number => (Math.round(turn(lon) / GLOBE_STEP) * GLOBE_STEP) % 360;

/** A place on a globe of radius 1: `x` to the right, `y` up, `z` towards you (behind the globe below 0). */
export function onGlobe(at: { lat: number; lon: number }, view: number): { x: number; y: number; z: number } {
  const d = at.lon - view;
  return {
    x: cos(at.lat) * sin(d),
    y: cos(VIEW_LAT) * sin(at.lat) - sin(VIEW_LAT) * cos(at.lat) * cos(d),
    z: sin(VIEW_LAT) * sin(at.lat) + cos(VIEW_LAT) * cos(at.lat) * cos(d),
  };
}

type V = { x: number; y: number; z: number };
const cross = (a: V, b: V): V => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const unit = (a: V): V => {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};

/**
 * Outline of the part of the visible globe where the sun is lower than `limit` degrees, as an SVG
 * path on a disc of radius `r` centred on (`cx`, `cy`). Null if there is none in view.
 */
export function nightPath(t: number, view: number, limit: number, r: number, cx: number, cy: number): string | null {
  const s = sunAt(t);
  const dark = onGlobe({ lat: -s.lat, lon: s.lon + 180 }, view);
  const reach = 90 + limit;
  const u = unit(cross(dark, Math.abs(dark.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 }));
  const v = cross(dark, u);
  const N = 180;
  const ring = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * 360;
    const k = (p: 'x' | 'y' | 'z') => cos(reach) * dark[p] + sin(reach) * (cos(a) * u[p] + sin(a) * v[p]);
    return { x: k('x'), y: k('y'), z: k('z') };
  });
  const at = (p: { x: number; y: number }) => `${(cx + p.x * r).toFixed(1)} ${(cy - p.y * r).toFixed(1)}`;
  const isDark = (x: number, y: number, z = 0) => x * dark.x + y * dark.y + z * dark.z > cos(reach);
  const rim = (from: number, to: number) => Array.from({ length: 61 }, (_, i) => ({ x: Math.cos(from + ((to - from) * i) / 60), y: Math.sin(from + ((to - from) * i) / 60) }));
  const path = (pts: { x: number; y: number }[]) => `M${pts.map(at).join(' L')} Z`;
  const seen = ring.filter((p) => p.z >= 0).length;
  if (seen === 0) return isDark(0, 0, 1) ? path(rim(0, 2 * Math.PI)) : null;
  if (seen === N) return path(ring);
  // Start where the ring comes into view, follow it across, then return along the rim on the dark side.
  const start = ring.findIndex((p, i) => p.z >= 0 && ring[(i + N - 1) % N].z < 0);
  const front: V[] = [];
  for (let i = 0; i < N && ring[(start + i) % N].z >= 0; i++) front.push(ring[(start + i) % N]);
  const a = Math.atan2(front[front.length - 1].y, front[front.length - 1].x);
  let b = Math.atan2(front[0].y, front[0].x);
  while (b < a) b += 2 * Math.PI;
  const mid = (a + b) / 2;
  return path([...front, ...(isDark(Math.cos(mid), Math.sin(mid)) ? rim(a, b) : rim(a, b - 2 * Math.PI))]);
}
