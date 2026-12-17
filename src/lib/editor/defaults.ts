import { HSL_BANDS, type Adjustments, type Doc, type DrawLayer, type Frame, type HslBand, type HslShift, type ImageLayer, type OverlayKind, type OverlayLayer, type ShapeKind, type ShapeLayer, type StickerLayer, type TextLayer } from "./types";

let counter = 0;
export const uid = (prefix = "id"): string => `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function defaultHsl(): Record<HslBand, HslShift> {
  const out = {} as Record<HslBand, HslShift>;
  for (const b of HSL_BANDS) out[b] = { h: 0, s: 0, l: 0 };
  return out;
}

export function defaultAdjustments(): Adjustments {
  return {
    brightness: 0, contrast: 0, saturation: 0, vibrance: 0, exposure: 0, highlights: 0, shadows: 0,
    warmth: 0, tint: 0, sharpness: 0, clarity: 0, grain: 0, vignette: 0, fade: 0, hue: 0,
    curveShadows: 0, curveMid: 0, curveHighlights: 0, hsl: defaultHsl(),
  };
}

export const defaultFrame = (): Frame => ({ kind: "none", thickness: 40, color: "#ffffff", color2: "#ff4f8b", radius: 40, pattern: "stripes" });

type Base = Pick<ImageLayer, "id" | "name" | "x" | "y" | "w" | "h" | "rotation" | "opacity" | "blend" | "visible" | "locked" | "flipX" | "flipY">;
const base = (name: string, x: number, y: number, w: number, h: number): Base => ({
  id: uid("l"), name, x, y, w, h, rotation: 0, opacity: 1, blend: "source-over", visible: true, locked: false, flipX: false, flipY: false,
});

export function createImageLayer(src: string, natural: { w: number; h: number }, box: { x: number; y: number; w: number; h: number }, name = "Photo"): ImageLayer {
  return {
    ...base(name, box.x, box.y, box.w, box.h), type: "image", src, natural, fit: "cover", offsetX: 0, offsetY: 0, zoom: 1, straighten: 0, radius: 0,
    adjustments: defaultAdjustments(), filter: { id: null, amount: 100 }, retouch: { skinSmooth: 0, strokes: [] }, border: null,
  };
}

/** Fit an image into the doc, preserving aspect, covering at most 100% of the canvas. */
export function fitBox(natural: { w: number; h: number }, docW: number, docH: number, fill = 1): { x: number; y: number; w: number; h: number } {
  const s = Math.min((docW * fill) / natural.w, (docH * fill) / natural.h);
  const w = natural.w * s;
  const h = natural.h * s;
  return { x: (docW - w) / 2, y: (docH - h) / 2, w, h };
}

export function createTextLayer(text: string, docW: number, docH: number, patch: Partial<TextLayer> = {}): TextLayer {
  const size = patch.size ?? Math.round(docW / 12);
  const w = patch.w ?? docW * 0.7;
  const h = patch.h ?? size * 1.4;
  return {
    ...base("Text", patch.x ?? (docW - w) / 2, patch.y ?? (docH - h) / 2, w, h), type: "text", text, font: "Bricolage Grotesque", size, weight: 700,
    italic: false, underline: false, uppercase: false, color: "#ffffff", gradient: null, align: "center", letterSpacing: 0, lineHeight: 1.15, curve: 0,
    stroke: null, textShadow: null, pill: null, ...patch,
  };
}

export function createShapeLayer(shape: ShapeKind, docW: number, docH: number, patch: Partial<ShapeLayer> = {}): ShapeLayer {
  const s = Math.min(docW, docH) * 0.3;
  const isLine = shape === "line" || shape === "arrow";
  return {
    ...base(shape[0].toUpperCase() + shape.slice(1), (docW - s) / 2, (docH - (isLine ? 8 : s)) / 2, s, isLine ? 8 : s), type: "shape", shape,
    fill: "#ff4f8b", gradient: null, stroke: "#ffffff", strokeWidth: 0, radius: 0, ...patch,
  };
}

export function createStickerLayer(svg: string, name: string, docW: number, docH: number): StickerLayer {
  const s = Math.min(docW, docH) * 0.28;
  return { ...base(name, (docW - s) / 2, (docH - s) / 2, s, s), type: "sticker", svg };
}

export function createOverlayLayer(kind: OverlayKind, docW: number, docH: number): OverlayLayer {
  const blend = kind.startsWith("leak") || kind === "glow" || kind === "bokeh" ? "screen" : "multiply";
  return { ...base(`Overlay · ${kind}`, 0, 0, docW, docH), type: "overlay", kind, intensity: 0.8, blend };
}

export function createDrawLayer(docW: number, docH: number): DrawLayer {
  return { ...base("Drawing", 0, 0, docW, docH), type: "draw", strokes: [] };
}

export function createDoc(width: number, height: number, name = "Untitled design", platform?: string): Doc {
  return {
    id: uid("doc"), name, width, height, background: { kind: "color", color: "#ffffff" }, layers: [], frame: defaultFrame(), collage: null, platform,
  };
}
