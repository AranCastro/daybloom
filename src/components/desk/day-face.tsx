/** The date beside today's tasks, which can be ticked off from here. */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { Plant } from '@/components/flower';
import { haptic } from '@/components/fx';
import { Icon } from '@/components/icons';
import { clockDigits, deskTasks, monthName, spokenTime, weekdayName } from '@/lib/desk-clock';
import { dayGlance } from '@/lib/day-glance';
import { dayKey } from '@/lib/dates';
import { quadrantOf } from '@/lib/quadrants';
import { clockText } from '@/lib/routines';
import { toggleTask, useAppState } from '@/lib/store';

/** A ticked task stays in view this long, so a slip can be tapped back. */
const TICKED_MS = 5000;
const ROW = 52;

export function DayFace({ w, h, now, night, finish, h24, ink, hideNames }: Omit<FaceProps, 'line'> & { hideNames: boolean }) {
  const tasks = useAppState((s) => s.tasks);
  const garden = useAppState((s) => s.garden);
  const sessions = useAppState((s) => s.focus.sessions);
  const today = dayKey(now);
  const [ticked, setTicked] = useState<string[]>([]);
  useEffect(() => {
    if (!ticked.length) return;
    const id = setTimeout(() => setTicked([]), TICKED_MS);
    return () => clearTimeout(id);
  }, [ticked]);
  const shown = deskTasks(tasks.map((x) => (x.done && ticked.includes(x.id) ? { ...x, done: false } : x)), today);
  const isDone = (id: string) => !!tasks.find((x) => x.id === id)?.done;
  const cleared = useAppState((s) => s.clearedWork[today]);
  const g = dayGlance(tasks, sessions, garden, today, cleared);
  const wide = w > h;
  const side = wide ? w * 0.36 : w;
  const date = String(now.getDate());
  const num = Math.min(h * (wide ? 0.56 : 0.24), (side * 0.86) / digitsAspect(date));
  const rows = Math.max(1, Math.floor(((wide ? h * 0.92 : h * 0.5) - 70) / ROW));
  const list = shown.slice(0, rows);
  const more = shown.length - list.length;

  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column', gap: wide ? w * 0.03 : 14 }]} pointerEvents="box-none">
      <View style={{ width: side, alignItems: 'center' }} pointerEvents="none">
        <Line size={Math.max(20, Math.min(w, h) * 0.07)} display style={{ color: ink.text }}>
          {weekdayName(now)}
        </Line>
        <Digits text={date} height={num} finish={finish} label={`${now.getDate()} ${monthName(now)}`} playful />
        <Line size={Math.max(16, Math.min(w, h) * 0.052)} style={{ color: ink.soft }}>
          {`${monthName(now)}, ${h24 ? clockDigits(now, true) : spokenTime(now, false)}`}
        </Line>
      </View>
      <View style={[styles.panel, { backgroundColor: ink.panel, borderColor: ink.line, width: wide ? w * 0.57 : w * 0.92 }]} pointerEvents="box-none">
        {hideNames || list.length === 0 ? (
          <View style={styles.empty} pointerEvents="none">
            <Plant size={h * (wide ? 0.42 : 0.2)} grow={g.total ? g.done / g.total : 1} />
            <Line size={20} display style={{ color: ink.text }}>
              {shown.length ? `${shown.length} ${shown.length === 1 ? 'task' : 'tasks'} left today` : g.done ? 'All done for today' : 'Nothing due today'}
            </Line>
            {hideNames && shown.length > 0 && (
              <Line size={14} style={{ color: ink.soft }}>
                Names are hidden while the app lock is on
              </Line>
            )}
          </View>
        ) : (
          <>
            <View style={styles.head} pointerEvents="none">
              <Line size={18} display style={{ color: ink.text }}>
                Today
              </Line>
              <Line size={14} style={{ color: ink.soft }}>
                {`${g.done} of ${g.total} done`}
              </Line>
            </View>
            {list.map((x) => (
              <TaskRow
                key={x.id}
                title={x.title}
                note={x.at && x.due === today ? clockText(x.at) : x.due && x.due < today ? 'Late' : undefined}
                quadrant={x.quadrant}
                done={isDone(x.id)}
                night={night}
                ink={ink}
                onPress={() => {
                  if (!isDone(x.id)) {
                    haptic.success();
                    setTicked((l) => [...l, x.id]);
                  }
                  toggleTask(x.id);
                }}
              />
            ))}
            {more > 0 && (
              <Line size={14} style={{ color: ink.soft, paddingTop: 4 }}>
                {`and ${more} more`}
              </Line>
            )}
          </>
        )}
      </View>
    </View>
  );
}

function TaskRow({ title, note, quadrant, done, night, ink, onPress }: { title: string; note?: string; quadrant: 1 | 2 | 3 | 4; done: boolean; night: boolean; ink: FaceProps['ink']; onPress: () => void }) {
  const q = quadrantOf(quadrant).color.dark;
  const color = night ? ink.text : q;
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={note ? `${title}, ${note}` : title} style={[styles.row, { borderColor: ink.line }]}>
      <View style={[styles.check, { borderColor: color, backgroundColor: done ? color : 'transparent' }]}>{done && <Icon name="check" color="#12110F" size={16} strokeWidth={2.6} />}</View>
      <Line size={17} strong style={{ flex: 1, color: done ? ink.soft : ink.text, textDecorationLine: done ? 'line-through' : 'none' }}>
        {title}
      </Line>
      {note && (
        <Line size={14} style={{ color: ink.soft }}>
          {note}
        </Line>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { borderRadius: 28, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 14 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 10 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: ROW, borderTopWidth: StyleSheet.hairlineWidth },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
