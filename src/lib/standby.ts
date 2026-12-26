/**
 * The phone's own part of the desk clock (Android only, modules/daybloom-standby): the time of the
 * next alarm, how dark the room is, the brightness of the screen, and the page where Daybloom is
 * chosen as the screen saver.
 */
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { hourText } from '@/lib/earth';

type StandbyModule = {
  nextAlarm(): number | null;
  openScreenSaverSettings(): boolean;
  isDreaming(): boolean;
  dim(on: boolean, saver: boolean): void;
  addListener(event: 'onRoomLight', fn: (e: { dark: boolean }) => void): { remove(): void };
};
const native = Platform.OS === 'android' ? requireOptionalNativeModule<StandbyModule>('DaybloomStandby') : null;

export const screenSaverSupported = !!native;

/** When the phone's next alarm rings (ms), or null. */
export function nextAlarm(): number | null {
  try {
    return native?.nextAlarm() ?? null;
  } catch {
    return null;
  }
}

/** Whether the app only looks active because the screen saver is running. */
export function isDreaming(): boolean {
  try {
    return native?.isDreaming() ?? false;
  } catch {
    return false;
  }
}

/* The phone reports only changes, so whoever joins later (the screen saver over an open clock) is told the last one. */
let dark = false;
const watchers = new Set<(dark: boolean) => void>();
let light: { remove(): void } | undefined;

/** Calls back when the room turns dark or light again. Silent on phones without a light sensor. */
export function watchRoomLight(fn: (dark: boolean) => void): () => void {
  watchers.add(fn);
  try {
    light ??= native?.addListener('onRoomLight', (e) => {
      dark = e.dark;
      watchers.forEach((w) => w(dark));
    });
  } catch {
    // The clock then goes by the hour alone.
  }
  if (dark) fn(true);
  return () => {
    watchers.delete(fn);
    if (watchers.size) return;
    light?.remove();
    light = undefined;
    dark = false;
  };
}

/** Turns the screen down for the night, or gives it back to the phone's own setting. */
export function dimScreen(on: boolean, saver = false) {
  try {
    native?.dim(on, saver);
  } catch {
    // The clock works the same without it.
  }
}

/** False if the phone has no such page. */
export function openScreenSaverSettings(): boolean {
  try {
    return native?.openScreenSaverSettings() ?? false;
  } catch {
    return false;
  }
}

/** "Alarm at 6:30 am", for an alarm within the next day. */
export function alarmText(at: number | null, now: Date, h24: boolean): string | null {
  const ahead = at === null ? -1 : at - now.getTime();
  if (at === null || ahead < 0 || ahead > 24 * 3_600_000) return null;
  const d = new Date(at);
  return `Alarm at ${hourText({ hour: d.getHours(), minute: d.getMinutes() }, h24)}`;
}
