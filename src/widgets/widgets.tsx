'use no memo';
/**
 * Daybloom home-screen widgets (Android). Each widget is a plain function of the
 * app snapshot, its size and a palette; the native side draws it on the home screen,
 * and components/widget-mock.tsx draws the same tree inside the app as a preview.
 *
 * Taps either open a screen (OPEN_URI with a daybloom:// link) or run a small
 * action in the background (see widgets/task-handler.ts).
 */
import type { ImageRequireSource, ImageSourcePropType } from 'react-native';
import { FlexWidget, ImageWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { FLOWER_ART, MOOD_ART, SKY_ART, STEM_ART } from '@/lib/art';
import { CIRCLE } from '@/lib/circle';
import { MOODS } from '@/lib/moods';
import { QUADRANTS } from '@/lib/quadrants';
import type { Snapshot } from '@/widgets/data';
import { budSvg, doneSvg, dotSvg, iconSvg, ringSvg, tickSvg, whatsappSvg } from '@/widgets/svg';

// ── Palette ──────────────────────────────────────────────────────────────────

export type WidgetPalette = {
  from: `#${string}`;
  to: `#${string}`;
  ink: `#${string}`;
  dim: `#${string}`;
  muted: `#${string}`;
  line: `#${string}`;
  chip: `#${string}`;
  brand: `#${string}`;
  brandInk: `#${string}`;
  accent: `#${string}`;
  mode: 'light' | 'dark';
  /** Background opacity 0.4–1 (matrix widgets let the user choose). */
  alpha?: number;
};

export const LIGHT: WidgetPalette = {
  from: '#FBF6EF',
  to: '#EEF4EE',
  ink: '#1D1B18',
  dim: '#6B655C',
  muted: '#9A9288',
  line: '#E6DED3',
  chip: '#FFFFFF',
  brand: '#2F4A3F',
  brandInk: '#FFFFFF',
  accent: '#D0683E',
  mode: 'light',
};

export const DARK: WidgetPalette = {
  from: '#221E1A',
  to: '#16221D',
  ink: '#F3EEE7',
  dim: '#AAA196',
  muted: '#7F776D',
  line: '#35302A',
  chip: '#2B2723',
  brand: '#A8D0BC',
  brandInk: '#10201A',
  accent: '#F0936B',
  mode: 'dark',
};

const DISPLAY = 'Fraunces_600SemiBold';
const BOLD = 'Manrope_700Bold';
const BODY = 'Manrope_500Medium';

export type WidgetProps = {
  s: Snapshot;
  p: WidgetPalette;
  width: number;
  height: number;
  flash?: string;
  /** Text size multiplier (Small 0.9, Default 1, Large 1.15). */
  scale?: number;
  /** Matrix: tick circles. Circle: call and message buttons. */
  checkbox?: boolean;
};

type Rgba = `rgba(${number}, ${number}, ${number}, ${number})`;

/** #RRGGBB at the palette's opacity. */
function bg(hex: `#${string}`, alpha = 1): `#${string}` | Rgba {
  if (alpha >= 1) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Deep links into the app (scheme "daybloom" in app.json). */
export const LINK = {
  today: 'daybloom://today',
  garden: 'daybloom://journey',
  matrix: 'daybloom://matrix',
  circle: 'daybloom://circle',
  focus: (preset?: string) => (preset ? `daybloom://focus?preset=${preset}` : 'daybloom://focus'),
};

function open(uri: string) {
  return { clickAction: 'OPEN_URI', clickActionData: { uri } } as const;
}

// ── Shared pieces ────────────────────────────────────────────────────────────

function Shell({ p, children, padding = 14, uri, app }: { p: WidgetPalette; children: any; padding?: number; uri?: string; app?: boolean }) {
  return (
    <FlexWidget
      {...(uri ? open(uri) : app ? { clickAction: 'OPEN_APP' } : {})}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        borderRadius: 24,
        padding,
        backgroundGradient: { from: bg(p.from, p.alpha), to: bg(p.to, p.alpha), orientation: 'TL_BR' },
      }}
    >
      {children}
    </FlexWidget>
  );
}

function Label({ text, p }: { text: string; p: WidgetPalette }) {
  return <TextWidget text={text.toUpperCase()} style={{ fontSize: 10, fontFamily: BOLD, color: p.dim, letterSpacing: 0.12 }} />;
}

function Spacer({ size }: { size: number }) {
  return <FlexWidget style={{ height: size, width: size }} />;
}

/** One of the app's 3D pictures. */
function Art({ image, size, gap = 0 }: { image: ImageSourcePropType; size: number; gap?: number }) {
  return <ImageWidget image={image as ImageRequireSource} imageWidth={size} imageHeight={size} style={{ height: size, width: size, marginRight: gap }} />;
}

function Grow() {
  return <FlexWidget style={{ flex: 1 }} />;
}

