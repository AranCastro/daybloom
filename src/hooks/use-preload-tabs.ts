/**
 * Prepares the other tabs one at a time once the first screen has settled, so the first visit to
 * Focus or Garden opens at once instead of drawing everything after the tap.
 */
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect } from 'react';

const SETTLE_MS = 2500;
const BETWEEN_MS = 700;

export function usePreloadTabs({ state, navigation }: Pick<BottomTabBarProps, 'state' | 'navigation'>): void {
  useEffect(() => {
    const names = state.routes.filter((_, i) => i !== state.index).map((r) => r.name);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      const name = names.shift();
      if (!name) return;
      navigation.preload(name);
      timer = setTimeout(next, BETWEEN_MS);
    };
    timer = setTimeout(next, SETTLE_MS);
    return () => clearTimeout(timer);
    // Once, when the app opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
