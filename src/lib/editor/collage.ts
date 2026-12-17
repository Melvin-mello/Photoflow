import { createImageLayer, uid } from "./defaults";
import type { CollageState, Doc, ImageLayer, Layer } from "./types";

export type Cell = [number, number, number, number];
export interface CollageLayout { id: string; name: string; count: number; cells: Cell[] }

const sig = (cells: Cell[]): string => cells.map((c) => c.map((v) => v.toFixed(3)).join(",")).join("|");

function rowsLayout(counts: number[], weights: number[]): Cell[] {
  const total = weights.reduce((a, b) => a + b, 0);
  const cells: Cell[] = [];
  let y = 0;
  counts.forEach((n, r) => {
    const h = weights[r] / total;
    for (let i = 0; i < n; i++) cells.push([i / n, y, 1 / n, h]);
    y += h;
  });
  return cells;
}
const transpose = (cells: Cell[]): Cell[] => cells.map(([x, y, w, h]) => [y, x, h, w]);

function hero(n: number, side: "left" | "right" | "top" | "bottom", ratio: number): Cell[] {
  const small = n - 1;
  const cells: Cell[] = [];
  const horizontal = side === "left" || side === "right";
  const heroFirst = side === "left" || side === "top";
  const hv = ratio, sv = 1 - ratio;
  const heroCell: Cell = horizontal ? [heroFirst ? 0 : sv, 0, hv, 1] : [0, heroFirst ? 0 : sv, 1, hv];
  cells.push(heroCell);
  for (let i = 0; i < small; i++) {
    cells.push(horizontal ? [heroFirst ? hv : 0, i / small, sv, 1 / small] : [i / small, heroFirst ? hv : 0, 1 / small, sv]);
  }
  return cells;
}

function recursive(n: number, seed: number): Cell[] {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let cells: Cell[] = [[0, 0, 1, 1]];
  while (cells.length < n) {
    let idx = 0;
    cells.forEach((c, i) => { if (c[2] * c[3] > cells[idx][2] * cells[idx][3]) idx = i; });
    const [x, y, w, h] = cells[idx];
    const t = 0.35 + rnd() * 0.3;
    const vertical = w * 1.0 > h ? true : w < h ? false : rnd() > 0.5;
    cells.splice(idx, 1, ...(vertical ? ([[x, y, w * t, h], [x + w * t, y, w * (1 - t), h]] as Cell[]) : ([[x, y, w, h * t], [x, y + h * t, w, h * (1 - t)]] as Cell[])));
  }
  cells = cells.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return cells;
}

function generate(): CollageLayout[] {
  const seen = new Set<string>();
  const out: CollageLayout[] = [];
  const add = (cells: Cell[]) => {
    if (cells.length < 2 || cells.length > 9) return;
    const k = sig(cells);
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ id: `L${out.length + 1}`, name: `${cells.length} photos · ${out.length + 1}`, count: cells.length, cells });
  };
  [[1, 2], [2, 1], [1, 3], [3, 1], [2, 2], [1, 4], [4, 1], [2, 3], [3, 2], [3, 3], [2, 4], [4, 2]].forEach(([c, r]) => add(rowsLayout(Array(r).fill(c), Array(r).fill(1))));
  const comps: number[][] = [];
  for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) { comps.push([a, b]); for (let c = 1; c <= 3; c++) comps.push([a, b, c]); }
  comps.forEach((counts) => {
    const eq = counts.map(() => 1);
    const wt = counts.map((_, i) => (i === 0 ? 1.6 : 1));
    add(rowsLayout(counts, eq));
    add(transpose(rowsLayout(counts, eq)));
    add(rowsLayout(counts, wt));
    add(transpose(rowsLayout(counts, wt)));
  });
  for (let n = 3; n <= 7; n++) (["left", "right", "top", "bottom"] as const).forEach((side) => [0.5, 0.62, 0.72].forEach((r) => add(hero(n, side, r))));
  for (let n = 3; n <= 9; n++) for (let seed = 1; seed <= 6; seed++) add(recursive(n, n * 101 + seed * 17));
  return out.sort((a, b) => a.count - b.count).map((l, i) => ({ ...l, id: `L${i + 1}`, name: `Layout ${i + 1}` }));
}

export const LAYOUTS: CollageLayout[] = generate();
export const getLayout = (id: string): CollageLayout | undefined => LAYOUTS.find((l) => l.id === id);

export function cellRects(layout: CollageLayout, W: number, H: number, c: Pick<CollageState, "gutter" | "padding">): { x: number; y: number; w: number; h: number }[] {
  const pw = W - c.padding * 2, ph = H - c.padding * 2;
  const eps = 0.0005;
  return layout.cells.map(([x, y, w, h]) => {
    const l = x < eps ? 0 : c.gutter / 2, t = y < eps ? 0 : c.gutter / 2;
    const r = x + w > 1 - eps ? 0 : c.gutter / 2, b = y + h > 1 - eps ? 0 : c.gutter / 2;
    return { x: c.padding + x * pw + l, y: c.padding + y * ph + t, w: w * pw - l - r, h: h * ph - t - b };
  });
}

const isCell = (l: Layer): l is ImageLayer => l.type === "image" && l.cell !== undefined;

/** Create or update the collage cell layers so they match the layout + spacing. Existing photos are preserved in order. */
export function applyCollage(doc: Doc, state: CollageState): Doc {
  const layout = getLayout(state.layoutId);
  if (!layout) return doc;
  const rects = cellRects(layout, doc.width, doc.height, state);
  const existing = doc.layers.filter(isCell).sort((a, b) => (a.cell ?? 0) - (b.cell ?? 0));
  const loose = doc.layers.filter((l): l is ImageLayer => l.type === "image" && l.cell === undefined);
  const pool = [...existing, ...loose];
  const others = doc.layers.filter((l) => !(l.type === "image") || (l.cell === undefined && !loose.includes(l)));
  const cellLayers: ImageLayer[] = rects.map((r, i) => {
    const src = pool[i];
    const base = src ?? createImageLayer(`sample:${i}`, { w: 1200, h: 900 }, r, `Cell ${i + 1}`);
    return { ...base, id: base.id || uid("l"), x: r.x, y: r.y, w: r.w, h: r.h, rotation: 0, radius: state.radius, cell: i, fit: "cover", name: base.name.startsWith("Cell") || !src ? `Cell ${i + 1}` : base.name };
  });
  return { ...doc, collage: state, layers: [...cellLayers, ...others] };
}
