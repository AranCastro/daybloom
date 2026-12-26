/** Shared effects: vibration, confetti and the panel at the end of a breathing session. */
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { hapticsOn } from '@/lib/store';

const haptic = {
  light: () => hapticsOn() && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  medium: () => hapticsOn() && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  select: () => hapticsOn() && Haptics.selectionAsync(),
  success: () => hapticsOn() && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  warning: () => hapticsOn() && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
};
export { haptic };

// ── Confetti ────────────────────────────────────────────────────────────────

const CONFETTI_COLORS = ['#F2B84B', '#E07A4F', '#6FAE7C', '#8C84C6', '#2A7BA0', '#F2A999'];

type Piece = { x: number; delay: number; color: string; w: number; h: number; fall: number; spin: number; drift: number };

function ConfettiPiece({ piece }: { piece: Piece }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(piece.delay, withTiming(1, { duration: 2300, easing: Easing.out(Easing.quad) })));
  }, [p, piece.delay]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 0.8 ? 1 : (1 - p.value) / 0.2,
    transform: [
      { translateY: -30 + piece.fall * p.value },
      { translateX: piece.drift * Math.sin(p.value * Math.PI * 2) },
      { rotate: `${piece.spin * p.value}deg` },
    ],
  }));
  return <Animated.View style={[{ position: 'absolute', top: 0, left: `${piece.x}%`, width: piece.w, height: piece.h, borderRadius: 2, backgroundColor: piece.color }, style]} />;
}

/** Falls the full height of the window by default, so it clears tall phones too. */
export function Confetti({ count = 42, height }: { count?: number; height?: number }) {
  const { height: windowHeight } = useWindowDimensions();
  const fallTo = (height ?? windowHeight) + 60;
  const [pieces] = useState<Piece[]>(() =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.random() * 96,
      delay: Math.random() * 350,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      fall: fallTo * (0.7 + Math.random() * 0.3),
      spin: 360 + Math.random() * 540,
      drift: 10 + Math.random() * 24,
    })),
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((piece, i) => (
        <ConfettiPiece key={i} piece={piece} />
      ))}
    </View>
  );
}

// ── Result ──────────────────────────────────────────────────────────────────

type Stat = { label: string; value: string };

export function ResultPanel({
  eyebrow,
  value,
  unit,
  line,
  color,
  stats,
  onAgain,
  onDone,
  againLabel,
}: {
  eyebrow: string;
  value: string;
  unit?: string;
  line?: string;
  color: string;
  stats?: Stat[];
  onAgain: () => void;
  onDone: () => void;
  againLabel: string;
}) {
  const t = useTheme();
  return (
    <Animated.View entering={FadeInDown.duration(420)} style={[styles.panel, { backgroundColor: t.raised, borderColor: t.line }, Shadow.md]}>
      <Text variant="label" center>
        {eyebrow}
      </Text>
      <View style={styles.valueRow}>
        <Text variant="display" style={styles.bigValue}>
          {value}
        </Text>
        {unit ? (
          <Text variant="body" color="textSecondary" style={{ marginBottom: 12 }}>
            {unit}
          </Text>
        ) : null}
      </View>
      {line ? (
        <Text variant="quoteSm" color="textSecondary" center>
          {line}
        </Text>
      ) : null}
      {stats && stats.length > 0 && (
        <View style={[styles.statsRow, { borderColor: t.line }]}>
          {stats.map((s) => (
            <View key={s.label} style={{ flex: 1, alignItems: 'center' }}>
              <Text variant="numeral">{s.value}</Text>
              <Text variant="caption">
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      )}
      <Animated.View entering={FadeIn.delay(300)} style={{ alignSelf: 'stretch', gap: 8 }}>
        <Button title={againLabel} icon="refresh" onPress={onAgain} />
        <Button title="Done" kind="quiet" onPress={onDone} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bigValue: { fontSize: 64, lineHeight: 72 },
  panel: { borderRadius: Radius.xl, borderWidth: 1, padding: 22, gap: 10, alignItems: 'center' },
  valueRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  statsRow: { flexDirection: 'row', alignSelf: 'stretch', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, marginTop: 4 },
});
