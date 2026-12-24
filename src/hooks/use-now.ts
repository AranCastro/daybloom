/** The time, refreshed on each whole second or minute while `on` (and at once when it turns on). */
import { useEffect, useState } from 'react';

export function useNow(every: 'second' | 'minute', on = true): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!on) return;
    const step = every === 'second' ? 1000 : 60_000;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      // Aligned to the clock, a touch late so the new minute has surely begun.
      id = setTimeout(tick, step - (Date.now() % step) + 15);
    };
    id = setTimeout(tick, 0);
    return () => clearTimeout(id);
  }, [every, on]);
  return now;
}
