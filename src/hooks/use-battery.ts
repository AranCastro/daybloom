/** Charge and charging state. The level is read again each minute: Android reports only large changes. */
import * as Battery from 'expo-battery';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export type BatteryInfo = { /** 0 to 100, or null if unknown. */ level: number | null; /** Null if unknown (treated as plugged in). */ plugged: boolean | null };

export function pluggedIn(state: Battery.BatteryState): boolean | null {
  return state === Battery.BatteryState.UNKNOWN ? null : state !== Battery.BatteryState.UNPLUGGED;
}

export function useBattery(minute: number): BatteryInfo {
  const [info, setInfo] = useState<BatteryInfo>({ level: null, plugged: null });
  useEffect(() => {
    let on = true;
    Promise.all([Battery.getBatteryLevelAsync(), Battery.getBatteryStateAsync()])
      .then(([level, state]) => on && setInfo({ level: level < 0 ? null : Math.round(level * 100), plugged: pluggedIn(state) }))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [minute]);
  useEffect(() => {
    // The package has no listener on the web; the reading each minute still works there.
    if (Platform.OS === 'web') return;
    const sub = Battery.addBatteryStateListener(({ batteryState }) => setInfo((i) => ({ ...i, plugged: pluggedIn(batteryState) })));
    return () => sub.remove();
  }, []);
  return info;
}
