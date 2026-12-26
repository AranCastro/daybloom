/**
 * Pictures for the desk clock's Photos face. They are copied into the app's own storage, and that
 * folder is the only list of them: they never enter backups or sync, and go with "Erase all data".
 */
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { expectReturn } from '@/lib/app-lock';
import { onErase } from '@/lib/store';

export const MAX_PHOTOS = 24;
/** A new picture every ten minutes. */
const TURN_MS = 10 * 60_000;

const folder = () => new Directory(Paths.document, 'desk-photos');

function read(): string[] {
  if (Platform.OS === 'web') return [];
  try {
    const dir = folder();
    if (!dir.exists) return [];
    return dir
      .list()
      .flatMap((x) => (x instanceof File ? [x.uri] : []))
      .sort();
  } catch {
    return [];
  }
}

let photos: string[] | null = null;
const listeners = new Set<() => void>();
const get = () => (photos ??= read());
function set(next: string[]) {
  photos = next;
  listeners.forEach((l) => l());
}

export function useDeskPhotos(): string[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    get,
    get,
  );
}

/** The picture for a moment in time: they take turns, the same one for everybody asking. */
export const photoAt = (list: string[], now: number): string | undefined => list[Math.floor(now / TURN_MS) % Math.max(1, list.length)];

/** Opens the photo picker. Returns how many were added. */
export async function addPhotos(): Promise<number> {
  const room = MAX_PHOTOS - get().length;
  if (room <= 0) return 0;
  expectReturn();
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: room, quality: 0.7 });
  if (res.canceled) return 0;
  // Some pickers ignore the limit.
  const picked = res.assets.slice(0, room);
  if (Platform.OS === 'web') {
    set([...get(), ...picked.map((a) => a.uri)]);
    return picked.length;
  }
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  const stamp = Date.now();
  let added = 0;
  for (const [i, a] of picked.entries()) {
    try {
      await new File(a.uri).copy(new File(dir, `${stamp}-${String(i).padStart(2, '0')}.jpg`));
      added++;
    } catch {
      // One unreadable picture, or a full phone: keep the others.
    }
  }
  set(read());
  return added;
}

export function removePhoto(uri: string) {
  if (Platform.OS !== 'web') {
    try {
      new File(uri).delete();
    } catch {
      // Already gone.
    }
  }
  set(get().filter((x) => x !== uri));
}

onErase(() => {
  set([]);
  if (Platform.OS === 'web') return;
  const dir = folder();
  if (dir.exists) dir.delete();
});
