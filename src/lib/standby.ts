/**
 * The phone's own part of the desk clock (Android only, modules/daybloom-standby): the time of the
 * next alarm, and the page where Daybloom is chosen as the screen saver.
 */
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { hourText } from '@/lib/earth';

type StandbyModule = { nextAlarm(): number | null; openScreenSaverSettings(): boolean };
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
