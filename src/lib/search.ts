/** Search over tasks, routines and notes, all on the phone. No React here, so it can be tested. */
import type { AppState, Routine, Task } from '@/lib/store';

export type NoteHit = { key: string; day: string; text: string };
export type SearchHits = { tasks: Task[]; routines: Routine[]; notes: NoteHit[]; total: number };

/** At most this many of each kind are listed; `total` counts them all. */
export const HITS_MAX = 40;

/** Lower case, and without accents, so "cafe" finds "Café". */
export function plain(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Every word typed must appear, in any order: "bank call" finds "Call the bank". */
export function searchAll(s: Pick<AppState, 'tasks' | 'routines' | 'dayNotes' | 'goodNotes'>, query: string): SearchHits {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return { tasks: [], routines: [], notes: [], total: 0 };
  const has = (text: string) => {
    const p = plain(text);
    return words.every((w) => p.includes(w));
  };
  const tasks = s.tasks
    // A routine's task of the day is found once, as the routine itself.
    .filter((t) => !(t.routineId && s.routines.some((r) => r.id === t.routineId)) && has([t.title, ...(t.steps ?? []).map((x) => x.title)].join(' ')))
    .sort((a, b) =>
      a.done !== b.done ? Number(a.done) - Number(b.done) : a.done ? (b.doneAt ?? 0) - (a.doneAt ?? 0) : (a.due ?? '9').localeCompare(b.due ?? '9') || b.createdAt - a.createdAt,
    );
  const routines = s.routines.filter((r) => has(r.title));
  const notes: NoteHit[] = [];
  for (const [day, list] of Object.entries(s.dayNotes)) for (const n of list) if (has(n.text)) notes.push({ key: n.id, day, text: n.text });
  for (const [day, text] of Object.entries(s.goodNotes)) if (has(text)) notes.push({ key: `good-${day}`, day, text });
  notes.sort((a, b) => b.day.localeCompare(a.day));
  return {
    tasks: tasks.slice(0, HITS_MAX),
    routines: routines.slice(0, HITS_MAX),
    notes: notes.slice(0, HITS_MAX),
    total: tasks.length + routines.length + notes.length,
  };
}
