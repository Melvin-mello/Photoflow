import type { Doc, Layer } from "./types";

/**
 * Smart resize: re-flows a design to a new canvas size.
 * Layers keep their relative centre position; sizes scale by the geometric mean of the
 * x/y scale so content never distorts, then are clamped to fit the new canvas.
 * Full-canvas layers (overlay, draw) simply stretch.
 */
export function resizeDoc(doc: Doc, width: number, height: number): Doc {
  const sx = width / doc.width;
  const sy = height / doc.height;
  const s = Math.sqrt(sx * sy);
  const layers: Layer[] = doc.layers.map((l) => {
    if (l.type === "overlay" || l.type === "draw") return { ...l, x: 0, y: 0, w: width, h: height };
    const cx = (l.x + l.w / 2) * sx;
    const cy = (l.y + l.h / 2) * sy;
    const fullBleed = l.w >= doc.width * 0.98 && l.h >= doc.height * 0.98;
    let w = fullBleed ? width : l.w * s;
    let h = fullBleed ? height : l.h * s;
    const clamp = Math.min(1, width / w, height / h);
    w *= clamp;
    h *= clamp;
    const next = { ...l, x: cx - w / 2, y: cy - h / 2, w, h };
    if (next.type === "text") return { ...next, size: next.size * s * clamp };
    if (next.type === "image") return { ...next, radius: next.radius * s };
    return next;
  });
  return { ...doc, width, height, layers };
}
