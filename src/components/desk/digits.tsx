/** A line of 3D numerals. Every numeral is a render with its own light and shade (assets/3d). */
import { Image } from 'expo-image';
import { Image as PlainImage, View } from 'react-native';
import Animated, { FlipInXUp, LayoutAnimationConfig } from 'react-native-reanimated';

import { DIGIT_ART, DIGIT_ASPECT, Finish } from '@/lib/art';

/** Neighbours tuck into each other a little, as the renders have clear space at their sides. */
const TUCK = 0.035;
const TILT = [-4, 3, 0, -3, 4];

/** Room for one numeral. `even` gives all of them the same, so a running timer does not shuffle sideways. */
const slot = (c: string, even: boolean) => (even && c !== ':' ? 0.74 : (DIGIT_ASPECT[c] ?? 0));

/** Width of `text` for a height of 1. */
export function digitsAspect(text: string, even = false): number {
  return [...text].reduce((w, c) => w + slot(c, even), 0) - TUCK * (text.length - 1);
}

type Props = { text: string; height: number; finish: Finish; label: string; /** A numeral that changes flips over. */ flip?: boolean; /** Leans the numerals, for the big face. */ playful?: boolean; even?: boolean; /** For the screen saver: expo-image needs an open activity, React Native's own does not. */ plain?: boolean };

export function Digits({ text, height, finish, label, flip = false, playful = false, even = false, plain = false }: Props) {
  const chars = [...text];
  const row = (
    <View accessible accessibilityRole="text" accessibilityLabel={label} style={{ flexDirection: 'row', height }}>
      {chars.map((c, i) => {
        // Counted from the right, so 9:59 turning into 10:00 keeps the minutes in place.
        const place = chars.length - i;
        const box = { width: slot(c, even) * height, height, marginLeft: i ? -TUCK * height : 0 };
        const image = plain ? (
          <PlainImage source={DIGIT_ART[finish][c]} style={{ width: '100%', height: '100%' }} resizeMode="contain" fadeDuration={0} accessible={false} />
        ) : (
          <Image source={DIGIT_ART[finish][c]} style={{ width: '100%', height: '100%' }} contentFit="contain" cachePolicy="memory" accessible={false} />
        );
        return (
          <View key={place} style={[box, playful && { transform: [{ rotate: `${TILT[i % TILT.length]}deg` }] }]}>
            {flip ? (
              <Animated.View key={c} entering={FlipInXUp.duration(520)} style={{ flex: 1 }}>
                {image}
              </Animated.View>
            ) : (
              image
            )}
          </View>
        );
      })}
    </View>
  );
  // The time is upright from the first moment; only a numeral that changes later flips.
  return flip ? <LayoutAnimationConfig skipEntering>{row}</LayoutAnimationConfig> : row;
}
