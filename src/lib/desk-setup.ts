/** Which desk clock faces show, in what order, and which one suits the hour. */
import { DESK_FACES, DeskFace, Settings } from '@/lib/store';

export const FACE_INFO: Record<DeskFace, { name: string; detail: string }> = {
  bloom: { name: 'Flower', detail: 'A petal opens each hour' },
  pair: { name: 'Dual screen', detail: 'Two screens in one: swipe each half up or down' },
  earth: { name: 'Earth', detail: 'Day and night on the globe, and world clocks' },
  numerals: { name: 'Numerals', detail: 'The time, as large as it goes' },
  focus: { name: 'Focus', detail: 'A plant grows while you work' },
  talk: { name: 'Talk timer', detail: 'For talks, class breaks and a stopwatch' },
  day: { name: 'Today', detail: 'Tick off tasks from your desk' },
  dates: { name: 'Countdown', detail: 'Days left to what is coming' },
  garden: { name: 'Garden', detail: 'Your flowers under the sky of the hour' },
  photos: { name: 'Photos', detail: 'Your own pictures, a new one every ten minutes' },
  card: { name: 'My card', detail: 'Your name and a QR code to scan' },
};

/** Every face in the chosen order; faces added in an update join at the end. */
export function orderedFaces(order: DeskFace[]): DeskFace[] {
  return [...order, ...DESK_FACES.filter((f) => !order.includes(f))];
}

/** The faces to swipe through. `must` stays in even if left out: a running timer needs its face. */
export function shownFaces(s: Pick<Settings, 'deskOrder' | 'deskHidden'>, must: DeskFace[] = []): DeskFace[] {
  const list = orderedFaces(s.deskOrder).filter((f) => !s.deskHidden.includes(f) || must.includes(f));
  return list.length ? list : ['bloom'];
}

export function moveFace(order: DeskFace[], face: DeskFace, by: 1 | -1): DeskFace[] {
  const list = orderedFaces(order);
  const i = list.indexOf(face);
  const j = i + by;
  if (j < 0 || j >= list.length) return list;
  [list[i], list[j]] = [list[j], list[i]];
  return list;
}

/** "Follow the day": today's tasks at breakfast, panels through the working day, the garden in the evening, plain numerals at night. */
export function faceForHour(hour: number): DeskFace {
  if (hour >= 5 && hour < 9) return 'day';
  if (hour >= 9 && hour < 17) return 'pair';
  if (hour >= 17 && hour < 21) return 'garden';
  return 'numerals';
}

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
/** The month as rows of seven; null for the gaps before the 1st and after the last. */
export function monthCells(d: Date, weekStart: 0 | 1): { names: string[]; cells: (number | null)[] } {
  const first = (new Date(d.getFullYear(), d.getMonth(), 1).getDay() - weekStart + 7) % 7;
  const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return { names: LETTERS.map((_, i) => LETTERS[(i + weekStart) % 7]), cells };
}