/** Shown on every widget until onboarding is done. */
function Welcome({ p }: { p: WidgetPalette }) {
  return (
    <Shell p={p} app>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', height: 'match_parent', width: 'match_parent' }}>
        <SvgWidget svg={budSvg(40)} style={{ height: 40, width: 40 }} />
        <Spacer size={10} />
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget text="Daybloom" style={{ fontSize: 16, fontFamily: DISPLAY, color: p.ink }} />
          <TextWidget text="Open the app to begin" style={{ fontSize: 12, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />
        </FlexWidget>
      </FlexWidget>
    </Shell>
  );
}

// ── 1. Mood check-in ─────────────────────────────────────────────────────────

/** Five mood orbs; one tap checks in from the home screen (and grows the day's flower). */
export function CheckInWidget({ s, p, width, height, flash }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const tall = height >= 120;
  const wide = !tall && width >= 340;
  const orb = tall ? Math.min(46, Math.floor((width - 40) / 6)) : wide ? Math.min(38, Math.floor((width - 190) / 5.4)) : Math.min(34, Math.floor((width - 32) / 6.4));
  const title = s.mood ? 'Today, noted.' : 'How is today?';
  const status = flash ?? (s.moodLabel ? `Noted: ${s.moodLabel}` : 'One tap is enough');

  const orbs = (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', ...(wide ? {} : { width: 'match_parent', justifyContent: 'space-between' }) }}>
      {MOODS.map((m, i) => (
        <FlexWidget key={m.value} style={{ flexDirection: 'row', alignItems: 'center' }}>
          {i > 0 && wide && <Spacer size={6} />}
          <FlexWidget
            clickAction="MOOD"
            clickActionData={{ value: m.value }}
            accessibilityLabel={`Check in: ${m.label}`}
            style={{ alignItems: 'center' }}
          >
            {s.mood === m.value ? (
              <FlexWidget style={{ height: orb, width: orb, borderRadius: orb / 2, borderWidth: 2, borderColor: p.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Art image={MOOD_ART[`${m.value}-plain`]} size={orb - 8} />
              </FlexWidget>
            ) : (
              <Art image={MOOD_ART[`${m.value}-plain`]} size={orb} />
            )}
            {tall && (
              <TextWidget
                text={m.label}
                style={{ fontSize: 10, fontFamily: s.mood === m.value ? BOLD : BODY, color: s.mood === m.value ? p.ink : p.dim, marginTop: 4 }}
              />
            )}
          </FlexWidget>
        </FlexWidget>
      ))}
    </FlexWidget>
  );

  if (tall) {
    return (
      <Shell p={p} padding={16}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent' }}>
          <FlexWidget style={{ flex: 1 }} {...open(LINK.today)}>
            <Label text="Daybloom" p={p} />
            <TextWidget text={title} style={{ fontSize: 19, fontFamily: DISPLAY, color: p.ink }} />
          </FlexWidget>
          {s.streak > 0 && <StreakPill s={s} p={p} />}
        </FlexWidget>
        <Grow />
        {orbs}
        <Grow />
        <TextWidget text={status} style={{ fontSize: 11, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />
      </Shell>
    );
  }

  if (wide) {
    return (
      <Shell p={p} padding={12}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', height: 'match_parent', width: 'match_parent' }}>
          <FlexWidget style={{ flex: 1, paddingLeft: 4 }} {...open(LINK.today)}>
            <TextWidget text={title} style={{ fontSize: 16, fontFamily: DISPLAY, color: p.ink }} maxLines={1} truncate="END" />
            <TextWidget text={status} style={{ fontSize: 11, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />
          </FlexWidget>
          {orbs}
        </FlexWidget>
      </Shell>
    );
  }

  // Standard 4 × 1: a title line, then the five orbs across the full width.
  return (
    <Shell p={p} padding={12}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent', paddingHorizontal: 2 }} {...open(LINK.today)}>
        <TextWidget text={title} style={{ fontSize: 14, fontFamily: DISPLAY, color: p.ink }} maxLines={1} truncate="END" />
        <FlexWidget style={{ flex: 1 }} />
        <TextWidget text={status} style={{ fontSize: 11, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />
      </FlexWidget>
      <Grow />
      {orbs}
    </Shell>
  );
}

function StreakPill({ s, p }: { s: Snapshot; p: WidgetPalette }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: p.chip, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 }}>
      <SvgWidget svg={iconSvg('flame', p.accent, 14, p.accent)} style={{ height: 14, width: 14 }} />
      <Spacer size={4} />
      <TextWidget text={String(s.streak)} style={{ fontSize: 12, fontFamily: BOLD, color: p.ink }} />
    </FlexWidget>
  );
}

// ── 2. Garden ────────────────────────────────────────────────────────────────

export function GardenWidget({ s, p, width }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const g = s.garden;
  const wide = width >= 240;
  const hero = (size: number) => (g.latest ? <Art image={STEM_ART[g.latest.id]} size={size} /> : <SvgWidget svg={budSvg(72)} style={{ height: size, width: size }} />);
  const count = `${g.total} ${g.total === 1 ? 'bloom' : 'blooms'}`;
  const sub = g.today ? `${g.today} today` : 'Nothing yet today';
  const golden = g.toGolden === 1 ? 'Golden Lotus next' : `Golden Lotus in ${g.toGolden}`;

  if (!wide) {
    return (
      <Shell p={p} uri={LINK.garden}>
        <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center' }}>
          <FlexWidget style={{ flex: 1 }}>
            <Label text="Garden" p={p} />
          </FlexWidget>
          {g.today > 0 && <TextWidget text={`+${g.today}`} style={{ fontSize: 11, fontFamily: BOLD, color: p.accent }} />}
        </FlexWidget>
        <FlexWidget style={{ flex: 1, width: 'match_parent', alignItems: 'center', justifyContent: 'center' }}>
          {hero(80)}
        </FlexWidget>
        <TextWidget text={count} style={{ fontSize: 17, fontFamily: DISPLAY, color: p.ink }} />
        <TextWidget text={golden} style={{ fontSize: 11, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />
        <Spacer size={5} />
        <GoldenBar g={g} p={p} width={width - 28} />
      </Shell>
    );
  }

  return (
    <Shell p={p} uri={LINK.garden} padding={16}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent', height: 'match_parent' }}>
        {hero(96)}
        <Spacer size={12} />
        <FlexWidget style={{ flex: 1 }}>
          <Label text="Your garden" p={p} />
          <TextWidget text={count} style={{ fontSize: 22, fontFamily: DISPLAY, color: p.ink }} />
          <TextWidget text={`${sub} · ${golden}`} style={{ fontSize: 11, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />
          <Spacer size={6} />
          <GoldenBar g={g} p={p} width={width - 32 - 100} />
          <Spacer size={6} />
          <FlexWidget style={{ flexDirection: 'row' }}>
            {g.recent.slice(1, 5).map((f, i) => (
              <Art key={i} image={FLOWER_ART[f.id]} size={28} gap={4} />
            ))}
          </FlexWidget>
        </FlexWidget>
      </FlexWidget>
    </Shell>
  );
}

/** How close the next Golden Lotus is (every twentieth bloom). */
function GoldenBar({ g, p, width }: { g: Snapshot['garden']; p: WidgetPalette; width: number }) {
  const w = Math.max(40, width);
  const filled = Math.max(4, Math.round(w * (1 - g.toGolden / g.golden)));
  return (
    <FlexWidget style={{ flexDirection: 'row', height: 6, width: w, borderRadius: 3, backgroundColor: p.line }}>
      <FlexWidget style={{ height: 6, width: filled, borderRadius: 3, backgroundColor: '#E0A23A' }} />
    </FlexWidget>
  );
}

// ── 3. Streak ────────────────────────────────────────────────────────────────

export function StreakWidget({ s, p, height }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const line = s.checkedToday ? 'Checked in today' : s.streak > 0 ? 'Not yet today' : 'Start today';
  return (
    <Shell p={p} uri={LINK.today} padding={12}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', height: 'match_parent', width: 'match_parent' }}>
        <FlexWidget style={{ height: 40, width: 40, borderRadius: 14, backgroundColor: p.chip, alignItems: 'center', justifyContent: 'center' }}>
          {s.checkedToday ? (
            <ImageWidget image={SKY_ART.flame as ImageRequireSource} imageWidth={24} imageHeight={28} style={{ height: 28, width: 24 }} />
          ) : (
            <SvgWidget svg={iconSvg('flame', p.accent, 22, 'none')} style={{ height: 22, width: 22 }} />
          )}
        </FlexWidget>
        <Spacer size={10} />
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget
            text={`${s.streak} ${s.streak === 1 ? 'day' : 'days'}`}
            style={{ fontSize: 20, fontFamily: DISPLAY, color: p.ink }}
            maxLines={1}
            truncate="END"
          />
          {height >= 70 ? (
            // This week at a glance: one dot per day in that day's mood colour.
            <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
              {s.week.map((d, i) => (
                <SvgWidget
                  key={i}
                  svg={dotSvg(d.color ?? p.line, 9, d.today ? p.ink : undefined)}
                  style={{ height: 9, width: 9, marginRight: 3 }}
                />
              ))}
            </FlexWidget>
          ) : (
            <TextWidget text={line} style={{ fontSize: 11, fontFamily: BODY, color: s.checkedToday ? p.dim : p.accent }} maxLines={1} truncate="END" />
          )}
        </FlexWidget>
      </FlexWidget>
    </Shell>
  );
}

// ── 4. Focus list (tasks) ────────────────────────────────────────────────────

/** Heights in dp, as drawn below: padding 16 + 16, header row 30 (the 30 dp buttons), spacer 8. */
const TASKS_CHROME = 70;
export const TASK_ROW = 32;
export const TASK_ROW_NEXT = 42;
/** The "+n more in your matrix" line (11 sp text). */
const MORE_LINE = 16;

/**
 * How many task rows fit a Tasks widget of this height. Rows with a next step are taller (two lines),
 * so they are fitted by height rather than count, leaving room for the "+n more" line when some are
 * left out. The first task always shows; if even that leaves no room for the line, the count moves
 * into the header instead.
 */
export function fitTaskRows(rows: { next?: string | null }[], hidden: number, height: number): { show: number; more: number; moreInHeader: boolean } {
  const heights = rows.map((r) => (r.next ? TASK_ROW_NEXT : TASK_ROW));
  const room = height - TASKS_CHROME;
  const total = heights.reduce((a, b) => a + b, 0);
  if (hidden === 0 && total <= room) return { show: rows.length, more: 0, moreInHeader: false };
  let show = 0;
  let used = 0;
  while (show < rows.length && used + heights[show] <= room - MORE_LINE) used += heights[show++];
  if (rows.length && show === 0) show = 1;
  const more = hidden + rows.length - show;
  const fitsLine = heights.slice(0, show).reduce((a, b) => a + b, 0) + MORE_LINE <= room;
  return { show, more, moreInHeader: more > 0 && !fitsLine };
}

export function TasksWidget({ s, p, height, flash }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const fit = fitTaskRows(s.tasks.items, s.tasks.more, height);
  const items = s.tasks.items.slice(0, fit.show);
  const more = fit.moreInHeader ? 0 : fit.more;
  const locked = s.locks.Tasks;
  const status = flash ?? (locked ? 'Locked' : s.tasks.doneToday ? `${s.tasks.doneToday} done today` : s.low && items.length ? 'One thing is enough' : '');
  const sub = fit.moreInHeader && !flash ? [status, `+${fit.more} more`].filter(Boolean).join(' · ') : status;

  return (
    <Shell p={p} padding={16}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent' }}>
        <FlexWidget style={{ flex: 1 }} {...open(LINK.matrix)}>
          <Label text="Focus today" p={p} />
          {!!sub && <TextWidget text={sub} style={{ fontSize: 11, fontFamily: BODY, color: flash ? p.accent : p.dim }} maxLines={1} truncate="END" />}
        </FlexWidget>
        <TaskControls p={p} widget="Tasks" locked={locked} undo={s.undo.Tasks} />
        <FlexWidget style={{ height: 30, width: 30, borderRadius: 15, backgroundColor: p.brand, alignItems: 'center', justifyContent: 'center' }} {...open(LINK.matrix)}>
          <SvgWidget svg={iconSvg('plus', p.brandInk, 16)} style={{ height: 16, width: 16 }} />
        </FlexWidget>
      </FlexWidget>
      <Spacer size={8} />
      {items.length === 0 ? (
        <FlexWidget style={{ flex: 1, width: 'match_parent', justifyContent: 'center' }} {...open(LINK.matrix)}>
          <TextWidget text="Nothing urgent." style={{ fontSize: 15, fontFamily: DISPLAY, color: p.ink }} />
          <TextWidget text="A good day to plan something that matters." style={{ fontSize: 12, fontFamily: BODY, color: p.dim }} maxLines={2} truncate="END" />
        </FlexWidget>
      ) : (
        items.map((t) => (
          // The whole row is the tap target: tapping a task finishes it (or, locked, opens the matrix).
          <FlexWidget
            key={t.id}
            {...(locked
              ? open(LINK.matrix)
              : { clickAction: 'TASK_DONE', clickActionData: { id: t.id }, accessibilityLabel: t.next ? `Tick step: ${t.next}` : `Mark done: ${t.title}` })}
            style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent', height: t.next ? 42 : 32 }}
          >
            <FlexWidget style={{ height: 18, width: 3, borderRadius: 2, backgroundColor: QUADRANTS[t.quadrant - 1].color[p.mode] as `#${string}`, marginRight: 7 }} />
            <FlexWidget style={{ paddingRight: 10, paddingVertical: 4 }}>
              <SvgWidget svg={tickSvg(locked ? p.line : p.muted, 22)} style={{ height: 22, width: 22 }} />
            </FlexWidget>
            {t.effort && <TextWidget text={t.effort} style={{ fontSize: 13, marginRight: 5 }} />}
            <FlexWidget style={{ flex: 1 }}>
              <TextWidget text={t.title} style={{ fontSize: 14, fontFamily: BODY, color: p.ink }} maxLines={1} truncate="END" />
              {!!t.next && <TextWidget text={`Next: ${t.next}`} style={{ fontSize: 11, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />}
            </FlexWidget>
            {t.steps && <TextWidget text={t.steps} style={{ fontSize: 11, fontFamily: BOLD, color: p.dim, marginLeft: 6 }} />}
            {t.due && <TextWidget text={t.due.text} style={{ fontSize: 11, fontFamily: BOLD, color: t.due.late ? p.accent : p.dim, marginLeft: 8 }} />}
          </FlexWidget>
        ))
      )}
      {items.length > 0 && <Grow />}
      {more > 0 && <TextWidget text={`+${more} more in your matrix`} style={{ fontSize: 11, fontFamily: BODY, color: p.muted }} {...open(LINK.matrix)} />}
    </Shell>
  );
}

// ── 5. Focus timer ───────────────────────────────────────────────────────────

export function FocusWidget({ s, p, width, height, flash }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const f = s.focus;
  const big = width >= 220 && height >= 170;

  if (f.running) {
    const done = !f.paused && f.leftMin === 0;
    const isBreak = f.kind === 'break';
    const color = isBreak ? '#3A9477' : p.accent;
    const title = done ? 'Time is up' : f.paused ? `${f.leftMin} min left` : `Ends ${f.until}`;
    // Minutes left would go stale between redraws (widgets cannot count down), so a running session shows its length.
    const line = done ? 'Open to collect your flower' : f.task ?? (isBreak ? 'Stand up and stretch' : f.paused ? 'Paused' : `${f.totalMin} min session`);
    const ring = big ? 92 : 64;
    return (
      <Shell p={p} padding={14}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent' }}>
          <FlexWidget style={{ flex: 1 }} {...open(LINK.focus())}>
            <Label text={isBreak ? 'Break' : f.paused ? 'Paused' : 'Focusing'} p={p} />
          </FlexWidget>
          {!done && (
            <FlexWidget
              clickAction={f.paused ? 'FOCUS_RESUME' : 'FOCUS_PAUSE'}
              accessibilityLabel={f.paused ? 'Resume' : 'Pause'}
              style={{ height: 30, width: 30, borderRadius: 15, backgroundColor: p.chip, alignItems: 'center', justifyContent: 'center' }}
            >
              <SvgWidget svg={iconSvg(f.paused ? 'play' : 'pause', p.ink, 15, f.paused ? p.ink : 'none')} style={{ height: 15, width: 15 }} />
            </FlexWidget>
          )}
          {/* Time is up: no Stop either, so the finished session is collected rather than thrown away. */}
          {!done && <Spacer size={6} />}
          {!done && (
            <FlexWidget
              clickAction="FOCUS_STOP"
              accessibilityLabel="Stop"
              style={{ height: 30, width: 30, borderRadius: 15, backgroundColor: p.chip, alignItems: 'center', justifyContent: 'center' }}
            >
              <SvgWidget svg={iconSvg('stop', p.dim, 13)} style={{ height: 13, width: 13 }} />
            </FlexWidget>
          )}
        </FlexWidget>
        <FlexWidget style={{ flex: 1, width: 'match_parent', alignItems: 'center', justifyContent: 'center' }} {...open(LINK.focus())}>
          {done ? (
            <Art image={FLOWER_ART.marigold} size={ring} />
          ) : (
            <SvgWidget svg={ringSvg(f.progress, color, p.line, ring, big ? 8 : 6, isBreak ? 'leaf' : 'bud')} style={{ height: ring, width: ring }} />
          )}
        </FlexWidget>
        <FlexWidget style={{ width: 'match_parent' }} {...open(LINK.focus())}>
          <TextWidget text={title} style={{ fontSize: big ? 20 : 16, fontFamily: DISPLAY, color: p.ink }} maxLines={1} truncate="END" />
          <TextWidget text={line} style={{ fontSize: 11, fontFamily: BODY, color: done ? p.accent : p.dim }} maxLines={1} truncate="END" />
        </FlexWidget>
      </Shell>
    );
  }

  const presets = [
    { id: 'gentle', min: 15 },
    { id: 'classic', min: 25 },
    { id: 'deep', min: 50 },
  ];
  const suggested = s.low ? 'gentle' : 'classic';
  // A note from the last tap, such as "Session complete · Jasmine bloomed", for a few seconds.
  const today = flash ?? (f.sessionsToday ? `${f.sessionsToday} today · ${f.minutesToday} min` : 'Tap a time to start');
  return (
    <Shell p={p} padding={14}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent' }} {...open(LINK.focus())}>
        <FlexWidget style={{ height: 26, width: 26, borderRadius: 13, backgroundColor: p.chip, alignItems: 'center', justifyContent: 'center' }}>
          <SvgWidget svg={iconSvg('clock', p.accent, 15)} style={{ height: 15, width: 15 }} />
        </FlexWidget>
        <Spacer size={6} />
        <FlexWidget style={{ flex: 1 }}>
          <Label text="Pomodoro" p={p} />
        </FlexWidget>
      </FlexWidget>
      <FlexWidget style={{ flex: 1, width: 'match_parent', justifyContent: 'center' }} {...open(LINK.focus())}>
        {big && <SvgWidget svg={budSvg(44)} style={{ height: 44, width: 44 }} />}
        <TextWidget text="Grow a flower" style={{ fontSize: big ? 20 : 17, fontFamily: DISPLAY, color: p.ink }} />
        <TextWidget text={today} style={{ fontSize: 11, fontFamily: BODY, color: flash || f.sessionsToday ? p.accent : p.dim }} maxLines={1} truncate="END" />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent' }}>
        {presets.map((x, i) => (
          <FlexWidget key={x.id} style={{ flex: 1, flexDirection: 'row' }}>
            {i > 0 && <Spacer size={6} />}
            <FlexWidget
              clickAction="FOCUS_START"
              clickActionData={{ preset: x.id }}
              accessibilityLabel={`Start ${x.min} minute focus`}
              style={{
                flex: 1,
                height: big ? 40 : 34,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: x.id === suggested ? p.brand : p.chip,
              }}
            >
              <TextWidget text={`${x.min}′`} style={{ fontSize: big ? 15 : 13, fontFamily: BOLD, color: x.id === suggested ? p.brandInk : p.ink }} />
            </FlexWidget>
          </FlexWidget>
        ))}
      </FlexWidget>
    </Shell>
  );
}

// ── 6. Reach out ─────────────────────────────────────────────────────────────

export function ReachWidget({ s, p }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const picks = s.reach;
  if (picks.length === 0) {
    return (
      <Shell p={p} uri={LINK.circle} padding={14}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', height: 'match_parent', width: 'match_parent' }}>
          <FlexWidget style={{ flex: 1 }}>
            <Label text="Reach out" p={p} />
            <TextWidget text="Add the people who lift you" style={{ fontSize: 14, fontFamily: DISPLAY, color: p.ink }} maxLines={1} truncate="END" />
          </FlexWidget>
          <SvgWidget svg={iconSvg('arrow', p.accent, 20)} style={{ height: 20, width: 20 }} />
        </FlexWidget>
      </Shell>
    );
  }
  return (
    <Shell p={p} padding={12}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', height: 'match_parent', width: 'match_parent' }}>
        {picks.map((x, i) => {
          const uri = x.uri;
          return (
            <FlexWidget key={x.id} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              {i > 0 && <Spacer size={8} />}
              <FlexWidget
                {...open(uri)}
                accessibilityLabel={`${x.mode === 'call' ? 'Call' : 'Message'} ${x.name}`}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: p.chip, borderRadius: 18, padding: 8 }}
              >
                <FlexWidget style={{ height: 34, width: 34, borderRadius: 17, backgroundColor: p.brand, alignItems: 'center', justifyContent: 'center' }}>
                  <TextWidget text={x.name.slice(0, 1).toUpperCase()} style={{ fontSize: 15, fontFamily: BOLD, color: p.brandInk }} />
                </FlexWidget>
                <Spacer size={8} />
                <FlexWidget style={{ flex: 1 }}>
                  <TextWidget text={x.name} style={{ fontSize: 13, fontFamily: BOLD, color: p.ink }} maxLines={1} truncate="END" />
                  <TextWidget text={x.mode === 'call' ? 'Call' : 'Message'} style={{ fontSize: 11, fontFamily: BODY, color: p.dim }} maxLines={1} truncate="END" />
                </FlexWidget>
                <SvgWidget svg={iconSvg(x.mode === 'call' ? 'phone' : 'chat', p.accent, 18)} style={{ height: 18, width: 18 }} />
              </FlexWidget>
            </FlexWidget>
          );
        })}
      </FlexWidget>
    </Shell>
  );
}

// ── 7 & 8. Matrix widgets (Eisenhower tasks, people circle) ──────────────────

const HEADER = 46;

/** The shared 2 × 2 frame: a header, then four equal cells split by hairlines. */
/**
 * Lock and Undo for the widgets that tick tasks off. Locked, a tap on a task opens the app
 * instead, so a brush of the home screen cannot finish anything. Undo puts back the last task
 * ticked off from this widget (for a few minutes).
 */
function TaskControls({ p, widget, locked, undo }: { p: WidgetPalette; widget: 'Tasks' | 'Matrix'; locked: boolean; undo: string | null }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
      {!!undo && (
        <FlexWidget
          clickAction="WIDGET_UNDO"
          clickActionData={{ widget }}
          accessibilityLabel={`Undo: ${undo}`}
          style={{ flexDirection: 'row', alignItems: 'center', height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: p.line, marginRight: 6 }}
        >
          <SvgWidget svg={iconSvg('undo', p.ink, 14)} style={{ height: 14, width: 14 }} />
          <TextWidget text=" Undo" style={{ fontSize: 12, fontFamily: BOLD, color: p.ink }} />
        </FlexWidget>
      )}
      <FlexWidget
        clickAction="WIDGET_LOCK"
        clickActionData={{ widget }}
        accessibilityLabel={locked ? 'Unlock: allow ticking tasks off here' : 'Lock: stop ticking tasks off by accident'}
        style={{ height: 30, width: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 6, ...(locked ? { backgroundColor: p.line } : {}) }}
      >
        <SvgWidget svg={iconSvg(locked ? 'lock' : 'unlock', locked ? p.ink : p.muted, 16)} style={{ height: 16, width: 16 }} />
      </FlexWidget>
    </FlexWidget>
  );
}

function Grid({ p, width, height, title, addUri, addLabel, cell, controls }: {
  p: WidgetPalette;
  width: number;
  height: number;
  title: string;
  addUri: string;
  addLabel: string;
  cell: (q: 1 | 2 | 3 | 4, w: number, h: number) => React.JSX.Element;
  controls?: React.JSX.Element;
}) {
  const cw = Math.floor((width - 1) / 2);
  const ch = Math.floor((height - HEADER - 2) / 2);
  const row = (a: 1 | 2 | 3 | 4, b: 1 | 2 | 3 | 4) => (
    <FlexWidget style={{ flexDirection: 'row', height: ch, width: 'match_parent' }}>
      {cell(a, cw, ch)}
      <FlexWidget style={{ width: 1, height: 'match_parent', backgroundColor: p.line }} />
      {cell(b, width - cw - 1, ch)}
    </FlexWidget>
  );
  return (
    <Shell p={p} padding={0}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', height: HEADER, width: 'match_parent', paddingLeft: 16, paddingRight: 10 }}>
        <FlexWidget style={{ flex: 1 }} {...open(addUri)}>
          <TextWidget text={title} style={{ fontSize: 16, fontFamily: DISPLAY, color: p.ink }} maxLines={1} truncate="END" />
        </FlexWidget>
        {controls}
        <FlexWidget {...open(addUri)} accessibilityLabel={addLabel} style={{ height: 32, width: 32, borderRadius: 16, backgroundColor: p.brand, alignItems: 'center', justifyContent: 'center' }}>
          <SvgWidget svg={iconSvg('plus', p.brandInk, 16)} style={{ height: 16, width: 16 }} />
        </FlexWidget>
      </FlexWidget>
      <FlexWidget style={{ height: 1, width: 'match_parent', backgroundColor: p.line }} />
      {row(1, 2)}
      <FlexWidget style={{ height: 1, width: 'match_parent', backgroundColor: p.line }} />
      {row(3, 4)}
    </Shell>
  );
}

/** Fits a list into a cell: how many lines show, and whether a "+n more" line is needed. */
function fit(count: number, h: number, titleH: number, lineH: number) {
  const room = Math.max(0, Math.floor((h - 16 - titleH) / lineH));
  if (count <= room) return { show: count, more: 0 };
  const show = Math.max(0, room - 1);
  return { show, more: count - show };
}

function Empty({ text, p, k, uri }: { text: string; p: WidgetPalette; k: number; uri: string }) {
  return (
    <FlexWidget {...open(uri)} style={{ flex: 1, width: 'match_parent', alignItems: 'center', justifyContent: 'center' }}>
      <TextWidget text={text} style={{ fontSize: 12 * k, fontFamily: BODY, color: p.muted }} />
    </FlexWidget>
  );
}

/** All four Eisenhower quadrants, like the Matrix tab. */
export function MatrixWidget({ s, p, width, height, scale = 1, checkbox = true }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const k = scale;
  const titleH = Math.round(18 * k) + 4;
  const lineH = Math.round(24 * k);
  const box = Math.round(16 * k);
  // Ticking is on when checkboxes are shown and the widget is not locked.
  const locked = s.locks.Matrix;
  const ticks = checkbox && !locked;

  return (
    <Grid
      p={p}
      width={width}
      height={height}
      title="Eisenhower Matrix"
      controls={checkbox ? <TaskControls p={p} widget="Matrix" locked={locked} undo={s.undo.Matrix} /> : undefined}
      addUri={LINK.matrix}
      addLabel="Add a task"
      cell={(q, w, h) => {
        const info = QUADRANTS[q - 1];
        const uri = `daybloom://quadrant/${q}`;
        const tasks = s.matrix[q - 1].tasks;
        const { show, more } = fit(tasks.length, h, titleH, lineH);
        return (
          <FlexWidget key={q} style={{ width: w, height: h, paddingHorizontal: 12, paddingVertical: 8 }}>
            <FlexWidget {...open(uri)} style={{ height: titleH, width: 'match_parent' }}>
              <TextWidget text={s.names.matrix[q - 1]} style={{ fontSize: 12.5 * k, fontFamily: BOLD, color: info.color[p.mode] as `#${string}` }} maxLines={1} truncate="END" />
            </FlexWidget>
            {tasks.length === 0 ? (
              <Empty text="No tasks" p={p} k={k} uri={uri} />
            ) : (
              tasks.slice(0, show).map((t) => (
                // With checkboxes on (and unlocked), the whole row ticks the task; otherwise it opens the quadrant.
                <FlexWidget
                  key={t.id}
                  {...(ticks
                    ? {
                        clickAction: 'TASK_TOGGLE',
                        clickActionData: { id: t.id },
                        accessibilityLabel: t.next ? `Tick step: ${t.next}` : `${t.done ? 'Mark not done' : 'Mark done'}: ${t.title}`,
                      }
                    : open(uri))}
                  style={{ flexDirection: 'row', alignItems: 'center', height: lineH, width: 'match_parent' }}
                >
                  {checkbox && (
                    <FlexWidget style={{ paddingRight: 8, paddingVertical: 3 }}>
                      <SvgWidget svg={t.done ? doneSvg(info.color[p.mode], box) : tickSvg(locked ? p.line : p.muted, box)} style={{ height: box, width: box }} />
                    </FlexWidget>
                  )}
                  {t.effort && !t.done && <TextWidget text={t.effort} style={{ fontSize: 11.5 * k, marginRight: 4 }} />}
                  <FlexWidget style={{ flex: 1 }}>
                    <TextWidget
                      text={t.title}
                      style={{ fontSize: 13.5 * k, fontFamily: BODY, color: t.done ? p.muted : t.due?.late ? p.accent : p.ink }}
                      maxLines={1}
                      truncate="END"
                    />
                  </FlexWidget>
                  {t.steps && w >= 170 && <TextWidget text={t.steps} style={{ fontSize: 10.5 * k, fontFamily: BOLD, color: p.dim, marginLeft: 5 }} />}
                  {t.due && w >= 200 && <TextWidget text={t.due.text} style={{ fontSize: 10.5 * k, fontFamily: BOLD, color: t.due.late ? p.accent : p.dim, marginLeft: 6 }} />}
                </FlexWidget>
              ))
            )}
            {more > 0 && <TextWidget {...open(uri)} text={`+${more} more`} style={{ fontSize: 11 * k, fontFamily: BODY, color: p.muted }} />}
          </FlexWidget>
        );
      }}
    />
  );
}

/** All four circle quadrants, like the People tab. Tap a name to call or message. */
export function CircleWidget({ s, p, width, height, scale = 1, checkbox = true }: WidgetProps) {
  if (!s.onboarded) return <Welcome p={p} />;
  const k = scale;
  const titleH = Math.round(18 * k) + 4;
  const lineH = Math.round(28 * k);
  const dot = Math.round(20 * k);
  const icon = Math.round(16 * k);

  return (
    <Grid
      p={p}
      width={width}
      height={height}
      title="Your circle"
      addUri={LINK.circle}
      addLabel="Add a person"
      cell={(q, w, h) => {
        const info = CIRCLE[q - 1];
        const color = info.color[p.mode] as `#${string}`;
        const soft = info.soft[p.mode] as `#${string}`;
        const people = s.circle[q - 1].people;
        const { show, more } = fit(people.length, h, titleH, lineH);
        return (
          <FlexWidget key={q} style={{ width: w, height: h, paddingHorizontal: 12, paddingVertical: 8 }}>
            <FlexWidget {...open(LINK.circle)} style={{ height: titleH, width: 'match_parent' }}>
              <TextWidget text={s.names.circle[q - 1]} style={{ fontSize: 12.5 * k, fontFamily: BOLD, color }} maxLines={1} truncate="END" />
            </FlexWidget>
            {people.length === 0 ? (
              <Empty text="No one yet" p={p} k={k} uri={LINK.circle} />
            ) : (
              people.slice(0, show).map((x) => (
                <FlexWidget key={x.id} style={{ flexDirection: 'row', alignItems: 'center', height: lineH, width: 'match_parent' }}>
                  <FlexWidget
                    {...open(x.uri)}
                    accessibilityLabel={`${info.mode === 'call' ? 'Call' : 'Message'} ${x.name}`}
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', height: 'match_parent' }}
                  >
                    <FlexWidget style={{ height: dot, width: dot, borderRadius: dot / 2, backgroundColor: soft, alignItems: 'center', justifyContent: 'center' }}>
                      <TextWidget text={x.name.slice(0, 1).toUpperCase()} style={{ fontSize: 10.5 * k, fontFamily: BOLD, color }} />
                    </FlexWidget>
                    <Spacer size={8} />
                    <FlexWidget style={{ flex: 1 }}>
                      <TextWidget text={x.name} style={{ fontSize: 13.5 * k, fontFamily: BODY, color: p.ink }} maxLines={1} truncate="END" />
                    </FlexWidget>
                  </FlexWidget>
                  {checkbox && x.tel && (
                    <FlexWidget {...open(x.tel)} accessibilityLabel={`Call ${x.name}`} style={{ paddingHorizontal: 4, height: 'match_parent', justifyContent: 'center' }}>
                      <SvgWidget svg={iconSvg('phone', color, icon)} style={{ height: icon, width: icon }} />
                    </FlexWidget>
                  )}
                  {checkbox && x.whatsapp && (
                    <FlexWidget {...open(x.whatsapp)} accessibilityLabel={`WhatsApp ${x.name}`} style={{ paddingLeft: 4, height: 'match_parent', justifyContent: 'center' }}>
                      <SvgWidget svg={whatsappSvg(icon + 2)} style={{ height: icon + 2, width: icon + 2 }} />
                    </FlexWidget>
                  )}
                </FlexWidget>
              ))
            )}
            {more > 0 && <TextWidget {...open(LINK.circle)} text={`+${more} more`} style={{ fontSize: 11 * k, fontFamily: BODY, color: p.muted }} />}
          </FlexWidget>
        );
      }}
    />
  );
}
