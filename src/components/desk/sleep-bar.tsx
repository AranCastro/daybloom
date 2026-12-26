/** Sounds to fall asleep to, in one row at the foot of the clock. */
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { DeskButton } from '@/components/desk/desk-button';
import { Ink } from '@/components/desk/face';
import { playForSleep, stopSound, useSleepSound } from '@/lib/focus-sound';
import { SLEEP_SOUNDS, SoundId, soundOf } from '@/lib/sounds';
import { getState } from '@/lib/store';

const LENGTHS = [15, 30, 60, 480] as const;
const lengthText = (m: number) => (m === 480 ? 'All night' : `${m} min`);

export function SleepBar({ ink, now, onTouch }: { ink: Ink; now: Date; onTouch: () => void }) {
  const playing = useSleepSound();
  const [minutes, setMinutes] = useState<number>(30);
  const start = (id: SoundId, m: number) => void playForSleep(id, getState().settings.focusVolume, m).catch(() => stopSound());
  const longer = () => {
    onTouch();
    const next = LENGTHS[(LENGTHS.indexOf(minutes as (typeof LENGTHS)[number]) + 1) % LENGTHS.length];
    setMinutes(next);
    if (playing) start(playing.id, next);
  };
  const left = playing ? Math.max(1, Math.floor((playing.until - now.getTime()) / 60_000)) : 0;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} onScrollBeginDrag={onTouch} style={styles.bar} contentContainerStyle={styles.row}>
      {playing && <DeskButton ink={ink} main icon="mute" title={left > 90 ? 'Stop' : `Stop, ${left} min left`} onPress={() => (onTouch(), stopSound())} />}
      <DeskButton ink={ink} icon="clock" title={`For ${lengthText(minutes).toLowerCase()}`} onPress={longer} />
      {SLEEP_SOUNDS.map((id) => {
        const s = soundOf(id)!;
        return <DeskButton key={id} ink={ink} icon={s.icon} title={s.label} quiet selected={playing?.id === id} onPress={() => (onTouch(), start(id, minutes))} />;
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ bar: { flexGrow: 0, maxWidth: '100%' }, row: { gap: 8 } });
