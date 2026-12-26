/** The focus timer: a potted plant that grows as the session runs, and the time left in 3D numerals. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { confirmStop } from '@/components/confirm-stop';
import { DeskButton } from '@/components/desk/desk-button';
import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { Flower, Plant, PLANT_ASPECT } from '@/components/flower';
import { fmtClock, FocusPreset, FocusSession, pauseTimer, PRESETS, remaining, resumeTimer, startBreak, startFocus, stopTimer } from '@/lib/focus';
import { FlowerKind } from '@/lib/flowers';
import { useAppState } from '@/lib/store';

export type Reward = { flower: FlowerKind; session: FocusSession };

type Props = Omit<FaceProps, 'line'> & { reward: Reward | null; onCollect: () => void; /** The lock is on: no task names on a screen left standing. */ hideNames: boolean };

export function FocusFace({ w, h, now, night, finish, ink, reward, onCollect, hideNames }: Props) {
  const active = useAppState((s) => s.focus.active);
  const usual = useAppState((s) => s.settings.focusPreset);
  const task = useAppState((s) => s.tasks.find((x) => x.id === s.focus.active?.taskId)?.title);
  const [picked, setPicked] = useState<FocusPreset | null>(null);
  const preset = active?.preset ?? picked ?? usual;
  const wide = w > h;
  const tall = wide ? h * 0.92 : h * 0.44;
  // The clock's minute can lag behind a timer that has only just started.
  const left = active ? Math.min(active.total, remaining(active, now.getTime())) : PRESETS[preset].focus * 60_000;
  const grow = active ? (active.kind === 'break' ? 1 : 1 - left / active.total) : 0;
  const text = fmtClock(left);
  const room = wide ? w - tall * PLANT_ASPECT - w * 0.1 : w * 0.9;
  const height = Math.min(h * (wide ? 0.5 : 0.2), room / digitsAspect('00:00', true));
  const title = reward
    ? `You grew a ${reward.flower.name}`
    : active
      ? active.kind === 'break'
        ? 'Rest your eyes'
        : active.endAt === null
          ? 'Paused'
          : task && !hideNames
            ? task
            : 'Growing'
      : 'Grow a flower';

  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column', gap: wide ? w * 0.04 : 8 }]} pointerEvents="box-none">
      <View style={{ height: tall, width: tall * (reward ? 0.9 : PLANT_ASPECT), alignItems: 'center', justifyContent: 'center', opacity: night ? 0.5 : 1 }} pointerEvents="none">
        {reward ? (
          <Animated.View entering={ZoomIn.springify().damping(11)}>
            <Flower kind={reward.flower} size={tall * 0.96} stem />
          </Animated.View>
        ) : (
          <Plant size={tall} grow={grow} />
        )}
      </View>
      <View style={{ width: reward ? undefined : room, alignItems: wide ? 'flex-start' : 'center', gap: 4 }} pointerEvents="box-none">
        {/* The text lets taps through to the screen behind, which shows and hides the controls. */}
        <View pointerEvents="none">
          <Line size={Math.max(20, Math.min(w, h) * 0.065)} display style={{ color: ink.text }}>
            {title}
          </Line>
        </View>
        {reward ? (
          <Animated.View entering={FadeIn.delay(300)} style={[styles.buttons, { marginTop: 14 }]}>
            <DeskButton main ink={ink} icon="leaf" title={`${PRESETS[preset].rest}-minute break`} onPress={() => (onCollect(), void startBreak(preset))} />
            <DeskButton ink={ink} title="Done" onPress={onCollect} />
          </Animated.View>
        ) : (
          <>
            <View pointerEvents="none" style={{ alignItems: wide ? 'flex-start' : 'center', gap: 4 }}>
              <Digits text={text} height={height} finish={finish} label={`${text} left`} even />
              <View style={[styles.track, { backgroundColor: ink.line, width: digitsAspect('00:00', true) * height }]}>
                <View style={{ width: `${(active ? 1 - left / active.total : 0) * 100}%`, height: '100%', borderRadius: 3, backgroundColor: active?.kind === 'break' ? '#6CC4A6' : ink.text }} />
              </View>
            </View>
            <View style={styles.buttons} pointerEvents="box-none">
              {!active &&
                (Object.keys(PRESETS) as FocusPreset[]).map((k) => (
                  <DeskButton key={k} ink={ink} title={`${PRESETS[k].focus}`} selected={k === preset} quiet onPress={() => setPicked(k)} />
                ))}
              {!active && <DeskButton ink={ink} main icon="start" title="Start" onPress={() => void startFocus(preset)} />}
              {active?.kind === 'focus' && (
                <>
                  {active.endAt === null ? (
                    <DeskButton ink={ink} main icon="start" title="Resume" onPress={() => void resumeTimer()} />
                  ) : (
                    <DeskButton ink={ink} title="Pause" onPress={() => void pauseTimer()} />
                  )}
                  <DeskButton ink={ink} title="Stop" onPress={() => confirmStop(() => void stopTimer())} />
                </>
              )}
              {active?.kind === 'break' && <DeskButton ink={ink} title="End break" onPress={() => void stopTimer()} />}
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 12 },
});
