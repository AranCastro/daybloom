/** Opens the desk clock when the phone is put on its charger with Daybloom open (Settings, off at first). */
import * as Battery from 'expo-battery';
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { pluggedIn } from '@/hooks/use-battery';
import { isLocked } from '@/lib/app-lock';
import { getState, useAppState } from '@/lib/store';

/** Only from an ordinary screen: never over a game, a form that is being filled in, or the clock itself. */
const FROM = ['/', '/today', '/matrix', '/focus', '/play', '/circle', '/journey'];

export function OpenOnCharge() {
  const on = useAppState((s) => s.settings.deskOnCharge);
  const path = usePathname();
  useEffect(() => {
    if (!on || Platform.OS === 'web') return;
    // The state at the start is asked for, so a phone already charging does not count as just plugged in.
    let was: boolean | null = null;
    Battery.getBatteryStateAsync()
      .then((s) => (was ??= pluggedIn(s)))
      .catch(() => {});
    const sub = Battery.addBatteryStateListener(({ batteryState }) => {
      const is = pluggedIn(batteryState);
      if (is && was === false && AppState.currentState === 'active' && FROM.includes(path) && getState().onboarded && !isLocked()) router.push('/desk-clock');
      was = is;
    });
    return () => sub.remove();
  }, [on, path]);
  return null;
}
