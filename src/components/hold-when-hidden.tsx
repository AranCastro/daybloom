/** Wraps each tab: while the tab is out of sight, its screens stop following changes (see HoldContext in lib/store). */
import type { NavigationProp, ParamListBase } from 'expo-router/react-navigation';
import { ReactElement, useEffect, useState } from 'react';

import { holdStill, HoldContext, letGo, newHold } from '@/lib/store';

type Props = { navigation: Pick<NavigationProp<ParamListBase>, 'isFocused' | 'addListener'>; children: ReactElement };

export function HoldWhenHidden({ navigation, children }: Props) {
  const [hold] = useState(() => newHold(!navigation.isFocused()));
  useEffect(() => {
    const on = navigation.addListener('focus', () => letGo(hold));
    const off = navigation.addListener('blur', () => holdStill(hold));
    if (navigation.isFocused()) letGo(hold);
    return () => {
      on();
      off();
    };
  }, [navigation, hold]);
  return <HoldContext value={hold}>{children}</HoldContext>;
}
