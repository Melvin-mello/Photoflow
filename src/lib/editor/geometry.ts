import type { Doc, Layer } from "./types";

export interface Pt { x: number; y: number }

export const toRad = (d: number): number => (d * Math.PI) / 180;

/** Convert a doc-space point into the layer's local (unrotated, centred) space. */
export function toLocal(l: Layer, p: Pt): Pt {
  const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
  const a = -toRad(l.rotation);
  const dx = p.x - cx, dy = p.y - cy;
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}

export function layerCorners(l: Layer): Pt[] {
  const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
  const a = toRad(l.rotation);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    const x = (sx * l.w) / 2, y = (sy * l.h) / 2;
    return { x: cx + x * Math.cos(a) - y * Math.sin(a), y: cy + x * Math.sin(a) + y * Math.cos(a) };
  });
}

export function aabb(l: Layer): { x0: number; y0: number; x1: number; y1: number } {
  const c = layerCorners(l);
  return { x0: Math.min(...c.map((p) => p.x)), y0: Math.min(...c.map((p) => p.y)), x1: Math.max(...c.map((p) => p.x)), y1: Math.max(...c.map((p) => p.y)) };
}

/** Top-most selectable layer under a doc-space point. */
export function hitTest(doc: Doc, p: Pt): Layer | null {
  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const l = doc.layers[i];
    if (!l.visible || l.type === "overlay" || l.type === "draw") continue;
    const q = toLocal(l, p);
    if (Math.abs(q.x) <= l.w / 2 && Math.abs(q.y) <= l.h / 2) return l;
  }
  return null;
}

export interface Guide { axis: "x" | "y"; pos: number }

/**
 * Snap a moving box (x,y,w,h) to canvas centre/edges and to other layers' edges/centres.
 * Returns the adjusted position plus guides to draw.
 */
export function snapMove(doc: Doc, movingIds: string[], box: { x: number; y: number; w: number; h: number }, threshold: number, grid = 0): { x: number; y: number; guides: Guide[] } {
  const xs: number[] = [0, doc.width / 2, doc.width];
  const ys: number[] = [0, doc.height / 2, doc.height];
  for (const l of doc.layers) {
    if (movingIds.includes(l.id) || !l.visible || l.type === "overlay" || l.type === "draw") continue;
    xs.push(l.x, l.x + l.w / 2, l.x + l.w);
    ys.push(l.y, l.y + l.h / 2, l.y + l.h);
  }
  const guides: Guide[] = [];
  let { x, y } = box;
  let bestX = threshold + 1, bestY = threshold + 1;
  let gx: number | null = null, gy: number | null = null;
  for (const off of [0, box.w / 2, box.w]) {
    for (const t of xs) {
      const d = Math.abs(box.x + off - t);
      if (d < bestX && d <= threshold) { bestX = d; x = t - off; gx = t; }
    }
  }
  for (const off of [0, box.h / 2, box.h]) {
    for (const t of ys) {
      const d = Math.abs(box.y + off - t);
      if (d < bestY && d <= threshold) { bestY = d; y = t - off; gy = t; }
    }
  }
  if (grid > 0) {
    if (gx === null) x = Math.round(x / grid) * grid;
    if (gy === null) y = Math.round(y / grid) * grid;
  }
  if (gx !== null) guides.push({ axis: "x", pos: gx });
  if (gy !== null) guides.push({ axis: "y", pos: gy });
  return { x, y, guides };
}

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
