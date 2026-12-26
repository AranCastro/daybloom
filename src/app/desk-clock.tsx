/**
 * Desk clock: Daybloom on its stand or charger, turned on its side. Eleven faces to swipe through,
 * chosen and ordered in desk-setup.tsx, with a dim red look at night.
 */
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useIsFocused } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BloomFace } from '@/components/desk/bloom-face';
import { CardFace } from '@/components/desk/card-face';
import { DatesFace } from '@/components/desk/dates-face';
import { DayFace } from '@/components/desk/day-face';
import { DeskButton } from '@/components/desk/desk-button';
import { EarthFace } from '@/components/desk/earth-face';
import { FINISH, INK, Ink, Line, NIGHT_INK } from '@/components/desk/face';
import { FocusFace, Reward } from '@/components/desk/focus-face';
import { GardenFace } from '@/components/desk/garden-face';
import { NumeralsFace } from '@/components/desk/numerals-face';
import { PairFace } from '@/components/desk/pair-face';
import { PhotosFace } from '@/components/desk/photos-face';
import { SleepBar } from '@/components/desk/sleep-bar';
import { TalkFace, TalkRoom, useTalkSignals } from '@/components/desk/talk-face';
import { haptic } from '@/components/fx';
import { Icon } from '@/components/icons';
import { tap } from '@/components/ui';
import { useAppActive } from '@/hooks/use-app-active';
import { useBattery } from '@/hooks/use-battery';
import { useNightLook } from '@/hooks/use-night-look';
import { useNow } from '@/hooks/use-now';
import { LARGE_SCREEN_DP } from '@/hooks/use-phone-portrait';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { lockNow, useLock } from '@/lib/app-lock';
import { dayKey } from '@/lib/dates';
import { BATTERY_AWAKE_MS, driftAt, nextLine } from '@/lib/desk-clock';
import { FACE_INFO, faceForHour, shownFaces } from '@/lib/desk-setup';
import { completeIfOver, completeFocus, fmtClock, remaining } from '@/lib/focus';
import { useSleepSound } from '@/lib/focus-sound';
import { alarmText, dimScreen, nextAlarm } from '@/lib/standby';
import { DESK_FINISHES, DeskFace, DeskFinish, getState, setSettings, useAppState } from '@/lib/store';
import { elapsed, timeLeft, useTalk } from '@/lib/talk';
import { refreshWeather } from '@/lib/weather';

const CONTROLS_MS = 5000;
/** "Follow the day" leaves a face alone for this long after a touch. */
const HANDS_OFF_MS = 10 * 60_000;
/** On battery, a stopwatch left running (or a talk a quarter of this over its time) no longer keeps the screen on. */
const FORGOTTEN_MS = 2 * 3_600_000;
/** Faces with buttons of their own. They make room by moving down, as shrinking would leave the buttons too small to hit. */
const BUTTONS: readonly DeskFace[] = ['focus', 'talk', 'day', 'card'];
/** Height taken by the controls at the top, and again at the bottom. */
const BAR = 66;

