/** Streak and badge collection. */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Medal, tierLabel } from '@/components/badge';
import { Icon } from '@/components/icons';
import { Text } from '@/components/text';
import { Card, Screen, tap } from '@/components/ui';
import { inkOn, Radius, Shadow } from '@/constants/theme';
import { useIsDark, useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { SKY_ART } from '@/lib/art';
import { BADGES, REST_DAY_AFTER, streakInfo } from '@/lib/badges';
import { addDays, dayKey, fromKey, shortDate, weekdayShort } from '@/lib/dates';
import { awardBadges, useAppState } from '@/lib/store';

export default function BadgesScreen() {
  const t = useTheme();
  const dark = useIsDark();
  const checkins = useAppState((s) => s.checkins);
  const earned = useAppState((s) => s.badges);
  const today = useToday();
  const s = streakInfo(checkins, today);

  // Catch up on anything earned before badges existed (no celebration here).
  useEffect(() => {
    awardBadges();
  }, []);

  const got = BADGES.filter((b) => earned[b.id]).length;
  const days = Array.from({ length: 14 }, (_, i) => addDays(fromKey(today), i - 13));

  return (
    <Screen>
      <Pressable hitSlop={12} onPress={() => (tap(), router.back())} accessibilityRole="button" accessibilityLabel="Back" style={{ height: 32, justifyContent: 'center' }}>
        <Icon name="back" color={t.textSecondary} />
      </Pressable>

      <Animated.View entering={FadeInDown.duration(400)} style={[styles.hero, { backgroundColor: t.accentSoft }, !dark && Shadow.md]}>
        <View style={styles.flameRow}>
          {s.current > 0 ? (
            <Image source={SKY_ART.flame} style={{ width: 60, height: 70 }} resizeMode="contain" fadeDuration={0} accessible={false} />
          ) : (
            <Icon name="flame" color={t.accent} size={44} />
          )}
          <Text variant="display" style={styles.bigNumber}>
            {s.current}
          </Text>
        </View>
        <Text variant="heading">day streak</Text>
        <Text variant="small" center>
          {s.checkedToday
            ? 'Checked in today. See you tomorrow.'
            : s.current > 0
              ? 'Check in today to keep it going.'
              : 'Check in today to start a new streak.'}
        </Text>
        <View style={styles.statRow}>
          <Stat label="Best streak" value={`${s.best}`} />
          <Stat label="Days noted" value={`${s.total}`} />
          <Stat label="Badges" value={`${got}/${BADGES.length}`} />
        </View>
      </Animated.View>

      <Card>
        <Text variant="label">Last two weeks</Text>
        <View style={styles.days}>
          {days.map((d) => {
            const k = dayKey(d);
            const on = checkins[k] !== undefined;
            const isToday = k === today;
            return (
              <View key={k} style={styles.day}>
                <View
                  style={[
                    styles.dayDot,
                    { backgroundColor: on ? t.accent : 'transparent', borderColor: on ? t.accent : t.line },
                    isToday && !on && { borderStyle: 'dashed', borderColor: t.text },
                  ]}>
                  {on && <Icon name="check" color={inkOn(t.accent)} size={11} strokeWidth={2.6} />}
                </View>
                <Text variant="micro" color={isToday ? 'text' : 'textMuted'}>
                  {weekdayShort(d).slice(0, 1)}
                </Text>
              </View>
            );
          })}
        </View>
        <View style={styles.restNote}>
          <Icon name="leaf" color={t.success} size={16} />
          <Text variant="small" style={{ flex: 1 }}>
            Rest days: after {REST_DAY_AFTER} check-ins in a row, one missed day will not break your streak.
            {s.restDaysUsed > 0 ? ` You have used ${s.restDaysUsed} in this streak.` : ''}
          </Text>
        </View>
      </Card>

      <Text variant="label" style={{ marginTop: 4 }}>
        Badges · {got} of {BADGES.length}
      </Text>
      <View style={styles.grid}>
        {BADGES.map((b, i) => {
          const when = earned[b.id];
          return (
            <Animated.View key={b.id} entering={FadeInDown.delay(40 * i).duration(350)} style={styles.cell}>
              <View style={[styles.badgeCard, { backgroundColor: t.surface, borderColor: t.line, opacity: when ? 1 : 0.85 }]}>
                <Medal badge={b} size={58} locked={!when} />
                <Text variant="small" strong color="text" center>
                  {b.title}
                </Text>
                <Text variant="micro" center>
                  {when ? `${tierLabel(b.tier)} · ${shortDate(new Date(when))}` : b.goal}
                </Text>
              </View>
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text variant="numeral">
        {value}
      </Text>
      <Text variant="caption">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: Radius.xl, padding: 22, alignItems: 'center', gap: 4 },
  bigNumber: { fontSize: 64, lineHeight: 70 },
  flameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statRow: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 12 },
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  day: { flex: 1, alignItems: 'center', gap: 4 },
  // Fourteen in a row: they shrink on narrow screens rather than run off the card.
  dayDot: { width: '92%', maxWidth: 20, aspectRatio: 1, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  restNote: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  cell: { width: '33.33%', padding: 5 },
  badgeCard: { borderRadius: Radius.md, borderWidth: 1, padding: 10, alignItems: 'center', gap: 6, minHeight: 158 },
});
