import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icon } from '@/components/icons';
import { MoodDot } from '@/components/mood-orb';
import { Text } from '@/components/text';
import { Card, Screen, Tappable, tap } from '@/components/ui';
import { Radius, Shadow } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { prettyDate, dayKey, shortDate, fromKey } from '@/lib/dates';
import { FLOWERS, flowerOf, GOLDEN_EVERY, RARITY_LABEL } from '@/lib/flowers';
import { Flower } from '@/components/flower';
import { GardenBed, SOURCES } from '@/components/garden';
import { MOODS, moodOf } from '@/lib/moods';
import { topTags } from '@/lib/mood-tags';
import { GoodDaysJar } from '@/components/good-days';
import { GardenActions } from '@/components/garden-actions';
import { PatternsCard } from '@/components/patterns';
import { LiveWeatherPrompt } from '@/components/garden-sky';
import { BADGES, badgeOf, streakInfo } from '@/lib/badges';
import { Medal } from '@/components/badge';
import { router } from 'expo-router';
import { BloomSource, useAppState } from '@/lib/store';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Each way to grow opens the place where you do it. */
const GO: Record<BloomSource, () => void> = {
  checkin: () => router.navigate('/today'),
  task: () => router.navigate('/matrix'),
  focus: () => router.push('/focus'),
  game: () => router.push('/breathe'),
  reach: () => router.navigate('/circle'),
  badge: () => router.push('/badges'),
};

