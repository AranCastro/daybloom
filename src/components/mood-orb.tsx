import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useAppActive } from '@/hooks/use-app-active';
import { MOOD_ART } from '@/lib/art';
import { Mood } from '@/lib/moods';
import { useReduceMotion } from '@/hooks/use-reduce-motion';

type Props = { mood: Mood; size: number; breathe?: boolean; face?: boolean };

export function MoodOrb({ mood, size, breathe = false, face = true }: Props) {
  const s = useSharedValue(1);

  // Breathe only while this screen is on show and the app is open. Tabs stay mounted, so an
  // endless animation would otherwise keep the phone redrawing (and warm) on every other screen.
  const focused = useIsFocused();
  const appActive = useAppActive();
  const reduceMotion = useReduceMotion();
  const run = breathe && focused && appActive && !reduceMotion;

  useEffect(() => {
    if (!run) {
      cancelAnimation(s);
      s.set(1);
      return;
    }
    s.set(withRepeat(
      withSequence(
        withTiming(1.045, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    ));
    return () => cancelAnimation(s);
  }, [run, s]);

  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, anim]}>
      {breathe && (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.halo,
            { borderRadius: size, backgroundColor: mood.colors[0], transform: [{ scale: 1.18 }] },
          ]}
        />
      )}
      <Image source={MOOD_ART[face ? mood.value : `${mood.value}-plain`]} style={{ width: size, height: size }} resizeMode="contain" fadeDuration={0} accessible={false} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  halo: { opacity: 0.22 },
});

/**
 * A still, hook-free mood swatch for dense grids (the month calendar, the week strip, place
 * rows). A calendar holds up to 31 of them, and each MoodOrb runs four hooks and decodes a picture.
 */
export function MoodDot({ mood, size }: { mood: Mood; size: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: mood.colors[1], overflow: 'hidden' }}>
      <View
        style={{
          position: 'absolute',
          width: size * 0.78,
          height: size * 0.78,
          borderRadius: size,
          left: size * 0.06,
          top: size * 0.04,
          backgroundColor: mood.colors[0],
        }}
      />
    </View>
  );
}