export default function DeskClock() {
  // Its own size once it is laid out: the phone's can be out of date just after the screen saver.
  const phoneSize = useWindowDimensions();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const { width: w, height: h } = size ?? phoneSize;
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const appActive = useAppActive();
  const on = focused && appActive;
  const reduceMotion = useReduceMotion();
  const prefs = useAppState((s) => s.settings);
  const active = useAppState((s) => s.focus.active);
  const tasks = useAppState((s) => s.tasks);
  const lock = useLock();
  const running = !!active && active.endAt !== null;

  const now = useNow('minute', on);
  const ticking = useNow('second', on && running);
  // It stands still while no timer runs, so the later of the two is the present.
  const second = ticking > now ? ticking : now;
  const battery = useBattery(now.getMinutes());

  const talk = useTalk();
  useTalkSignals(talk, on);
  const [reward, setReward] = useState<Reward | null>(null);
  // A running timer opens on its own face; otherwise the face for the hour, or the one used last.
  const [face, setFace] = useState<DeskFace>(() => (active ? 'focus' : talk ? 'talk' : prefs.deskAuto ? faceForHour(new Date().getHours()) : prefs.deskFace));
  const must: DeskFace[] = [...(active || reward ? (['focus'] as const) : []), ...(talk ? (['talk'] as const) : [])];
  const faces = shownFaces(prefs, must);
  const index = Math.max(0, faces.indexOf(face));
  const pager = useRef<ScrollView>(null);
  const scroll = useSharedValue(index * w);
  const { night, choose: chooseNight } = useNightLook(now, prefs.deskNight, on);
  const ink = night ? NIGHT_INK : INK;
  const finish = night ? 'ember' : prefs.deskFinish;

  /* Phones lie on their side here and stand upright again on leaving; larger screens turn freely. */
  const phone = Math.min(w, h) < LARGE_SCREEN_DP;
  useEffect(() => {
    if (!phone || !focused || Platform.OS !== 'android') return;
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    };
  }, [phone, focused]);

  // Keep the same face in view when the screen turns, or when faces are added, left out or moved.
  const place = useRef(index);
  const list = faces.join();
  const latest = useRef(index);
  useEffect(() => {
    latest.current = index;
  });
  useEffect(() => {
    place.current = latest.current;
    pager.current?.scrollTo({ x: place.current * w, animated: false });
    scroll.set(place.current * w);
  }, [w, list, scroll]);

  // Android stops a scroll at the end of the row as it was: once the wider row is laid out, the face takes its
  // place again, or a late one would leave the clock between pages, where nothing is drawn.
  const onRowLaidOut = (width: number) => {
    if (Math.abs(width - faces.length * w) > faces.length) return;
    pager.current?.scrollTo({ x: place.current * w, animated: false });
    scroll.set(place.current * w);
  };

  const go = (to: DeskFace) => {
    const i = faces.indexOf(to);
    if (i < 0) return;
    // Only the neighbours are drawn, so a longer way is a cut, not a slide past empty faces.
    const near = Math.abs(i - place.current) <= 1;
    place.current = i;
    setFace(to);
    setSettings({ deskFace: to });
    pager.current?.scrollTo({ x: i * w, animated: near && !reduceMotion });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement } = e.nativeEvent;
    scroll.set(contentOffset.x);
    // While the screen turns, the offset still belongs to the old width.
    if (Math.abs(layoutMeasurement.width - w) > 1) return;
    const i = Math.min(faces.length - 1, Math.max(0, Math.round(contentOffset.x / w)));
    if (Math.abs(contentOffset.x - i * w) > 2 || i === place.current) return;
    place.current = i;
    setFace(faces[i]);
    setSettings({ deskFace: faces[i] });
  };

  /* A session that ends grows its flower here, whichever face is showing. */
  const goTo = useRef(go);
  useEffect(() => {
    goTo.current = go;
  });
  useEffect(() => {
    if (!on || !running) return;
    const a = getState().focus.active;
    if (!a || remaining(a) > 0) return;
    const id = setTimeout(() => {
      const r = a.kind === 'focus' ? completeFocus() : (completeIfOver(), null);
      haptic.success();
      if (r) {
        setReward(r);
        goTo.current('focus');
      }
    }, 0);
    return () => clearTimeout(id);
  }, [on, running, second]);

  /* Controls show on a tap and go away on their own, except for a screen reader. */
  const [controls, setControls] = useState(true);
  const [reader, setReader] = useState(false);
  const [touched, setTouched] = useState(() => Date.now());
  useEffect(() => {
    // The web cannot tell, and always answers yes.
    if (Platform.OS === 'web') return;
    AccessibilityInfo.isScreenReaderEnabled().then(setReader).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setReader);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!controls || reader) return;
    const id = setTimeout(() => setControls(false), CONTROLS_MS);
    return () => clearTimeout(id);
  }, [controls, reader, touched]);
  const touch = () => setTouched(Date.now());
  const pick = (deskFinish: DeskFinish) => {
    touch();
    setSettings({ deskFinish });
  };

  /* "Follow the day": a new face as the hours change, unless a timer runs or someone has just touched the screen. */
  const hour = now.getHours();
  const free = !active && !talk && !reward;
  const suits = faceForHour(hour);
  const followed = useRef(suits);
  const rested = now.getTime() - touched > HANDS_OFF_MS;
  useEffect(() => {
    // A change that came at a bad moment is made as soon as the screen has rested.
    if (!on || !prefs.deskAuto || followed.current === suits || !free || !rested) return;
    const id = setTimeout(() => {
      followed.current = suits;
      goTo.current(suits);
    }, 0);
    return () => clearTimeout(id);
  }, [on, suits, prefs.deskAuto, free, rested]);
  // A new flower nobody picks up makes way for the clock again; it is in the garden already.
  useEffect(() => {
    if (!reward) return;
    const id = setTimeout(() => setReward(null), HANDS_OFF_MS);
    return () => clearTimeout(id);
  }, [reward]);

  // The weather, if it is switched on; a reading is kept for 30 minutes.
  const tenth = Math.floor(now.getMinutes() / 10);
  useEffect(() => {
    if (on && prefs.liveWeather) void refreshWeather(false);
  }, [on, prefs.liveWeather, tenth]);

  /* On the charger, or with a timer running, the screen stays on; on battery it may sleep after a while. */
  const talking = !!talk && talk.since !== null && (talk.mode === 'watch' ? elapsed(talk, now.getTime()) < FORGOTTEN_MS : timeLeft(talk, now.getTime()) > -FORGOTTEN_MS / 4);
  const awake = on && (battery.plugged !== false || running || talking || now.getTime() - touched < BATTERY_AWAKE_MS);
  useEffect(() => {
    if (!awake) return;
    activateKeepAwakeAsync('desk').catch(() => {});
    return () => {
      deactivateKeepAwake('desk').catch(() => {});
    };
  }, [awake]);

  // Left standing longer than the app lock allows, the rest of the app asks for the PIN again.
  const lockAfter = lock.enabled ? Math.max(60, lock.after) * 1000 : null;
  const limit = useRef(lockAfter);
  useEffect(() => {
    limit.current = lockAfter;
  }, [lockAfter]);
  const opened = useRef(0);
  const guard = useRef(() => {
    if (limit.current !== null && Date.now() - opened.current >= limit.current) lockNow();
  });
  useEffect(() => {
    opened.current = Date.now();
    const leave = guard.current;
    return leave;
  }, []);

  // The row of names keeps the present one in view.
  const tabs = useRef<ScrollView>(null);
  useEffect(() => {
    if (!controls) return;
    const id = setTimeout(() => tabs.current?.scrollTo({ x: Math.max(0, index * 116 - w * 0.35), animated: false }), 0);
    return () => clearTimeout(id);
  }, [controls, index, w]);

  const shown = controls || reader;
  /* The screen itself goes down with the night look, and comes up while the controls are in use. */
  const dim = on && night && !shown;
  useEffect(() => {
    if (!dim) return;
    dimScreen(true);
    return () => dimScreen(false);
  }, [dim]);

  /* Sleep sounds take the place of the face names. A focus session has its own sound. */
  const sleeping = useSleepSound();
  const [sounds, setSounds] = useState(false);
  const soundBar = sounds && !running;

  // With the controls up, the face steps back to make room for them.
  const back = useSharedValue(1);
  useEffect(() => {
    back.set(reduceMotion ? Number(shown) : withTiming(Number(shown), { duration: 280 }));
  }, [shown, reduceMotion, back]);
  const smaller = w > h ? 1 - (BAR * 2) / h : 0.84;
  const stepBack = useAnimatedStyle(() => ({ transform: [{ scale: 1 - (1 - smaller) * back.get() }] }));
  const lower = w > h && h < 480 && !reader && !soundBar;
  // There the names give way to an arrow on each side.
  const sides = lower && BUTTONS.includes(face);
  const moveDown = useAnimatedStyle(() => ({ transform: [{ translateY: (BAR / 2) * back.get() }, { scale: 1 - (BAR / h) * back.get() }] }));

  const drift = driftAt(now);
  const pad = { left: Math.max(insets.left, 16), right: Math.max(insets.right, 16) };
  const inner = w - pad.left - pad.right;
  const timer = active ? `${active.kind === 'break' ? 'Break' : 'Focus'}: ${fmtClock(remaining(active, second.getTime()))} left${running ? '' : ', paused'}` : null;
  const alarm = alarmText(nextAlarm(), now, prefs.clock24);
  const line = timer ?? (night && alarm ? alarm : lock.enabled ? alarm : (nextLine(tasks, dayKey(now), now) ?? alarm));
  const common = { w: inner, h, now, night, finish, h24: prefs.clock24, ink, line } as const;

  const wide = w > h;
  const tinted = !night && face !== 'garden' && face !== 'photos' && face !== 'card' && face !== 'focus';
  const color = night ? ink.text : FINISH[prefs.deskFinish].color;
  const toggle = () => {
    touch();
    setControls(!controls);
  };
  // Its page shows names the clock itself keeps hidden.
  const setup = () => {
    touch();
    guard.current();
    router.push('/desk-setup');
  };

  return (
    <View
      style={styles.root}
      onTouchStart={touch}
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width > 0 && layout.height > 0) setSize((was) => (was?.width === layout.width && was.height === layout.height ? was : { width: layout.width, height: layout.height }));
      }}>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        contentOffset={{ x: index * w, y: 0 }}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onContentSizeChange={onRowLaidOut}
        onScrollBeginDrag={touch}>
        {faces.map((f, i) => (
          <View key={f} style={{ width: w, height: h, overflow: 'hidden' }} accessibilityElementsHidden={i !== index} importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}>
            <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={toggle} />
            {f === 'garden' && Math.abs(i - index) <= 1 && <GardenFace {...common} w={w} scroll={scroll} at={i} drift={drift} />}
            {f === 'photos' && Math.abs(i - index) <= 1 && <PhotosFace {...common} w={w} drift={drift} inset={{ left: pad.left, bottom: Math.max(insets.bottom, 12) + (shown ? BAR : 0) }} />}
            {f === 'talk' && i === index && <TalkRoom night={night} on={on} />}
            {f !== 'garden' && f !== 'photos' && Math.abs(i - index) <= 1 && (
              <Animated.View style={[StyleSheet.absoluteFill, { left: pad.left + drift.x, right: pad.right - drift.x, top: drift.y, bottom: -drift.y }, lower && BUTTONS.includes(f) ? moveDown : stepBack]} pointerEvents="box-none">
                {f === 'bloom' && <BloomFace {...common} />}
                {f === 'numerals' && <NumeralsFace {...common} />}
                {f === 'focus' && <FocusFace {...common} now={running ? second : now} reward={reward} onCollect={() => setReward(null)} hideNames={lock.enabled} />}
                {f === 'pair' && <PairFace {...common} color={color} hideNames={lock.enabled} onTap={toggle} />}
                {f === 'earth' && <EarthFace {...common} pin={color} />}
                {f === 'talk' && <TalkFace {...common} on={on && i === index} buttons={shown} />}
                {f === 'dates' && <DatesFace {...common} hideNames={lock.enabled} onSetup={setup} />}
                {f === 'card' && <CardFace {...common} onSetup={setup} />}
                {f === 'day' && <DayFace {...common} hideNames={lock.enabled} />}
              </Animated.View>
            )}
          </View>
        ))}
      </ScrollView>

      {shown && (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(260)} style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <View style={[styles.top, { left: pad.left, right: pad.right, top: Math.max(insets.top, 12) }]} pointerEvents="box-none">
            <View style={[styles.battery, { backgroundColor: ink.panel, borderColor: ink.line, opacity: battery.level === null ? 0 : 1 }]} accessible accessibilityLabel={battery.level === null ? undefined : `Battery ${battery.level}%${battery.plugged ? ', charging' : ''}`}>
              {battery.plugged && <Icon name="bolt" color={ink.text} size={15} />}
              <Line size={14} strong style={{ color: ink.text }}>{`${battery.level ?? 0}%`}</Line>
            </View>
            {wide && tinted && <Swatches value={prefs.deskFinish} ink={ink} onPick={pick} />}
            <View style={styles.group}>
              <Round icon="settings" label="Set up the desk clock" ink={ink} onPress={setup} />
              {!running && <Round icon="noise" label="Sleep sounds" on={soundBar || !!sleeping} ink={ink} onPress={() => (touch(), setSounds(!soundBar))} />}
              <Round icon="moon" label="Night look" on={night} ink={ink} onPress={() => (touch(), chooseNight(!night))} />
              <Round icon="close" label="Close the desk clock" ink={ink} onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
            </View>
          </View>
          <View style={[styles.bottom, { bottom: Math.max(insets.bottom, 12), left: pad.left, right: pad.right }]} pointerEvents="box-none">
            {!wide && tinted && <Swatches value={prefs.deskFinish} ink={ink} onPick={pick} />}
            {soundBar ? <SleepBar ink={ink} now={now} onTouch={touch} /> : sides ? null : <ScrollView ref={tabs} horizontal showsHorizontalScrollIndicator={false} onScrollBeginDrag={touch} style={styles.tabBar} contentContainerStyle={styles.tabs}>
              {faces.map((f, i) => (
                <DeskButton key={f} ink={ink} title={FACE_INFO[f].name} selected={i === index} onPress={() => (touch(), go(f))} />
              ))}
            </ScrollView>}
          </View>
          {sides && <Sides before={faces[index - 1]} after={faces[index + 1]} left={pad.left} right={pad.right} ink={ink} onPick={(f) => (touch(), go(f))} />}
        </Animated.View>
      )}
    </View>
  );
}

