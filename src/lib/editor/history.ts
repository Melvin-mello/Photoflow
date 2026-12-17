/** Generic undo/redo history with coalescing of rapid edits (e.g. dragging a slider). */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  lastKey: string | null;
  lastAt: number;
}

export const HISTORY_LIMIT = 100;

export const createHistory = <T>(present: T): History<T> => ({ past: [], present, future: [], lastKey: null, lastAt: 0 });

export function commit<T>(h: History<T>, next: T, key: string | null = null, now = Date.now(), limit = HISTORY_LIMIT): History<T> {
  if (next === h.present) return h;
  const coalesce = key !== null && key === h.lastKey && now - h.lastAt < 900 && h.past.length > 0;
  const past = coalesce ? h.past : [...h.past, h.present].slice(-limit);
  return { past, present: next, future: [], lastKey: key, lastAt: now };
}

export function undo<T>(h: History<T>): History<T> {
  if (h.past.length === 0) return h;
  const prev = h.past[h.past.length - 1];
  return { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future], lastKey: null, lastAt: 0 };
}

export function redo<T>(h: History<T>): History<T> {
  if (h.future.length === 0) return h;
  const [next, ...rest] = h.future;
  return { past: [...h.past, h.present], present: next, future: rest, lastKey: null, lastAt: 0 };
}

export function jumpTo<T>(h: History<T>, index: number): History<T> {
  const all = [...h.past, h.present, ...h.future];
  if (index < 0 || index >= all.length) return h;
  return { past: all.slice(0, index), present: all[index], future: all.slice(index + 1), lastKey: null, lastAt: 0 };
}
