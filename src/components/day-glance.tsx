/** The day bloom on Today: a flower that opens as the day's things get done, today's flowers and focus minutes, and the next tasks. */
import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Flower } from '@/components/flower';
import { Icon, IconName } from '@/components/icons';
import { Text } from '@/components/text';
import { Card, Tappable } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { HOUR_ART } from '@/lib/art';
import { dayBloom, dayGlance, glanceLine } from '@/lib/day-glance';
import { flowerOf } from '@/lib/flowers';
import { useAppState } from '@/lib/store';

export function DayGlanceCard({ today, children }: { today: string; children?: ReactNode }) {
  const t = useTheme();
  const tasks = useAppState((s) => s.tasks);
  const sessions = useAppState((s) => s.focus.sessions);
  const garden = useAppState((s) => s.garden);
  const checkedIn = useAppState((s) => s.checkins[today] !== undefined);
  const cleared = useAppState((s) => s.clearedWork[today]);
  const g = dayGlance(tasks, sessions, garden, today, cleared);
  const bloom = dayBloom(g, checkedIn);
  const n = g.blooms.length;

  return (
    <Card style={styles.card}>
      <Tappable
        onPress={() => router.navigate('/matrix')}
        radius={Radius.sm}
        style={styles.top}
        accessibilityLabel={`Your day bloom. ${bloom.line}. ${glanceLine(g)}, ${g.done} of ${g.total} done. Open matrix`}>
        <Animated.View key={bloom.petals} entering={ZoomIn.springify().damping(13)}>
          <Image source={HOUR_ART[bloom.petals]} style={styles.bloom} fadeDuration={0} accessible={false} />
        </Animated.View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="label">Your day bloom</Text>
          <Text variant="heading">{bloom.full ? bloom.line : glanceLine(g)}</Text>
          <Text variant="small">{bloom.full ? 'Everything for today is done.' : bloom.line}</Text>
        </View>
        <Icon name="arrow" color={t.textMuted} size={18} />
      </Tappable>
      <View style={styles.tiles}>
        <Tile icon="leaf" tint={t.success} soft={t.successSoft} value={`${n}`} label={n === 1 ? 'flower' : 'flowers'} onPress={() => router.navigate('/journey')} />
        <Tile icon="clock" tint={t.accentText} soft={t.accentSoft} value={`${g.minutes}`} label="min focus" onPress={() => router.navigate('/focus')} />
      </View>
      {n > 0 && (
        <View style={styles.flowers} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {g.blooms.slice(0, 9).map((b) => (
            <Flower key={b.id} kind={flowerOf(b.flower)} size={30} />
          ))}
        </View>
      )}
      {children}
    </Card>
  );
}

function Tile({ icon, tint, soft, value, label, onPress }: { icon: IconName; tint: string; soft: string; value: string; label: string; onPress: () => void }) {
  return (
    <Tappable onPress={onPress} radius={Radius.sm} containerStyle={{ flex: 1 }} style={[styles.tile, { backgroundColor: soft }]} accessibilityLabel={`${value} ${label} today`}>
      <Icon name={icon} color={tint} size={18} />
      <Text variant="numeral">{value}</Text>
      <Text variant="caption" color="text" numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  bloom: { width: 96, height: 96, margin: -4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 12, borderRadius: Radius.sm },
  flowers: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
});
