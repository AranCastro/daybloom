/** The time as large as the screen allows. */
import { StyleSheet, View } from 'react-native';

import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { clockDigits, longDate, spokenTime } from '@/lib/desk-clock';

export function NumeralsFace({ w, h, now, finish, h24, ink, line, plain }: FaceProps & { /** For the screen saver. */ plain?: boolean }) {
  const text = clockDigits(now, h24);
  const wide = w > h;
  // On an upright screen the hours stand above the minutes.
  const parts = wide ? [text] : text.split(':');
  const height = Math.min((h * (wide ? 0.86 : 0.36)), ...parts.map((p) => (w * 0.97) / digitsAspect(p)));
  const small = Math.max(15, Math.min(24, Math.min(w, h) * 0.055));
  return (
    <View style={styles.face} pointerEvents="none">
      {parts.map((p, i) => (
        <View key={i} style={{ marginTop: i ? -height * 0.14 : 0 }}>
          <Digits text={p} height={height} finish={finish} label={i ? '' : spokenTime(now, h24)} flip={!plain} playful plain={plain} />
        </View>
      ))}
      <View style={[wide ? styles.row : styles.column, { marginTop: wide ? -height * 0.02 : 4, gap: wide ? small : 0 }]}>
        <Line size={small} display style={{ color: ink.text }}>
          {longDate(now)}
        </Line>
        {!!line && (
          <Line size={small * 0.82} style={{ color: ink.soft, flexShrink: 1 }}>
            {line}
          </Line>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'baseline', maxWidth: '88%' },
  column: { alignItems: 'center', maxWidth: '88%' },
});
