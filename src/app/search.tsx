/** Search: every task, routine and note on this phone. */
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icons';
import { TaskRow, TaskSheet } from '@/components/tasks';
import { Text } from '@/components/text';
import { Card, Divider, EmptyState, Input, Screen, Tappable, tap } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { fromKey, shortDate } from '@/lib/dates';
import { clockText, repeatLabel } from '@/lib/routines';
import { searchAll } from '@/lib/search';
import { Task, useAppState } from '@/lib/store';

export default function SearchScreen() {
  const t = useTheme();
  const today = useToday();
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<{ open: boolean; task?: Task | null }>({ open: false });
  const tasks = useAppState((s) => s.tasks);
  const routines = useAppState((s) => s.routines);
  const dayNotes = useAppState((s) => s.dayNotes);
  const goodNotes = useAppState((s) => s.goodNotes);
  // Typing stays quick: the list follows a moment later when there is a lot to look through.
  const asked = useDeferredValue(query);
  const hits = searchAll({ tasks, routines, dayNotes, goodNotes }, asked);
  const shown = hits.tasks.length + hits.routines.length + hits.notes.length;

  return (
    <Screen>
      <View style={styles.head}>
        <Pressable hitSlop={12} onPress={() => (tap(), router.back())} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="back" color={t.textSecondary} />
        </Pressable>
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Search tasks and notes"
          accessibilityLabel="Search tasks and notes"
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          style={{ flex: 1 }}
        />
        {!!query && (
          <Pressable hitSlop={12} onPress={() => (tap(), setQuery(''))} accessibilityRole="button" accessibilityLabel="Clear">
            <Icon name="close" color={t.textSecondary} size={20} />
          </Pressable>
        )}
      </View>

      {!asked.trim() ? (
        <Text variant="small" center style={{ marginTop: 24 }}>
          Finished tasks, steps, routines and notes from any day are all here.
        </Text>
      ) : hits.total === 0 ? (
        <EmptyState line={`Nothing found for “${asked.trim()}”.`} action="Clear search" onAction={() => setQuery('')} />
      ) : (
        <>
          {hits.tasks.length > 0 && (
            <Card>
              <Text variant="label">Tasks</Text>
              {hits.tasks.map((task, i) => (
                <View key={task.id}>
                  {i > 0 && <Divider />}
                  <TaskRow task={task} today={today} onOpen={(x) => setSheet({ open: true, task: x })} />
                </View>
              ))}
            </Card>
          )}
          {hits.routines.length > 0 && (
            <Card>
              <Text variant="label">Routines</Text>
              {hits.routines.map((r) => (
                <Tappable key={r.id} radius={Radius.sm} style={styles.line} accessibilityLabel={r.title} onPress={() => router.push({ pathname: '/routine/[id]', params: { id: r.id } })}>
                  <Icon name="repeat" color={t.textSecondary} size={18} />
                  <View style={{ flex: 1 }}>
                    <Text variant="body">{r.title}</Text>
                    <Text variant="caption">
                      {repeatLabel(r)}, {clockText(r.times[0])}
                    </Text>
                  </View>
                </Tappable>
              ))}
            </Card>
          )}
          {hits.notes.length > 0 && (
            <Card>
              <Text variant="label">Notes</Text>
              {hits.notes.map((n) => (
                <Tappable key={n.key} radius={Radius.sm} style={styles.line} accessibilityLabel={`${n.text}. ${shortDate(fromKey(n.day))}`} onPress={() => router.push({ pathname: '/calendar', params: { day: n.day } })}>
                  <Icon name={n.key.startsWith('good-') ? 'jar' : 'tag'} color={t.textSecondary} size={18} />
                  <View style={{ flex: 1 }}>
                    <Text variant="body" numberOfLines={3}>
                      {n.text}
                    </Text>
                    <Text variant="caption">{shortDate(fromKey(n.day))}</Text>
                  </View>
                </Tappable>
              ))}
            </Card>
          )}
          {hits.total > shown && (
            <Text variant="caption" center>
              Showing {shown} of {hits.total}. Add a word to narrow it down.
            </Text>
          )}
        </>
      )}
      <TaskSheet visible={sheet.open} task={sheet.task} onClose={() => setSheet({ open: false })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
});