/** The faces on either side, as arrows. */
function Sides({ before, after, left, right, ink, onPick }: { before?: DeskFace; after?: DeskFace; left: number; right: number; ink: Ink; onPick: (f: DeskFace) => void }) {
  return (
    <>
      {before && (
        <View style={[styles.side, { left }]} pointerEvents="box-none">
          <Round icon="back" label={FACE_INFO[before].name} ink={ink} onPress={() => onPick(before)} />
        </View>
      )}
      {after && (
        <View style={[styles.side, { right }]} pointerEvents="box-none">
          <Round icon="arrow" label={FACE_INFO[after].name} ink={ink} onPress={() => onPick(after)} />
        </View>
      )}
    </>
  );
}

function Swatches({ value, ink, onPick }: { value: DeskFinish; ink: Ink; onPick: (f: DeskFinish) => void }) {
  return (
    <View style={[styles.swatches, { backgroundColor: ink.panel, borderColor: ink.line }]} accessibilityRole="radiogroup">
      {DESK_FINISHES.map((f) => (
        <Pressable
          key={f}
          onPress={() => (tap(), onPick(f))}
          accessibilityRole="radio"
          accessibilityState={{ checked: f === value }}
          accessibilityLabel={FINISH[f].name}
          style={styles.swatch}>
          <View style={[styles.dot, { backgroundColor: FINISH[f].color, borderColor: f === value ? ink.text : 'transparent' }]} />
        </Pressable>
      ))}
    </View>
  );
}

function Round({ icon, label, on, ink, onPress }: { icon: 'moon' | 'close' | 'settings' | 'noise' | 'back' | 'arrow'; label: string; on?: boolean; ink: Ink; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => (tap(), onPress())}
      accessibilityRole={on === undefined ? 'button' : 'switch'}
      accessibilityState={on === undefined ? undefined : { checked: on }}
      accessibilityLabel={label}
      style={[styles.round, { backgroundColor: on ? ink.fill : ink.panel, borderColor: on ? ink.fill : ink.line }]}>
      <Icon name={icon} color={on ? ink.onFill : ink.text} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  top: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  battery: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1 },
  group: { flexDirection: 'row', gap: 10 },
  round: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  side: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  bottom: { position: 'absolute', alignItems: 'center', gap: 10 },
  swatches: { flexDirection: 'row', borderRadius: 24, borderWidth: 1, paddingHorizontal: 6 },
  swatch: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 3 },
  tabBar: { flexGrow: 0, maxWidth: '100%' },
  tabs: { gap: 8 },
});
