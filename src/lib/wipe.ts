/** "Erase everything" (Settings) and "Forgot PIN": the same clean slate from both. */
// These register what they erase: the profile photo and the desk clock's pictures are files, not saved state.
import '@/lib/avatar';
import '@/lib/desk-photos';

import { disableLock } from '@/lib/app-lock';
import { cancelFocusAlarm, cancelReminders } from '@/lib/reminders';
import { resetAll } from '@/lib/store';

export const WIPE_TEXT =
  'This removes your moods, notes, tasks, routines, people, places, garden, pictures and app lock, and the weekly backups kept on this phone. It cannot be undone. A backup you saved to Drive stays there.';

export function eraseEverything(): void {
  void cancelReminders().catch(() => undefined);
  void cancelFocusAlarm().catch(() => undefined);
  disableLock();
  resetAll();
}
