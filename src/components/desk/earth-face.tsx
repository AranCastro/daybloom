/** Where the sun is shining now, home's sunrise and sunset, and the time in the cities you work with. */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { Globe } from '@/components/desk/globe';
import { Icon, IconName } from '@/components/icons';
import { tap } from '@/components/ui';
import { clockDigits } from '@/lib/desk-clock';
import { cityOf, coordText, dayWord, homeCity, hourText, moonAt, sunDay, sunHeight, timeIn, zoneClock } from '@/lib/earth';
import { useAppState } from '@/lib/store';

export function EarthFace({ w, h, now, night, finish, h24, ink, plain, pin }: Omit<FaceProps, 'line'> & { /** For the screen saver: no buttons. */ plain?: boolean; pin: string }) {
  const chosen = useAppState((s) => s.settings.deskCity);
  const picked = useAppState((s) => s.settings.deskCities);
  // Without a known city the clock is still the phone's own, and the globe turns to its hour.
  const home = homeCity(chosen);
  const cities = picked.flatMap((id) => (id !== home?.id && cityOf(id)) || []);
  const [turned, setTurned] = useState<string | null>(null);
  const centre = cityOf(turned ?? '')?.lon ?? home?.lon ?? -now.getTimezoneOffset() / 4;
  const t = now.getTime();
  const here = home && zoneClock(t, home.tz);
  const text = here ? hourText(here, h24).split(' ')[0] : clockDigits(now, h24);
  const sun = home && sunDay(home, t);
  const moon = moonAt(t);
  const wide = w > h;
  const globe = wide ? Math.min(h * 0.97, w * 0.47) : Math.min(w * 0.94, h * 0.44);
  const room = wide ? w - globe - w * 0.045 : w * 0.88;
  const u = Math.min(wide ? h : h * 0.5, room * 0.86);
  const height = Math.min(u * 0.3, (room * 0.8) / digitsAspect('00:00'));
  const small = Math.max(12, u * 0.04);
  const clock = (ms: number | null) => (ms === null || !home ? null : timeIn(ms, home.tz, h24));
  const [rise, set] = [clock(sun?.rise ?? null), clock(sun?.set ?? null)];
  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column', gap: wide ? w * 0.045 : 10 }]} pointerEvents="box-none">
      <View pointerEvents="none">
        <Globe size={globe} t={t} centre={centre} home={home} cities={cities} pin={pin} dim={night} />
      </View>
      <View style={{ width: room }} pointerEvents="box-none">
        <View pointerEvents="none">
          <Line size={Math.max(17, u * 0.066)} display style={{ color: ink.text }}>
            {home?.name ?? 'Your time'}
          </Line>
          <Digits text={text} height={height} finish={finish} label={here ? hourText(here, h24) : text} plain={plain} />
          <View style={[styles.wrap, { marginTop: u * 0.012 }]}>
            {!sun ? null : rise && set ? (
              <>
                <Fact icon="sunrise" text={rise} say={`Sunrise ${rise}`} size={small * 1.12} ink={ink} />
                <Fact icon="dusk" text={set} say={`Sunset ${set}`} size={small * 1.12} ink={ink} />
                <Fact icon="sun" text={`${Math.floor(sun.light / 60)} h ${sun.light % 60} min`} say={`Daylight ${Math.floor(sun.light / 60)} hours ${sun.light % 60} minutes`} size={small * 1.12} ink={ink} />
              </>
            ) : (
              <Fact icon="sun" text={sun.light ? 'Sun up all day' : 'Sun down all day'} size={small * 1.12} ink={ink} />
            )}
            <Fact icon="moon" text={`${moon.name}, ${Math.round(moon.lit * 100)}%`} say={`${moon.name}, ${Math.round(moon.lit * 100)}% lit`} size={small * 1.12} ink={ink} />
          </View>
        </View>
        <View style={[styles.cities, { marginTop: u * 0.03 }]} pointerEvents="box-none">
          {cities.map((x) => {
            const up = sunHeight(x, t) > -0.833;
            const word = home ? dayWord(t, x.tz, home.tz) : '';
            const time = timeIn(t, x.tz, h24) ?? '';
            return (
              <Pressable
                key={x.id}
                disabled={plain}
                onPress={() => (tap(), setTurned(turned === x.id ? null : x.id))}
                accessibilityRole="button"
                accessibilityState={{ selected: turned === x.id }}
                accessibilityLabel={`${x.name}, ${time}${word ? ` ${word}` : ''}. Turn the globe to it`}
                style={[styles.city, { width: '48.5%', borderColor: turned === x.id ? ink.text : ink.line, backgroundColor: ink.panel, minHeight: Math.max(48, u * 0.14) }]}>
                <Icon name={up ? 'sun' : 'moon'} color={up && !night ? '#F7B23B' : ink.soft} size={Math.max(16, u * 0.05)} />
                <View style={{ flex: 1 }}>
                  <Line size={Math.max(15, u * 0.052)} strong style={{ color: ink.text }}>
                    {time}
                  </Line>
                  <Line size={small} style={{ color: ink.soft }}>
                    {word ? `${x.name}, ${word}` : x.name}
                  </Line>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View pointerEvents="none" style={{ marginTop: u * 0.022 }}>
          <Line size={Math.max(11, small * 0.86)} numberOfLines={2} style={{ color: ink.soft }}>
            {home ? `${coordText(home)}, WGS 84 (EPSG:4326). Pictures: NASA Blue Marble and Black Marble` : 'Choose your city in the clock’s settings for sunrise and sunset. Pictures: NASA Blue Marble and Black Marble'}
          </Line>
        </View>
      </View>
    </View>
  );
}

function Fact({ icon, text, say, size, ink }: { icon: IconName; text: string; say?: string; size: number; ink: FaceProps['ink'] }) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={say ?? text}>
      <Icon name={icon} color={ink.soft} size={size * 1.25} />
      <Line size={size} style={{ color: ink.text }}>
        {text}
      </Line>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cities: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  city: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 4 },
});
