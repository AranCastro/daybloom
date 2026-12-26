/**
 * The clock's night look: dim and red from 10 pm to 6 am, and whenever the room is dark. The moon
 * button overrules it until the next change, so a choice made one evening is gone by the morning.
 */
import { useEffect, useState } from 'react';

import { isNight } from '@/lib/desk-clock';
import { watchRoomLight } from '@/lib/standby';

export function useNightLook(now: Date, wanted: boolean, on = true): { night: boolean; choose: (night: boolean) => void } {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (!wanted || !on) return;
    const stop = watchRoomLight(setDark);
    return () => {
      stop();
      setDark(false);
    };
  }, [wanted, on]);
  const own = wanted && (dark || isNight(now));
  const [choice, setChoice] = useState<{ night: boolean; own: boolean } | null>(null);
  if (choice && choice.own !== own) setChoice(null);
  return { night: choice && choice.own === own ? choice.night : own, choose: (night) => setChoice({ night, own }) };
}
