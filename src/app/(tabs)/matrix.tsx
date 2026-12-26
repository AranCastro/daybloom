import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Icon } from '@/components/icons';
import { QuadrantChip, TaskRow, TaskSheet, useQuadrantColors } from '@/components/tasks';
import { Text } from '@/components/text';
import { EmptyState, Screen, Tappable, tap } from '@/components/ui';
import { inkOn, MaxContentWidth, Radius, Shadow, Spacing } from '@/constants/theme';
import { useTabBarInset } from '@/hooks/use-tab-bar-inset';
import { useTheme } from '@/hooks/use-theme';
import { useClock, useToday } from '@/hooks/use-today';
import { useQuadrantNames } from '@/lib/labels';
import { QUADRANTS, quadrantOf } from '@/lib/quadrants';
import { deepFirst, fitEnergy } from '@/lib/effort';
import { addDays, dayKey, fromKey } from '@/lib/dates';
import { clockText, occursOn } from '@/lib/routines';
import { openTasks, Quadrant, Task, useAppState } from '@/lib/store';

/** Below this window height (a tablet in landscape, split screen) the matrix scrolls instead of squeezing. */
const SHORT_WINDOW = 650;
/** Least height of a row of quadrants when the matrix scrolls: room for three or four tasks. */
const MIN_ROW = 220;
const FAB = 62;
/** The add button sits over the foot of the last quadrant: its tasks scroll clear of it. */
const FAB_CLEAR = FAB + 18;

/** Energy tints, from the status colours of the current scheme. */
const ENERGY_TINT = { 1: 'danger', 2: 'warning', 3: 'success' } as const;

