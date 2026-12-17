import { storageKey } from "@/config/brand";

/** Tiny localStorage persistence helpers shared by every mock adapter. */
export function load<T>(key: string, seed: () => T): T {
  try {
    const raw = localStorage.getItem(storageKey(key));
    if (raw) return JSON.parse(raw) as T;
  } catch {
    /* corrupt entry: fall through to seed */
  }
  const v = seed();
  save(key, v);
  return v;
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(storageKey(key), JSON.stringify(value));
  } catch {
    /* storage full or unavailable: mock layer degrades to in-memory only */
  }
}

export const delay = (ms = 120): Promise<void> => new Promise((r) => window.setTimeout(r, ms));
export const nowIso = (): string => new Date().toISOString();
export const daysAgo = (n: number): string => new Date(Date.now() - n * 86_400_000).toISOString();
export const makeId = (prefix: string): string => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

/** Deterministic PRNG so seeded data is stable between reloads. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
