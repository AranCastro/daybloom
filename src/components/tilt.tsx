/** Turns a 3D picture gently towards the finger while it is touched. Still under Reduce motion. */
import { ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/use-reduce-motion';

const MAX_DEG = 16;
const SPRING = { damping: 12, stiffness: 140 };

export function Tilt({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const still = useReduceMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const lean = useAnimatedStyle(() => ({
    transform: [{ perspective: 500 }, { rotateX: `${-y.value * MAX_DEG}deg` }, { rotateY: `${x.value * MAX_DEG}deg` }, { scale: 1 + Math.max(Math.abs(x.value), Math.abs(y.value)) * 0.04 }],
  }));
  // Plain touch events, not a gesture: the page still scrolls from here.
  const follow = (e: GestureResponderEvent) => {
    const side = (v: number, size: number) => Math.max(-1, Math.min(1, (v / size) * 2 - 1));
    x.set(withSpring(side(e.nativeEvent.locationX, width), SPRING));
    y.set(withSpring(side(e.nativeEvent.locationY, height), SPRING));
  };
  const rest = () => {
    x.set(withSpring(0, SPRING));
    y.set(withSpring(0, SPRING));
  };
  if (still) return children;
  return (
    <Animated.View style={[{ width, height }, lean]} onTouchStart={follow} onTouchMove={follow} onTouchEnd={rest} onTouchCancel={rest}>
      {children}
    </Animated.View>
  );
}
