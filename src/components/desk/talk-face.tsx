/** A clock for the room: time left in a talk or a class break, or a stopwatch. The whole screen changes colour near the end. */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { CodeCard } from '@/components/desk/card-face';
import { DeskButton } from '@/components/desk/desk-button';
import { Digits, digitsAspect } from '@/components/desk/digits';
import { FaceProps, Line } from '@/components/desk/face';
import { haptic } from '@/components/fx';
import { useNow } from '@/hooks/use-now';
import { clockDigits, spokenTime } from '@/lib/desk-clock';
import { cardCodes, hasCard } from '@/lib/desk-card';
import { useAppState } from '@/lib/store';
import { addMinutes, endTalk, LAST_MS, pauseTalk, resumeTalk, soonAt, startTalk, Talk, TALK_MINUTES, TALK_MODES, TalkMode, talkText, timeLeft, Tone, toneOf, useTalk } from '@/lib/talk';

const MODE: Record<TalkMode, string> = { talk: 'Talk', break: 'Class break', watch: 'Stopwatch' };
/** Deep enough for the pale numerals to read from the back of a room. */
const ROOM: Record<Tone, string | null> = { go: null, soon: '#7A4A06', last: '#A33C10', over: '#8C1518' };

/** The colour behind the whole face. */
export function TalkRoom({ night, on }: { night: boolean; on: boolean }) {
  const talk = useTalk();
  const now = useNow('second', on && !!talk && talk.since !== null);
  const color = talk && !night ? ROOM[toneOf(talk, now.getTime())] : null;
  return color ? <Animated.View key={color} entering={FadeIn.duration(700)} style={[StyleSheet.absoluteFill, { backgroundColor: color }]} pointerEvents="none" /> : null;
}

/** A short buzz as each stage begins, whichever face is showing. */
export function useTalkSignals(talk: Talk | null, on: boolean) {
  useEffect(() => {
    if (!on || !talk || talk.since === null || talk.mode === 'watch') return;
    const left = timeLeft(talk, Date.now());
    const marks = talk.mode === 'talk' ? [soonAt(talk.total), Math.min(LAST_MS, soonAt(talk.total)), 0] : [0];
    const ids = [...new Set(marks)].filter((m) => left > m).map((m) => setTimeout(() => haptic.success(), left - m));
    return () => ids.forEach(clearTimeout);
  }, [talk, on]);
}

type Props = Omit<FaceProps, 'line'> & { on: boolean; /** Buttons are put away while the room is looking. */ buttons: boolean };

export function TalkFace({ w, h, now: minute, night, finish, h24, ink, on, buttons }: Props) {
  const talk = useTalk();
  const now = useNow('second', on && !!talk && talk.since !== null);
  const card = useAppState((s) => s.settings.deskCard);
  const [mode, setMode] = useState<TalkMode>('talk');
  const [minutes, setMinutes] = useState<Record<TalkMode, number>>({ talk: 20, break: 15, watch: 0 });
  const wide = w > h;
  const t = Math.max(now.getTime(), minute.getTime());
  const tone = talk ? toneOf(talk, t) : 'go';
  const left = talk ? timeLeft(talk, t) : 0;
  const kind = talk?.mode ?? mode;
  const text = talk ? talkText(talk, t) : kind === 'watch' ? '00:00' : `${String(minutes[kind]).padStart(2, '0')}:00`;
  // During a break people can scan the card on the way back to their seats.
  const code = talk?.mode === 'break' && hasCard(card) ? cardCodes(card)[0] : undefined;
  const qr = wide ? Math.min(h * 0.56, w * 0.25) : Math.min(w * 0.5, h * 0.25);
  const showButtons = buttons || !talk;
  const room = code && wide ? w - qr * 1.2 - w * 0.05 : w * 0.96;
  // Seven lengths and Start take about 620 dp; on a narrower screen they need a second row.
  const rows = !talk && wide && w < 640 ? 0.34 : 0.48;
  const height = Math.min(h * (wide ? (showButtons ? rows : 0.66) : 0.24), room / digitsAspect(text.length > 5 ? '0:00:00' : '00:00', true));
  const back = new Date(t + Math.max(0, left));
  const title = !talk
    ? kind === 'watch'
      ? 'Count up from zero'
      : kind === 'break'
        ? `Back at ${spokenOr(new Date(minute.getTime() + minutes.break * 60_000), h24)}`
        : 'Time your talk'
    : talk.since === null
      ? 'Paused'
      : talk.mode === 'watch'
        ? 'Stopwatch'
        : tone === 'over'
          ? talk.mode === 'break'
            ? 'We are starting again'
            : 'Over by'
          : talk.mode === 'break'
            ? `Back at ${spokenOr(back, h24)}`
            : tone === 'last'
              ? 'Last minute'
              : tone === 'soon'
                ? 'Time to wrap up'
                : 'Time left';
  const color = tone === 'go' || night ? ink.text : '#FFFFFF';
  return (
    <View style={[styles.face, { flexDirection: wide ? 'row' : 'column', gap: w * 0.05 }]} pointerEvents="box-none">
      <View style={{ alignItems: 'center', maxWidth: room }} pointerEvents="box-none">
        {/* Taps go through to the screen behind, which brings the buttons back. */}
        <View style={{ alignItems: 'center' }} pointerEvents="none">
          <Line size={Math.max(20, Math.min(w, h) * (showButtons ? 0.07 : 0.095))} display style={{ color }}>
            {title}
          </Line>
          <Digits text={text} height={height} finish={tone === 'go' || night ? finish : 'jasmine'} label={`${title} ${text}`} even />
        </View>
        {showButtons && (
          <View style={styles.buttons} pointerEvents="box-none">
            {!talk && TALK_MODES.map((m) => <DeskButton key={m} ink={ink} title={MODE[m]} selected={m === mode} onPress={() => setMode(m)} />)}
          </View>
        )}
        {showButtons && (
          <View style={styles.buttons} pointerEvents="box-none">
            {!talk && TALK_MINUTES[mode].map((m) => <DeskButton key={m} ink={ink} title={`${m}`} selected={m === minutes[mode]} quiet onPress={() => setMinutes({ ...minutes, [mode]: m })} />)}
            {!talk && <DeskButton ink={ink} main icon="start" title="Start" onPress={() => startTalk(mode, minutes[mode])} />}
            {talk && (
              <>
                {talk.since === null ? <DeskButton ink={ink} main icon="start" title="Resume" onPress={() => resumeTalk()} /> : <DeskButton ink={ink} title="Pause" onPress={() => pauseTalk()} />}
                {talk.mode !== 'watch' && <DeskButton ink={ink} title="1 more minute" onPress={() => addMinutes(1)} />}
                {talk.mode !== 'watch' && <DeskButton ink={ink} title="5 more" onPress={() => addMinutes(5)} />}
                <DeskButton ink={ink} title="End" onPress={endTalk} />
              </>
            )}
          </View>
        )}
      </View>
      {code && (
        <View pointerEvents="none">
          <CodeCard data={code.data} size={qr} caption={code.hint} night={night} />
        </View>
      )}
    </View>
  );
}

const spokenOr = (d: Date, h24: boolean) => (h24 ? clockDigits(d, true) : spokenTime(d, false));

const styles = StyleSheet.create({
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 10 },
});
