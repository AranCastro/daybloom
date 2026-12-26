/** Two panels side by side, as on a bedside clock radio. Swipe either one up or down to change it. */
import { useEffect, useRef } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line as SvgLine, Path } from 'react-native-svg';

import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { Icon } from '@/components/icons';
import { SKY_ART } from '@/lib/art';
import { streakInfo } from '@/lib/badges';
import { dayKey } from '@/lib/dates';
import { clockDigits, deskTasks, longDate, monthName, spokenTime } from '@/lib/desk-clock';
import { countdowns } from '@/lib/desk-dates';
import { homeCity, moonAt, sunDay, timeIn } from '@/lib/earth';
import { monthCells } from '@/lib/desk-setup';
import { clockText } from '@/lib/routines';
import { DESK_PANELS, DeskPanel, setSettings, useAppState } from '@/lib/store';
import { Sky, useWeather } from '@/lib/weather';

type Half = { s: number; h: number } & Pick<FaceProps, 'now' | 'night' | 'finish' | 'h24' | 'ink'> & { color: string; hideNames: boolean; plain?: boolean };

export function PairFace({ w, h, color, hideNames, onTap, plain, ...rest }: Omit<FaceProps, 'line'> & { color: string; hideNames: boolean; onTap?: () => void; /** For the screen saver: nothing to swipe. */ plain?: boolean }) {
  const pair = useAppState((s) => s.settings.deskPair);
  const wide = w > h;
  const box = wide ? { w: w / 2, h } : { w, h: h * 0.46 };
  const set = (i: 0 | 1, p: DeskPanel) => setSettings({ deskPair: i ? [pair[0], p] : [p, pair[1]] });
  const panel = (p: DeskPanel) => <Panel panel={p} s={Math.min(box.w * 0.86, box.h * 0.94)} h={box.h} color={color} hideNames={hideNames} plain={plain} {...rest} />;
  if (plain) {
    return (
      <View style={[styles.face, { flexDirection: wide ? 'row' : 'column' }]}>
        {pair.map((p, i) => (
          <View key={i} style={[styles.centre, { width: box.w, height: box.h }]}>
            {panel(p)}
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column' }]}>
      {([0, 1] as const).map((i) => (
        <Stack key={i} {...box} side={i} value={pair[i]} ink={rest.ink} onChange={(p) => set(i, p)}>
          {(p) => (
            <Pressable accessible={false} onPress={onTap} style={{ width: box.w, height: box.h, alignItems: 'center', justifyContent: 'center' }}>
              {panel(p)}
            </Pressable>
          )}
        </Stack>
      ))}
    </View>
  );
}

/** One half: a column of panels that settles on one at a time. Only the ones near the view are drawn. */
function Stack({ w, h, side, value, ink, onChange, children }: { w: number; h: number; side: 0 | 1; value: DeskPanel; ink: FaceProps['ink']; onChange: (p: DeskPanel) => void; children: (p: DeskPanel) => React.ReactNode }) {
  const ref = useRef<ScrollView>(null);
  const at = DESK_PANELS.indexOf(value);
  const place = useRef(at);
  useEffect(() => {
    // Placed again when the screen turns, or when the panel is chosen in the settings.
    place.current = at;
    ref.current?.scrollTo({ y: at * h, animated: false });
  }, [at, h]);
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const i = Math.min(DESK_PANELS.length - 1, Math.max(0, Math.round(y / h)));
    if (Math.abs(y - i * h) > 2 || i === place.current) return;
    place.current = i;
    onChange(DESK_PANELS[i]);
  };
  return (
    <View style={{ width: w, height: h }}>
      <ScrollView
        ref={ref}
        style={{ height: h }}
        pagingEnabled
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        contentOffset={{ x: 0, y: at * h }}
        scrollEventThrottle={Platform.OS === 'web' ? 60 : 16}
        onScroll={settle}>
        {DESK_PANELS.map((p, i) => (
          <View key={p} style={{ height: h }} accessibilityElementsHidden={i !== at} importantForAccessibility={i === at ? 'auto' : 'no-hide-descendants'}>
            {Math.abs(i - at) <= 1 && children(p)}
          </View>
        ))}
      </ScrollView>
      <View style={[styles.dots, side ? { right: 0 } : { left: 0 }]} pointerEvents="none">
        {DESK_PANELS.map((p, i) => (
          <View key={p} style={{ width: 4, height: i === at ? 12 : 4, borderRadius: 2, backgroundColor: i === at ? ink.soft : ink.line }} />
        ))}
      </View>
    </View>
  );
}

function Panel({ panel, ...p }: Half & { panel: DeskPanel }) {
  if (panel === 'dial') return <Dial {...p} />;
  if (panel === 'digits') return <Stacked {...p} />;
  if (panel === 'month') return <Month {...p} />;
  if (panel === 'sky') return <SkyArc {...p} />;
  if (panel === 'weather') return <WeatherPanel {...p} />;
  if (panel === 'next') return <Next {...p} />;
  return <Streak {...p} />;
}

/** A dial with a petal for each hour; the petals up to the present hour are in colour. */
function Dial({ s, now, h24, ink, color }: Half) {
  const minutes = now.getMinutes();
  const hour = (now.getHours() % 12) + minutes / 60;
  return (
    <View accessible accessibilityLabel={spokenTime(now, h24)}>
      <Svg width={s} height={s} viewBox="-100 -100 200 200">
        {Array.from({ length: 60 }, (_, i) => i % 5 !== 0 && <Circle key={i} cx={Math.sin(i * 0.10472) * 90} cy={-Math.cos(i * 0.10472) * 90} r={1.1} fill={ink.soft} opacity={0.6} />)}
        {Array.from({ length: 12 }, (_, i) => {
          const past = i <= Math.floor(hour);
          return (
            <G key={i} rotation={i * 30}>
              <Ellipse cx={0} cy={-84} rx={i % 3 ? 5.2 : 7.4} ry={i % 3 ? 11 : 14} fill={past ? color : ink.line} opacity={past ? 0.55 + 0.45 * (i / 11) : 1} />
            </G>
          );
        })}
        <G rotation={hour * 30}>
          <SvgLine x1={0} y1={10} x2={0} y2={-42} stroke={ink.text} strokeWidth={9} strokeLinecap="round" />
        </G>
        <G rotation={minutes * 6}>
          <SvgLine x1={0} y1={14} x2={0} y2={-64} stroke={color} strokeWidth={5.5} strokeLinecap="round" />
        </G>
        <Circle r={6.5} fill={ink.text} />
        <Circle r={2.6} fill="#000000" />
      </Svg>
    </View>
  );
}

function Stacked({ s, now, finish, h24, ink, plain }: Half) {
  const [a, b] = clockDigits(now, h24).split(':');
  const height = Math.min(s * 0.5, (s * 0.92) / digitsAspect('00'));
  return (
    <View style={styles.centre}>
      <Digits text={a} height={height} finish={finish} label={spokenTime(now, h24)} playful plain={plain} />
      <View style={{ marginTop: -height * 0.14 }}>
        <Digits text={b} height={height} finish={finish} label="" playful flip={!plain} plain={plain} />
      </View>
      <Line size={Math.max(13, s * 0.05)} style={{ color: ink.soft }}>
        {longDate(now)}
      </Line>
    </View>
  );
}

function Month({ s, now, ink, color }: Half) {
  const start = useAppState((x) => x.settings.weekStart);
  const dates = useAppState((x) => x.settings.deskDates);
  const tasks = useAppState((x) => x.tasks);
  const marked = new Set(countdowns(dates, tasks, dayKey(now)).map((x) => x.day));
  const { names, cells } = monthCells(now, start);
  // Whole numbers: seven sevenths can add up to a hair more than the width, and the last day would wrap.
  const cell = Math.floor(s / 7);
  const row = Math.min(cell, (s * 0.8) / (cells.length / 7 + 1));
  const size = Math.max(11, Math.min(cell, row) * 0.46);
  return (
    <View style={{ width: s }} accessible accessibilityLabel={longDate(now)}>
      <Line size={Math.max(18, s * 0.085)} display style={{ color, marginLeft: cell * 0.22 }}>
        {`${monthName(now)} ${now.getFullYear()}`}
      </Line>
      <View style={styles.grid}>
        {names.map((n, i) => (
          <View key={`n${i}`} style={[styles.centre, { width: cell, height: row * 0.8 }]}>
            <Line size={size * 0.84} strong style={{ color: ink.soft }}>
              {n}
            </Line>
          </View>
        ))}
        {cells.map((d, i) => {
          const today = d === now.getDate();
          const mark = d !== null && marked.has(dayKey(new Date(now.getFullYear(), now.getMonth(), d)));
          return (
            <View key={i} style={[styles.centre, { width: cell, height: row }]}>
              {d !== null && (
                <View style={[styles.centre, { width: row * 0.88, height: row * 0.88, borderRadius: row, backgroundColor: today ? color : 'transparent' }]}>
                  <Line size={size} strong={today} style={{ color: today ? '#16130F' : d < now.getDate() ? ink.soft : ink.text }}>
                    {d}
                  </Line>
                  {mark && <View style={{ position: 'absolute', bottom: 1, width: 4, height: 4, borderRadius: 2, backgroundColor: today ? '#16130F' : color }} />}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** The sun on its way from rise to set, and tonight's moon. */
function SkyArc({ s, now, h24, ink, color, night }: Half) {
  const chosen = useAppState((x) => x.settings.deskCity);
  const home = homeCity(chosen);
  const t = now.getTime();
  const sun = home && sunDay(home, t);
  const moon = moonAt(t);
  const gone = !sun ? -1 : sun.rise !== null && sun.set !== null ? (t - sun.rise) / (sun.set - sun.rise) : sun.light ? 0.5 : -1;
  const up = gone >= 0 && gone <= 1;
  const a = Math.PI * (1 - gone);
  const say = (ms: number | null) => (ms === null || !home ? '' : (timeIn(ms, home.tz, h24) ?? ''));
  return (
    <View style={[styles.centre, { width: s }]}>
      <Svg width={s} height={s * 0.5} viewBox="0 0 200 100">
        <Path d="M16 92 A84 84 0 0 1 184 92" fill="none" stroke={ink.line} strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" />
        {up && <Path d={`M16 92 A84 84 0 0 1 ${100 + 84 * Math.cos(a)} ${92 - 84 * Math.sin(a)}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />}
        <SvgLine x1={4} y1={92} x2={196} y2={92} stroke={ink.line} strokeWidth={1.5} />
        {up && <Circle cx={100 + 84 * Math.cos(a)} cy={92 - 84 * Math.sin(a)} r={9} fill={night ? color : '#FFC23D'} />}
      </Svg>
      <View style={styles.ends}>
        <Line size={Math.max(14, s * 0.056)} strong style={{ color: ink.text }}>
          {say(sun?.rise ?? null)}
        </Line>
        <Line size={Math.max(14, s * 0.056)} strong style={{ color: ink.text }}>
          {say(sun?.set ?? null)}
        </Line>
      </View>
      <View style={[styles.row, { gap: s * 0.05, marginTop: s * 0.045 }]}>
        <MoonDisc size={s * 0.24} phase={moon.phase} dim={night} />
        <View>
          <Line size={Math.max(16, s * 0.07)} display style={{ color: ink.text }}>
            {moon.name}
          </Line>
          <Line size={Math.max(13, s * 0.05)} style={{ color: ink.soft }}>
            {`${Math.round(moon.lit * 100)}% lit`}
          </Line>
          <Line size={Math.max(13, s * 0.05)} style={{ color: ink.soft }}>
            {sun && home ? `${Math.floor(sun.light / 60)} h ${sun.light % 60} min of day in ${home.name}` : 'Choose your city for the sun'}
          </Line>
        </View>
      </View>
    </View>
  );
}

/** The moon with its dark part shaded, as seen from the northern half of the world. */
function MoonDisc({ size, phase, dim }: { size: number; phase: number; dim: boolean }) {
  // The edge of the shadow is half an ellipse, narrow at the quarters and round at new and full.
  const k = Math.cos(phase * 2 * Math.PI);
  const waxing = phase < 0.5;
  const dark = `M0 -50 A50 50 0 0 ${waxing ? 0 : 1} 0 50 A${Math.max(0.01, Math.abs(k) * 50).toFixed(2)} 50 0 0 ${waxing === k > 0 ? 0 : 1} 0 -50 Z`;
  return (
    <View style={{ width: size, height: size, opacity: dim ? 0.5 : 1 }}>
      <Image source={SKY_ART.moon} style={{ width: size, height: size }} fadeDuration={0} accessible={false} />
      <Svg width={size} height={size} viewBox="-52 -52 104 104" style={StyleSheet.absoluteFill}>
        <Path d={dark} fill="#05060C" opacity={0.88} />
      </Svg>
    </View>
  );
}

const SKY_WORD: Record<Sky, string> = { clear: 'Clear', cloudy: 'Cloudy', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', storm: 'Thunder' };
const STALE_MS = 3 * 3_600_000;
function WeatherPanel({ s, now, ink, night, color }: Half) {
  const on = useAppState((x) => x.settings.liveWeather);
  const latest = useWeather(on);
  // An old reading says nothing about now; the clock may have stood for days without a connection.
  const weather = latest && now.getTime() - latest.at < STALE_MS ? latest : null;
  if (!weather) {
    return (
      <View style={[styles.centre, { width: s, gap: 6 }]}>
        <Image source={SKY_ART.cloud} style={{ width: s * 0.5, height: s * 0.31, opacity: night ? 0.4 : 1 }} fadeDuration={0} accessible={false} />
        <Line size={Math.max(17, s * 0.075)} display style={{ color: ink.text }}>
          {on ? 'No reading yet' : 'Weather is off'}
        </Line>
        <Line size={Math.max(13, s * 0.05)} numberOfLines={3} style={{ color: ink.soft, textAlign: 'center' }}>
          {on ? 'It comes with the next connection.' : 'Turn on Live weather in Settings to see it here and in the garden.'}
        </Line>
      </View>
    );
  }
  const clear = weather.sky === 'clear';
  const art = clear ? (weather.isDay ? SKY_ART.sun : SKY_ART.moon) : weather.sky === 'cloudy' || weather.sky === 'fog' ? SKY_ART.cloud : SKY_ART.cloudDark;
  return (
    <View style={styles.centre} accessible accessibilityLabel={`${weather.temp} degrees, ${SKY_WORD[weather.sky]}${weather.rain === undefined ? '' : `, ${weather.rain}% chance of rain today`}`}>
      <Image source={art} style={{ width: s * (clear ? 0.42 : 0.6), height: s * (clear ? 0.42 : 0.375), opacity: night ? 0.4 : 1 }} fadeDuration={0} accessible={false} />
      <Line size={s * 0.3} display style={{ color: ink.text, marginLeft: s * 0.07 }}>
        {`${weather.temp}°`}
      </Line>
      <Line size={Math.max(16, s * 0.07)} style={{ color: ink.soft }}>
        {weather.high !== undefined && weather.low !== undefined ? `${SKY_WORD[weather.sky]}, ${weather.high}° to ${weather.low}°` : SKY_WORD[weather.sky]}
      </Line>
      {weather.rain !== undefined && (
        <Line size={Math.max(14, s * 0.056)} strong style={{ color: weather.rain >= 40 ? color : ink.soft }}>
          {weather.rain >= 40 ? `Take an umbrella: ${weather.rain}% chance of rain` : `${weather.rain}% chance of rain today`}
        </Line>
      )}
    </View>
  );
}

function Next({ s, now, ink, color, hideNames, plain }: Half) {
  const tasks = useAppState((x) => x.tasks);
  const today = dayKey(now);
  const open = deskTasks(tasks, today);
  const list = hideNames ? [] : open.slice(0, 4);
  return (
    <View style={{ width: s, gap: s * 0.03 }}>
      <Line size={Math.max(18, s * 0.085)} display style={{ color }}>
        {open.length ? `${open.length} left today` : 'Nothing left today'}
      </Line>
      {list.map((x) => (
        <View key={x.id} style={[styles.row, { gap: 10 }]}>
          <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: color, opacity: x.quadrant === 1 ? 1 : 0.4 }} />
          <View style={{ flex: 1 }}>
            <Line size={Math.max(15, s * 0.06)} strong style={{ color: ink.text }}>
              {x.title}
            </Line>
            {(x.at && x.due === today) || (x.due && x.due < today) ? (
              <Line size={Math.max(12, s * 0.045)} style={{ color: ink.soft }}>
                {x.due < today ? 'Late' : clockText(x.at!)}
              </Line>
            ) : null}
          </View>
        </View>
      ))}
      {open.length > list.length && (
        <Line size={Math.max(12, s * 0.045)} style={{ color: ink.soft }}>
          {hideNames ? plain ? 'Open Daybloom to see them' : 'Names are hidden while the app lock is on' : `and ${open.length - list.length} more`}
        </Line>
      )}
    </View>
  );
}

function Streak({ s, now, ink, night }: Half) {
  const checkins = useAppState((x) => x.checkins);
  const sessions = useAppState((x) => x.focus.sessions);
  const today = dayKey(now);
  const days = streakInfo(checkins, today).current;
  const focus = sessions.filter((x) => dayKey(new Date(x.at)) === today).reduce((n, x) => n + x.minutes, 0);
  return (
    <View style={styles.centre}>
      <Image source={SKY_ART.flame} style={{ width: s * 0.4, height: s * 0.467, opacity: night ? 0.45 : 1 }} fadeDuration={0} accessible={false} />
      <Line size={Math.max(20, s * 0.11)} display style={{ color: ink.text }}>
        {days === 1 ? '1 day in a row' : `${days} days in a row`}
      </Line>
      <View style={[styles.row, { gap: 6 }]}>
        <Icon name="clock" color={ink.soft} size={Math.max(14, s * 0.055)} />
        <Line size={Math.max(14, s * 0.056)} style={{ color: ink.soft }}>
          {focus ? `${focus} min of focus today` : 'No focus time yet today'}
        </Line>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  ends: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  dots: { position: 'absolute', top: 0, bottom: 0, width: 8, alignItems: 'center', justifyContent: 'center', gap: 5 },
});
