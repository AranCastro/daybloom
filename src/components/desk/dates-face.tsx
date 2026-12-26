/** Days left to what is coming: a paper, a workshop, a birthday. */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DeskButton } from '@/components/desk/desk-button';
import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { Plant } from '@/components/flower';
import { dayKey, fromKey } from '@/lib/dates';
import { longDate } from '@/lib/desk-clock';
import { Countdown, countdowns } from '@/lib/desk-dates';
import { useAppState } from '@/lib/store';

const ROW = 54;
const daysText = (n: number) => (n === 0 ? 'Today' : n === 1 ? '1 day' : `${n} days`);

export function DatesFace({ w, h, now, finish, ink, hideNames }: Omit<FaceProps, 'line'> & { hideNames: boolean }) {
  const dates = useAppState((s) => s.settings.deskDates);
  const tasks = useAppState((s) => s.tasks);
  const all = countdowns(dates, tasks, dayKey(now));
  const wide = w > h;
  const [first, ...rest] = all;
  const u = Math.min(w, h);
  if (!first) {
    return (
      <View style={styles.face} pointerEvents="box-none">
        <Plant size={h * (wide ? 0.4 : 0.22)} grow={0.3} />
        <Line size={Math.max(20, u * 0.07)} display style={{ color: ink.text }}>
          Count the days to something
        </Line>
        <Line size={15} numberOfLines={2} style={{ color: ink.soft, textAlign: 'center', marginBottom: 12 }}>
          A paper, a workshop, a birthday. Tasks with a later date show here too.
        </Line>
        <DeskButton ink={ink} main icon="plus" title="Add a date" onPress={() => router.push('/desk-setup')} />
      </View>
    );
  }
  const name = (x: Countdown) => (!hideNames ? x.title : x.task ? 'A task' : 'A date');
  const text = String(first.left);
  const side = wide ? w * (rest.length ? 0.46 : 0.8) : w * 0.92;
  const height = Math.min(h * (wide ? 0.54 : 0.24), (side * 0.9) / digitsAspect(text));
  const list = rest.slice(0, Math.max(1, Math.floor(((wide ? h * 0.9 : h * 0.42) - 28) / ROW)));
  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column', gap: wide ? w * 0.03 : 18 }]} pointerEvents="none">
      <View style={{ width: side, alignItems: 'center' }}>
        <Digits text={text} height={height} finish={finish} label={`${daysText(first.left)} to ${name(first)}`} playful />
        <Line size={Math.max(16, u * 0.05)} style={{ color: ink.soft }}>
          {first.left === 0 ? 'It is today' : first.left === 1 ? 'day to go' : 'days to go'}
        </Line>
        <Line size={Math.max(20, u * 0.075)} display numberOfLines={2} style={{ color: ink.text, textAlign: 'center' }}>
          {name(first)}
        </Line>
        <Line size={Math.max(14, u * 0.043)} style={{ color: ink.soft }}>
          {longDate(fromKey(first.day))}
        </Line>
        {first.gone !== null && (
          <View style={[styles.track, { backgroundColor: ink.line, width: side * 0.6 }]}>
            <View style={{ width: `${first.gone * 100}%`, height: '100%', borderRadius: 3, backgroundColor: ink.text }} />
          </View>
        )}
      </View>
      {list.length > 0 && (
        <View style={[styles.panel, { backgroundColor: ink.panel, borderColor: ink.line, width: wide ? w * 0.47 : w * 0.92 }]}>
          {list.map((x, i) => (
            <View key={x.id} style={[styles.row, { borderColor: ink.line, borderTopWidth: i ? StyleSheet.hairlineWidth : 0 }]}>
              <View style={{ flex: 1 }}>
                <Line size={17} strong style={{ color: ink.text }}>
                  {name(x)}
                </Line>
                <Line size={13} style={{ color: ink.soft }}>
                  {longDate(fromKey(x.day))}
                </Line>
              </View>
              <Line size={18} display style={{ color: ink.text }}>
                {daysText(x.left)}
              </Line>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 12 },
  panel: { borderRadius: 28, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: ROW },
});
