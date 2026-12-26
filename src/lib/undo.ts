/** A short "Undo" offer after a tap that is easy to make by mistake (shown by components/undo-bar). */
export const UNDO_MS = 6000;

export type UndoOffer = { text: string; undo: () => void };

let listener: ((o: UndoOffer) => void) | null = null;

export function offerUndo(text: string, undo: () => void): void {
  listener?.({ text, undo });
}

export function onUndoOffer(fn: (o: UndoOffer) => void): () => void {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}
