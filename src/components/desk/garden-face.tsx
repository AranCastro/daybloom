/** Your own flowers under the real sky of the hour. The rows slide at their own speeds as you swipe, which gives depth. */
import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { Flower } from '@/components/flower';
import { SKY_ART } from '@/lib/art';
import { clockDigits, longDate, skyColors, skyOrb, spokenTime } from '@/lib/desk-clock';
import { flowerOf } from '@/lib/flowers';
import { useAppState } from '@/lib/store';

/**
 * Back to front: how many flowers, their size, how fast they slide, and their hill: its height
 * and roll (as shares of the screen height), where the roll starts and its colours.
 */
const ROWS = [
  { n: 9, size: 0.18, speed: 0.12, top: 0.25, roll: 0.04, start: 0.6, hill: ['#9AD089', '#62A85F'] },
  { n: 8, size: 0.25, speed: 0.26, top: 0.14, roll: 0.035, start: 3.4, hill: ['#74BC6C', '#43904E'] },
  { n: 6, size: 0.33, speed: 0.46, top: 0.03, roll: 0.025, start: 5.2, hill: ['#55A65B', '#256B3C'] },
] as const;
type HillRow = (typeof ROWS)[number];
/** Height of a hill at `x` (0 to 1 across the screen; the hills run on past both edges). */
const hillAt = (r: HillRow, x: number) => r.top + r.roll * Math.sin(r.start + x * 4.4);
const OVER = 0.5;
function hillPath(r: HillRow, w: number, h: number): string {
  const steps = 28;
  const pts = Array.from({ length: steps + 1 }, (_, i) => {
    const x = -OVER + (i / steps) * (1 + OVER * 2);
    return `${((x + OVER) * w).toFixed(1)} ${(h * (1 - hillAt(r, x))).toFixed(1)}`;
  });
  return `M0 ${h} L${pts.join(' L')} L${w * (1 + OVER * 2)} ${h} Z`;
}

export function GardenFace({ w, h, now, night, h24, ink, line, scroll, at, drift }: FaceProps & { drift: { x: number; y: number }; scroll: SharedValue<number>; at: number }) {
  const garden = useAppState((s) => s.garden);
  const orb = skyOrb(now);
  const dark = orb.body === 'moon';
  const wide = w > h;
  const text = clockDigits(now, h24);
  const height = Math.min(h * (wide ? 0.38 : 0.2), (w * 0.8) / digitsAspect(text));
  const orbSize = Math.min(w, h) * 0.24;
  const minute = now.getMinutes();
  const date = [styles.date, night && { color: ink.text }];
  let used = 0;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={skyColors(now)} locations={[0, 0.82]} style={StyleSheet.absoluteFill} />
      {dark && <Stars w={w} h={h} />}
      <Image
        source={SKY_ART[orb.body]}
        style={{ position: 'absolute', width: orbSize, height: orbSize, left: orb.x * (w - orbSize * 1.3) + orbSize * 0.15, top: h * (0.5 - 0.5 * orb.y) }}
        fadeDuration={0}
        accessible={false}
      />
      {[0.06, 0.62].map((x, i) => {
        const cw = Math.min(w, h) * [0.4, 0.3][i];
        return (
          <Image
            key={i}
            source={dark ? SKY_ART.cloudDark : SKY_ART.cloud}
            style={{ position: 'absolute', width: cw, height: cw * 0.625, left: x * w + (minute / 60) * w * 0.22, top: h * [0.3, 0.06][i], opacity: dark ? 0.5 : 0.92 }}
            fadeDuration={0}
            accessible={false}
          />
        );
      })}
      {ROWS.map((row, r) => {
        const from = used;
        used += row.n;
        // Newest in front, so today's flower stands closest.
        const back = ROWS.slice(r + 1).reduce((n, x) => n + x.n, 0);
        const blooms = garden.slice(back, back + row.n);
        return (
          <Row key={r} scroll={scroll} rest={at * w} speed={row.speed}>
            <Svg width={w * (1 + OVER * 2)} height={h} style={{ position: 'absolute', left: -w * OVER, top: 0 }}>
              <Defs>
                <SvgGradient id={`hill${r}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={row.hill[0]} />
                  <Stop offset="1" stopColor={row.hill[1]} />
                </SvgGradient>
              </Defs>
              <Path d={hillPath(row, w, h)} fill={`url(#hill${r})`} />
            </Svg>
            {blooms.map((b, i) => {
              const size = h * (wide ? 1 : 0.55) * row.size;
              // Unequal gaps, the same on every render.
              const nudge = (((from + i) * 37) % 11) / 11 - 0.5;
              const x = (i + 0.5 + nudge * 0.5) / Math.max(blooms.length, wide ? 5 : 4);
              return (
                <View key={b.id} style={{ position: 'absolute', left: x * w - size / 2, bottom: h * (hillAt(row, x) - 0.03 + nudge * 0.02) - size * 0.05, transform: [{ rotate: `${nudge * 9}deg` }] }}>
                  <Flower kind={flowerOf(b.flower)} size={size} stem />
                </View>
              );
            })}
          </Row>
        );
      })}
      {dark && <LinearGradient colors={['rgba(8,12,40,0)', 'rgba(8,12,40,0.58)']} locations={[0.48, 0.64]} style={StyleSheet.absoluteFill} />}
      {/* For a dark bedroom: the garden is barely there and the time is red. */}
      {night && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.8)' }]} />}
      <View style={[styles.clock, { top: h * (wide ? 0.09 : 0.13), transform: [{ translateX: drift.x }, { translateY: drift.y }] }]}>
        <Digits text={text} height={height} finish={night ? 'ember' : 'jasmine'} label={spokenTime(now, h24)} flip />
        <Line size={Math.max(16, height * 0.15)} display style={date}>
          {longDate(now)}
        </Line>
        {garden.length === 0 && (
          <Line size={Math.max(14, height * 0.11)} strong style={date}>
            The flowers you grow will stand on these hills
          </Line>
        )}
        {!!line && (
          <Line size={Math.max(14, height * 0.11)} strong style={date}>
            {line}
          </Line>
        )}
      </View>
    </View>
  );
}

function Row({ scroll, rest, speed, children }: { scroll: SharedValue<number>; rest: number; speed: number; children: React.ReactNode }) {
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (rest - scroll.get()) * speed }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, slide]}>{children}</Animated.View>;
}

function Stars({ w, h }: { w: number; h: number }) {
  return (
    <>
      {Array.from({ length: 34 }, (_, i) => {
        const s = i % 5 === 0 ? 3 : i % 2 ? 1.5 : 2;
        return <View key={i} style={{ position: 'absolute', left: ((i * 61.8) % 100) * 0.01 * w, top: ((i * 37.3) % 60) * 0.01 * h, width: s, height: s, borderRadius: s, backgroundColor: '#FFF6D8', opacity: 0.35 + (i % 4) * 0.18 }} />;
      })}
    </>
  );
}

const styles = StyleSheet.create({
  clock: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  date: { color: '#FFFFFF', textShadowColor: 'rgba(10,20,50,0.45)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
});