/** '#RRGGBB' -> 'rgba(r,g,b,a)' so gradients fade within the same hue. */
function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export default function Matrix() {
  const t = useTheme();
  const tasks = useAppState((s) => s.tasks);
  const [sheet, setSheet] = useState<{ open: boolean; task?: Task | null; q?: Quadrant }>({ open: false });
  const today = useToday();
  const { hour } = useClock();
  // From 6 pm, tomorrow's routines show under the header, so the next day's tasks are known in advance.
  const routines = useAppState((s) => s.routines);
  const tomorrow = dayKey(addDays(fromKey(today), 1));
  const coming = hour >= 18 ? routines.filter((r) => occursOn(r, tomorrow)) : [];

  const energy = useAppState((s) => s.energy[today]);
  // For the day only: tomorrow's energy filters again.
  const [allOn, setAllOn] = useState<string | null>(null);
  const showAll = allOn === today;
  const setShowAll = (v: boolean) => setAllOn(v ? today : null);
  const filtering = !!energy && !showAll;
  const shown = filtering ? fitEnergy(tasks, energy) : tasks;
  const open = tasks.filter((x) => !x.done);
  const hidden = tasks.length - shown.length;
  const dueToday = open.filter((x) => x.due && x.due <= today).length;
  const routineCount = useAppState((s) => s.routines.length);

  const tabInset = useTabBarInset();
  const { width, height } = useWindowDimensions();
  const short = height < SHORT_WINDOW;
  // The add button sits at the right edge of the content column, not of a wide window.
  const fabRight = Math.max(0, (width - MaxContentWidth) / 2) + Spacing.screen;
  const fabBottom = tabInset + 18;

  return (
    <View style={{ flex: 1 }}>
      {/* When it scrolls, the end of the matrix can scroll clear of the add button. */}
      <Screen scroll={short} bottomInset={short ? fabBottom + FAB + 6 : tabInset + 6}>
        <Animated.View entering={FadeInDown.duration(450)} style={styles.header}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="label">Priorities</Text>
              <Text variant="title">Eisenhower Matrix</Text>
            </View>
            <Pressable
              onPress={() => (tap(), router.push('/calendar'))}
              accessibilityRole="button"
              accessibilityLabel="Calendar"
              hitSlop={8}
              style={[styles.calBtn, { backgroundColor: t.surface, borderColor: t.line }]}>
              <Icon name="calendar" color={t.text} size={20} />
            </Pressable>
          </View>
          <View style={styles.subRow}>
            <Text variant="small" style={{ flex: 1 }}>
              {open.length === 0
                ? 'Sort what matters from what is merely loud.'
                : `${open.length} open${dueToday ? ` · ${dueToday} due today or late` : ''}`}
            </Text>
            <Pressable
              onPress={() => (tap(), router.push('/search'))}
              accessibilityRole="button"
              accessibilityLabel="Search"
              hitSlop={7}
              style={[styles.findBtn, { backgroundColor: t.surface, borderColor: t.line }]}>
              <Icon name="search" color={t.text} size={15} />
            </Pressable>
            <Pressable
              onPress={() => (tap(), router.push('/routines'))}
              accessibilityRole="button"
              accessibilityLabel={`Routines${routineCount ? `: ${routineCount}` : ''}`}
              hitSlop={6}
              style={[styles.routineChip, { backgroundColor: t.surface, borderColor: t.line }]}>
              <Icon name="repeat" color={t.text} size={14} />
              <Text variant="caption" strong color="text">
                Routines{routineCount ? ` · ${routineCount}` : ''}
              </Text>
            </Pressable>
          </View>
        </Animated.View>

        {coming.length > 0 && (
          <Tappable
            onPress={() => router.push('/routines')}
            radius={Radius.sm}
            accessibilityLabel={`Tomorrow: ${coming.map((r) => r.title).join(', ')}`}
            style={[styles.energy, { backgroundColor: t.surface, borderColor: t.line }]}>
            <Icon name="repeat" color={t.textSecondary} size={16} />
            <Text variant="caption" color="text" style={{ flex: 1 }} numberOfLines={2}>
              <Text variant="caption" strong color="text">
                Tomorrow ·{' '}
              </Text>
              {coming.map((r) => `${r.title} ${clockText(r.times[0])}`).join(' · ')}
            </Text>
          </Tappable>
        )}

        {!!energy && (
          <Tappable
            onPress={() => setShowAll(!showAll)}
            radius={Radius.sm}
            style={[styles.energy, { backgroundColor: withAlpha(t[ENERGY_TINT[energy]], 0.09), borderColor: withAlpha(t[ENERGY_TINT[energy]], 0.33) }]}>
            <Text variant="body">{energy === 1 ? '🪫' : energy === 2 ? '🔋' : '⚡'}</Text>
            <Text variant="caption" color="text" style={{ flex: 1 }}>
              {!filtering
                ? 'Showing every task.'
                : energy === 3
                  ? 'High energy: Deep work first.'
                  : `${energy === 1 ? 'Low' : 'Medium'} energy: ${hidden ? `${hidden} bigger ${hidden === 1 ? 'task' : 'tasks'} hidden.` : 'every task fits today.'}`}
            </Text>
            <Text variant="caption" strong color="accent">
              {filtering && energy !== 3 && !hidden ? '' : filtering ? (energy === 3 ? 'Usual order' : 'Show all') : 'Fit my energy'}
            </Text>
          </Tappable>
        )}

        {tasks.length === 0 && (
          <Animated.View entering={FadeInDown.delay(120).duration(420)} style={[styles.emptyAll, { backgroundColor: t.surface, borderColor: t.line }]}>
            <EmptyState size={52} line="An empty matrix. Add one thing on your mind and sort it by urgency and importance." action="Add your first task" onAction={() => setSheet({ open: true, task: null })} />
          </Animated.View>
        )}

        <View style={styles.grid}>
          {[0, 2].map((start) => (
            <View key={start} style={[styles.gridRow, short && { minHeight: MIN_ROW }]}>
              {QUADRANTS.slice(start, start + 2).map((info, i) => (
                <Animated.View
                  key={info.id}
                  entering={FadeInDown.delay(80 * (start + i)).duration(420)}
                  style={{ flex: 1 }}>
                  <QuadrantCard q={info.id} tasks={shown} hidden={openTasks(tasks, info.id).length - openTasks(shown, info.id).length} onShowAll={() => setShowAll(true)} onAdd={() => setSheet({ open: true, task: null, q: info.id })} keepOrder={filtering && energy === 3} today={today} onOpen={(task) => setSheet({ open: true, task })} />
                </Animated.View>
              ))}
            </View>
          ))}
        </View>
      </Screen>

      <Animated.View entering={ZoomIn.delay(350).springify()} style={[styles.fab, { bottom: fabBottom, right: fabRight }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add task"
          onPress={() => (tap('medium'), setSheet({ open: true, task: null }))}
          style={({ pressed }) => [styles.fabBtn, { backgroundColor: t.brand, transform: [{ scale: pressed ? 0.94 : 1 }] }, Shadow.md]}>
          <Icon name="plus" color={t.brandText} size={28} strokeWidth={2.4} />
        </Pressable>
      </Animated.View>

      <TaskSheet visible={sheet.open} task={sheet.task} defaultQuadrant={sheet.q} onClose={() => setSheet({ open: false })} />
    </View>
  );
}

function QuadrantCard({
  q,
  tasks,
  hidden,
  today,
  onOpen,
  onAdd,
  onShowAll,
  keepOrder,
}: {
  q: Quadrant;
  tasks: Task[];
  /** Open tasks here that today's energy hides. */
  hidden: number;
  today: string;
  onOpen: (t: Task) => void;
  onAdd: () => void;
  onShowAll: () => void;
  keepOrder?: boolean;
}) {
  const t = useTheme();
  // On a 320 dp phone the numeral makes way for the name.
  const narrow = useWindowDimensions().width < 360;
  const { color, ink, soft } = useQuadrantColors(q);
  const info = quadrantOf(q);
  const name = useQuadrantNames()(q);
  // On a high-energy day deep work comes first; otherwise the usual order (arranged, then due).
  const list = keepOrder ? deepFirst(openTasks(tasks, q)) : openTasks(tasks, q);
  // Keep today's completions visible (struck through) so ticking something off feels rewarded.
  const doneToday = tasks.filter((x) => x.quadrant === q && x.done && x.doneAt && dayKey(new Date(x.doneAt)) === today);

  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
      <LinearGradient colors={[soft, withAlpha(soft, 0)]} style={styles.cardTint} pointerEvents="none" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${info.meaning}, ${list.length} open${hidden ? `, ${hidden} hidden for today` : ''}`}
        onPress={() => (tap(), router.push({ pathname: '/quadrant/[q]', params: { q: String(q) } }))}
        style={styles.cardHead}>
        <View style={styles.cardTitleRow}>
          {!narrow && <QuadrantChip q={q} size={24} />}
          <Text variant="headingSm" style={{ color: ink, flex: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {name}
          </Text>
          {list.length > 0 && (
            <View style={[styles.count, { backgroundColor: color }]}>
              <Text variant="micro" strong style={[styles.tabular, { color: inkOn(color) }]}>
                {list.length}
              </Text>
            </View>
          )}
        </View>
        <Text variant="caption" numberOfLines={2}>
          {info.meaning}
        </Text>
      </Pressable>

      {list.length === 0 && doneToday.length === 0 ? (
        <Pressable
          style={[styles.empty, q === 4 && { paddingBottom: FAB_CLEAR }]}
          onPress={() => (tap(), hidden ? onShowAll() : onAdd())}
          accessibilityRole="button"
          accessibilityLabel={hidden ? `${hidden} hidden for today. Show all` : `Add a task to ${name}`}>
          <Text variant="caption" center>
            {hidden ? `${hidden} kept for a day with more energy` : info.hint}
          </Text>
          <Text variant="caption" strong center style={{ color: ink }}>
            {hidden ? 'Show' : 'Add a task'}
          </Text>
        </Pressable>
      ) : (
        <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: q === 4 ? FAB_CLEAR : 22 }}>
          {[...list, ...doneToday].map((task) => (
            <TaskRow key={task.id} task={task} today={today} onOpen={onOpen} compact />
          ))}
          {hidden > 0 && (
            <Pressable onPress={() => (tap(), onShowAll())} accessibilityRole="button" accessibilityLabel={`${hidden} hidden for today. Show all`} hitSlop={6} style={styles.more}>
              <Text variant="caption">+{hidden} hidden for today</Text>
            </Pressable>
          )}
        </ScrollView>
      )}
      <LinearGradient colors={[withAlpha(t.surface, 0), t.surface]} style={styles.fade} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  energy: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.sm, borderWidth: 1 },
  emptyAll: { borderRadius: Radius.lg, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 10 },
  tabular: { fontVariant: ['tabular-nums'] },
  header: { gap: 2, marginTop: 8 },
  routineChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.pill, borderWidth: 1 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  findBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  calBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { flex: 1, gap: 12, marginTop: 4 },
  gridRow: { flex: 1, flexDirection: 'row', gap: 12 },
  card: { flex: 1, borderRadius: Radius.lg, borderWidth: 1, paddingHorizontal: Spacing.cardCompact, paddingTop: Spacing.cardCompact, overflow: 'hidden' },
  cardTint: { position: 'absolute', top: 0, left: 0, right: 0, height: 90 },
  cardHead: { gap: 3, marginBottom: 8 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  count: { minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 28 },
  empty: { flex: 1, justifyContent: 'center', gap: 6, paddingBottom: 24 },
  more: { paddingVertical: 6 },
  fab: { position: 'absolute' },
  fabBtn: {
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
