/** "Your day" on Today: a ring for the day's tasks, with today's flowers and focus minutes beside it. */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Flower } from '@/components/flower';
import { Icon, IconName } from '@/components/icons';
import { ProgressRing } from '@/components/routine-charts';
import { Text } from '@/components/text';
import { Card, Tappable } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dayGlance, glanceLine } from '@/lib/day-glance';
import { flowerOf } from '@/lib/flowers';
import { useAppState } from '@/lib/store';

export function DayGlanceCard({ today }: { today: string }) {
  const t = useTheme();
  const tasks = useAppState((s) => s.tasks);
  const sessions = useAppState((s) => s.focus.sessions);
  const garden = useAppState((s) => s.garden);
  const g = dayGlance(tasks, sessions, garden, today);
  const n = g.blooms.length;

  return (
    <Card style={styles.card}>
      <Tappable onPress={() => router.navigate('/matrix')} radius={Radius.sm} style={styles.top} accessibilityLabel={`${glanceLine(g)}. ${g.done} of ${g.total} done. Open matrix`}>
        <ProgressRing value={g.total ? g.done / g.total : 0} size={76} stroke={8}>
          {g.total > 0 && g.done === g.total ? (
            <Icon name="check" color={t.brand} size={26} strokeWidth={2.4} />
          ) : (
            <Text variant="numeral" maxFontSizeMultiplier={1.2}>
              {g.done}/{g.total}
            </Text>
          )}
        </ProgressRing>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="label">Your day</Text>
          <Text variant="heading">{glanceLine(g)}</Text>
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
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 12, borderRadius: Radius.sm },
  flowers: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
});
