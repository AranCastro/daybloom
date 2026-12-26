/** The hour flower: one petal opens each hour, and a bee flies round it once an hour. */
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { HOUR_ART, HOUR_NIGHT_ART, SKY_ART } from '@/lib/art';
import { clockDigits, longDate, petalsAt, spokenTime } from '@/lib/desk-clock';

export function BloomFace({ w, h, now, night, finish, h24, ink, line, plain }: FaceProps & { /** For the screen saver. */ plain?: boolean }) {
  const wide = w > h;
  const box = wide ? Math.min(h * 0.96, w * 0.48) : Math.min(w * 0.86, h * 0.5);
  const text = clockDigits(now, h24);
  const room = wide ? w - box - w * 0.07 : w * 0.86;
  const height = Math.min((wide ? h : box) * 0.5, room / digitsAspect(text));
  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column', gap: wide ? w * 0.035 : 12 }]} pointerEvents="none">
      <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }} accessible={false}>
        <Image source={(night ? HOUR_NIGHT_ART : HOUR_ART)[petalsAt(now)]} style={{ width: box * 0.83, height: box * 0.83 }} fadeDuration={0} accessible={false} />
        <Bee minute={now.getMinutes()} box={box} night={night} />
      </View>
      <View style={{ alignItems: wide ? 'flex-start' : 'center', width: room }}>
        <Digits text={text} height={height} finish={finish} label={spokenTime(now, h24)} flip={!plain} plain={plain} />
        <Line style={{ color: ink.text, marginLeft: wide ? height * 0.05 : 0 }} display size={Math.max(18, height * 0.17)}>
          {longDate(now)}
        </Line>
        {!!line && (
          <Line style={{ color: ink.soft, marginLeft: wide ? height * 0.05 : 0, marginTop: 6 }} size={Math.max(14, height * 0.115)}>
            {line}
          </Line>
        )}
      </View>
    </View>
  );
}

function Bee({ minute, box, night }: { minute: number; box: number; night: boolean }) {
  const still = useReduceMotion();
  const angle = useSharedValue(minute * 6);
  useEffect(() => {
    if (still) {
      angle.set(minute * 6);
      return;
    }
    // On the hour it flies on past the top instead of all the way back round.
    if (minute === 0 && angle.get() > 180) angle.set(angle.get() - 360);
    angle.set(withTiming(minute * 6, { duration: 1400, easing: Easing.inOut(Easing.cubic) }));
  }, [minute, still, angle]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  const size = box * 0.145;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center' }, spin]}>
      <Image source={SKY_ART.bee} style={{ width: size, height: size, opacity: night ? 0.45 : 1, transform: [{ rotate: '90deg' }] }} fadeDuration={0} accessible={false} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ face: { flex: 1, alignItems: 'center', justifyContent: 'center' } });
