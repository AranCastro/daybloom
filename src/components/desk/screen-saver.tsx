/**
 * The desk clock as the phone's screen saver (modules/daybloom-standby). It runs without an
 * activity, often over the lock screen, so it uses only plain views, shows no task or person's
 * name, and cannot be touched. It draws the face last used on the desk clock, if that needs neither buttons nor names.
 */
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Manrope_400Regular, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BloomFace } from '@/components/desk/bloom-face';
import { EarthFace } from '@/components/desk/earth-face';
import { FINISH, INK, NIGHT_INK } from '@/components/desk/face';
import { PairFace } from '@/components/desk/pair-face';
import { NumeralsFace } from '@/components/desk/numerals-face';
import { useNightLook } from '@/hooks/use-night-look';
import { useNow } from '@/hooks/use-now';
import { driftAt } from '@/lib/desk-clock';
import { alarmText, dimScreen, nextAlarm } from '@/lib/standby';
import { useAppState } from '@/lib/store';
import { refreshWeather } from '@/lib/weather';

export function ScreenSaver() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [fonts, failed] = useFonts({ Fraunces_600SemiBold, Manrope_400Regular, Manrope_700Bold });
  const prefs = useAppState((s) => s.settings);
  const now = useNow('minute');
  const { night } = useNightLook(now, prefs.deskNight);
  useEffect(() => dimScreen(night, true), [night]);
  const ink = night ? NIGHT_INK : INK;
  // Nothing else fetches the weather while the app is closed; a reading is kept for 30 minutes.
  const tenth = Math.floor(now.getMinutes() / 10);
  useEffect(() => {
    if (prefs.liveWeather) void refreshWeather(false);
  }, [prefs.liveWeather, tenth]);
  const color = night ? ink.text : FINISH[prefs.deskFinish].color;
  const drift = driftAt(now);
  // Clear of rounded corners and the camera.
  const pad = Math.min(size.w, size.h) * 0.06;
  const face = { w: size.w - pad * 2, h: size.h - pad * 1.2, now, night, finish: night ? 'ember' : prefs.deskFinish, h24: prefs.clock24, ink, plain: true } as const;
  const line = alarmText(nextAlarm(), now, prefs.clock24);
  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 && (fonts || failed) && (
        <View style={{ position: 'absolute', left: pad + drift.x, top: pad * 0.6 + drift.y, width: face.w, height: face.h }}>
          {prefs.deskFace === 'earth' ? <EarthFace {...face} pin={color} /> : prefs.deskFace === 'pair' ? <PairFace {...face} color={color} hideNames /> : prefs.deskFace === 'numerals' ? <NumeralsFace {...face} line={line} /> : <BloomFace {...face} line={line} />}
        </View>
      )}
    </View>
  );
}