export default function Journey() {
  const t = useTheme();
  const tabInset = useTabBarInset();
  const checkins = useAppState((s) => s.checkins);
  const garden = useAppState((s) => s.garden);
  const bloomCount = useAppState((s) => s.bloomCount);
  const bloomsEver = useAppState((s) => s.bloomsEver);
  const today = useToday();
  const weekStart = useAppState((s) => s.settings.weekStart);
  const todayBlooms = garden.filter((b) => dayKey(new Date(b.at)) === today);
  const kinds = new Set(garden.map((b) => b.flower));
  const [offset, setOffset] = useState(0);

  const now = fromKey(today);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() - weekStart + 7) % 7; // first column follows Settings (Sunday or Monday)
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);

  const monthKeys = cells.filter(Boolean).map((d) => dayKey(d as Date));
  const logged = monthKeys.filter((k) => checkins[k] !== undefined);
  const moodTags = useAppState((s) => s.moodTags);
  const customMoods = useAppState((s) => s.customMoods);
  const top = topTags(moodTags, monthKeys, 5, customMoods);
  const counts = MOODS.map((m) => ({ mood: m, n: logged.filter((k) => checkins[k] === m.value).length }));
  const streak = streakInfo(checkins, today).current;
  const earned = useAppState((s) => s.badges);
  const recent = Object.entries(earned)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => badgeOf(id))
    .filter((b): b is NonNullable<typeof b> => !!b)
    .slice(0, 5);

  return (
    <Screen bottomInset={tabInset + 24}>
      <Animated.View entering={FadeInDown.duration(450)} style={{ gap: 4, marginTop: 8 }}>
        <Text variant="label">Your garden</Text>
        <Text variant="title">Everything you do,{'\n'}in bloom.</Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(80).duration(450)}>
        <GardenBed blooms={garden} max={30} height={250} onEmpty={() => router.navigate('/today')} />
      </Animated.View>

      <LiveWeatherPrompt />

      <View style={styles.gardenStats}>
        <MiniStat label="Blooms" value={`${bloomCount}`} />
        <MiniStat label="Today" value={`${todayBlooms.length}`} />
        <MiniStat label="Kinds found" value={`${kinds.size}/${FLOWERS.length}`} />
        <MiniStat label="Next golden" value={`${GOLDEN_EVERY - (bloomsEver % GOLDEN_EVERY)}`} />
      </View>

      <GardenActions />

      <Card>
        <Text variant="label">Ways to grow today</Text>
        {(Object.keys(SOURCES) as BloomSource[]).map((src) => {
          const info = SOURCES[src];
          const n = todayBlooms.filter((b) => b.source === src).length;
          const total = garden.filter((b) => b.source === src).length;
          return (
            <Tappable key={src} onPress={GO[src]} radius={Radius.sm} style={styles.wayRow} accessibilityLabel={`${info.label}. ${info.rule}`}>
              <View style={[styles.wayIcon, { backgroundColor: n ? t.accentSoft : t.surfaceAlt }]}>
                <Icon name={n ? 'check' : info.icon} color={n ? t.accent : t.text} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodySm" strong color="text">
                  {info.label}
                </Text>
                <Text variant="caption">
                  {info.rule} · {total} so far
                </Text>
              </View>
              <Text variant="small" strong color={n ? 'accent' : 'textMuted'}>
                {n ? `+${n} today` : 'Grow'}
              </Text>
            </Tappable>
          );
        })}
      </Card>

      {garden.length > 0 && (
        <Card>
          <Text variant="label">Latest blooms</Text>
          {garden.slice(0, 5).map((b) => {
            const f = flowerOf(b.flower);
            return (
              <View key={b.id} style={styles.latest}>
                <View style={[styles.disc, { backgroundColor: t.successSoft }]}>
                  <Flower kind={f} size={34} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodySm" strong color="text">
                    {f.name}
                    {f.rarity !== 'common' ? ` · ${RARITY_LABEL[f.rarity]}` : ''}
                  </Text>
                  <Text variant="caption" numberOfLines={1}>
                    {b.note ?? SOURCES[b.source].label} · {shortDate(new Date(b.at))}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      <Card>
        <Text variant="label">Collection · {kinds.size} of {FLOWERS.length}</Text>
        <View style={styles.collection}>
          {FLOWERS.map((f) =>
            kinds.has(f.id) ? (
              <View key={f.id} style={styles.collCell}>
                <View style={[styles.disc, { backgroundColor: t.successSoft }]}>
                  <Flower kind={f} size={42} />
                </View>
                <Text variant="micro" numberOfLines={1}>
                  {f.name}
                </Text>
              </View>
            ) : (
              <View key={f.id} style={styles.collCell}>
                <View style={[styles.locked, { borderColor: t.line }]}>
                  <Text variant="bodyStrong" color="textMuted">
                    ?
                  </Text>
                </View>
                <Text variant="micro" color="textMuted">
                  {RARITY_LABEL[f.rarity]}
                </Text>
              </View>
            ),
          )}
        </View>
      </Card>

      <Text variant="label" style={{ marginTop: 6 }}>
        Mood journal
      </Text>
      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text variant="hero" style={styles.tabular}>
            {streak}
          </Text>
          <Text variant="small">day check-in streak</Text>
        </Card>
        <Card style={styles.stat}>
          <Text variant="hero" style={styles.tabular}>
            {logged.length}
          </Text>
          <Text variant="small">days noted this month</Text>
        </Card>
      </View>

      <Card onPress={() => router.push('/badges')} accessibilityLabel="Streak and badges">
          <View style={styles.badgeHead}>
            <Text variant="label">Badges · {recent.length ? Object.keys(earned).length : 0} of {BADGES.length}</Text>
            <Icon name="arrow" color={t.textMuted} size={18} />
          </View>
          {recent.length ? (
            <View style={styles.badgeRow}>
              {recent.map((b) => (
                <Medal key={b.id} badge={b} size={48} />
              ))}
            </View>
          ) : (
            <Text variant="small">Your first check-in earns your first badge.</Text>
          )}
      </Card>

      <Card>
        <View style={styles.monthHead}>
          <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => (tap(), setOffset(offset - 1))}>
            <Icon name="back" color={t.textSecondary} />
          </Pressable>
          <Text variant="heading">
            {MONTHS[first.getMonth()]} {first.getFullYear()}
          </Text>
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: offset >= 0 }}
            disabled={offset >= 0}
            onPress={() => (tap(), setOffset(offset + 1))}>
            <Icon name="arrow" color={offset >= 0 ? t.line : t.textSecondary} />
          </Pressable>
        </View>
        <View style={styles.grid}>
          {(weekStart === 1 ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map((d, i) => (
            <View key={i} style={styles.cell}>
              <Text variant="caption" color="textMuted">
                {d}
              </Text>
            </View>
          ))}
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={styles.cell} />;
            const k = dayKey(d);
            const m = moodOf(checkins[k]);
            return (
              <Pressable
                key={i}
                style={styles.cell}
                disabled={k > today}
                accessibilityRole="button"
                accessibilityLabel={`${prettyDate(d)}${m ? `, ${m.label}` : ''}. Open in the calendar`}
                onPress={() => (tap(), router.push({ pathname: '/calendar', params: { day: k } }))}>
                {m ? (
                  <MoodDot mood={m} size={34} />
                ) : (
                  <View style={[styles.blank, k === today && { borderColor: t.text, borderWidth: 1.5 }]}>
                    <Text variant="caption" color={k > today ? 'line' : 'textMuted'} style={styles.tabular}>
                      {d.getDate()}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <Text variant="label">Mood mix this month</Text>
        {logged.length === 0 ? (
          <Text variant="small">Nothing noted yet. Your first tap starts the picture.</Text>
        ) : (
          <>
            <View style={styles.bar}>
              {counts
                .filter((c) => c.n > 0)
                .map((c) => (
                  <View key={c.mood.value} style={{ flex: c.n, backgroundColor: c.mood.colors[1] }} />
                ))}
            </View>
            <View style={styles.legend}>
              {counts.map((c) => (
                <View key={c.mood.value} style={styles.legendItem}>
                  <View style={[styles.swatch, { backgroundColor: c.mood.colors[1] }]} />
                  <Text variant="small">
                    {c.mood.label} {c.n}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </Card>

      <PatternsCard today={today} />

      <GoodDaysJar />

      {top.length > 0 && (
        <Card>
          <Text variant="label">Feelings this month</Text>
          <View style={{ gap: 8 }}>
            {top.map(({ tag, count }) => (
              <View key={tag.id} style={styles.feelRow}>
                <Text variant="heading">{tag.emoji}</Text>
                <Text variant="bodyStrong" style={{ width: 104 }}>
                  {tag.label}
                </Text>
                <View style={[styles.feelTrack, { backgroundColor: t.surfaceAlt }]}>
                  <View style={{ width: `${Math.round((count / top[0].count) * 100)}%`, height: '100%', borderRadius: 6, backgroundColor: tag.tone === 'light' ? t.tagWarm : t.tagCool }} />
                </View>
                <Text variant="small" style={styles.feelCount}>
                  {count} {count === 1 ? 'day' : 'days'}
                </Text>
              </View>
            ))}
          </View>
        </Card>
      )}
    </Screen>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={[styles.miniStat, { backgroundColor: t.surface, borderColor: t.line }]}>
      <Text variant="numeral">{value}</Text>
      <Text variant="micro" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  feelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  feelTrack: { flex: 1, height: 12, borderRadius: 6, overflow: 'hidden' },
  // Sized to its text ("12 days"), so it does not wrap at larger font sizes.
  feelCount: { minWidth: 44, textAlign: 'right' },
  tabular: { fontVariant: ['tabular-nums'] },
  gardenStats: { flexDirection: 'row', gap: 8 },
  miniStat: { flex: 1, borderRadius: Radius.md, borderWidth: 1, paddingVertical: 10, alignItems: 'center', ...Shadow.sm },
  wayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  wayIcon: { width: 38, height: 38, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  latest: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  collection: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  collCell: { width: '25%', alignItems: 'center', gap: 4 },
  disc: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  locked: { width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 12 },
  badgeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badgeRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  stat: { flex: 1, gap: 0 },
  monthHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  blank: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', gap: 2, marginTop: 6 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 5 },
});
