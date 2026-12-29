/** Core editor document model. Plain JSON so it can be stored by any backend. */

export type BlendMode =
  | "source-over" | "multiply" | "screen" | "overlay" | "darken" | "lighten" | "color-dodge" | "color-burn"
  | "hard-light" | "soft-light" | "difference" | "exclusion" | "hue" | "saturation" | "color" | "luminosity";

export const HSL_BANDS = ["red", "orange", "yellow", "green", "aqua", "blue", "purple", "magenta"] as const;
export type HslBand = (typeof HSL_BANDS)[number];
export interface HslShift { h: number; s: number; l: number }

export interface Adjustments {
  brightness: number; contrast: number; saturation: number; vibrance: number; exposure: number;
  highlights: number; shadows: number; warmth: number; tint: number; sharpness: number; clarity: number;
  grain: number; vignette: number; fade: number; hue: number;
  curveShadows: number; curveMid: number; curveHighlights: number;
  hsl: Record<HslBand, HslShift>;
}
export type NumericAdjustmentKey = Exclude<keyof Adjustments, "hsl">;

export interface FilterDef {
  id: string;
  name: string;
  category: string;
  adj: Partial<Record<NumericAdjustmentKey, number>>;
  split?: { shadow: [number, number, number]; high: [number, number, number]; amount: number };
  mono?: boolean;
}
export interface FilterState { id: string | null; amount: number }

export type RetouchTool = "blemish" | "teeth" | "eyes" | "redeye";
export interface RetouchStroke { tool: RetouchTool; pts: [number, number][]; size: number }
export interface RetouchState { skinSmooth: number; strokes: RetouchStroke[] }

export type MaskShape = "circle" | "rounded" | "heart" | "star" | "diamond" | "fade-down" | "fade-right";
export interface MaskSpec { shape: MaskShape; invert: boolean }
export interface ShadowSpec { color: string; blur: number; x: number; y: number }

interface LayerBase {
  id: string; name: string;
  x: number; y: number; w: number; h: number;
  rotation: number; opacity: number; blend: BlendMode;
  visible: boolean; locked: boolean; flipX: boolean; flipY: boolean;
  groupId?: string; mask?: MaskSpec; clipToBelow?: boolean; shadow?: ShadowSpec | null;
}

export interface ImageLayer extends LayerBase {
  type: "image";
  src: string; originalSrc?: string;
  natural: { w: number; h: number };
  fit: "cover" | "contain";
  offsetX: number; offsetY: number; zoom: number; straighten: number; radius: number;
  adjustments: Adjustments; filter: FilterState; retouch: RetouchState;
  cell?: number; alt?: string;
  border?: { width: number; color: string } | null;
}

export interface TextLayer extends LayerBase {
  type: "text";
  text: string; font: string; size: number; weight: number; italic: boolean; underline: boolean; uppercase: boolean;
  color: string; gradient: { from: string; to: string; angle: number } | null;
  align: "left" | "center" | "right"; letterSpacing: number; lineHeight: number; curve: number;
  stroke: { width: number; color: string } | null;
  textShadow: ShadowSpec | null;
  pill: { color: string; padding: number; radius: number } | null;
}

export type ShapeKind = "rect" | "ellipse" | "triangle" | "star" | "heart" | "diamond" | "hexagon" | "line" | "arrow";
export interface ShapeLayer extends LayerBase {
  type: "shape";
  shape: ShapeKind; fill: string; gradient: { from: string; to: string; angle: number } | null;
  stroke: string; strokeWidth: number; radius: number;
}

export interface StickerLayer extends LayerBase { type: "sticker"; svg: string }

export type OverlayKind = "leak-warm" | "leak-cool" | "leak-rose" | "bokeh" | "dust" | "paper" | "halftone" | "scanlines" | "glow" | "grid-lines";
export interface OverlayLayer extends LayerBase { type: "overlay"; kind: OverlayKind; intensity: number }

export interface DrawStroke { mode: "brush" | "highlighter" | "eraser"; color: string; size: number; opacity: number; pts: [number, number][] }
export interface DrawLayer extends LayerBase { type: "draw"; strokes: DrawStroke[] }

export type Layer = ImageLayer | TextLayer | ShapeLayer | StickerLayer | OverlayLayer | DrawLayer;
export type LayerType = Layer["type"];

export type Background =
  | { kind: "color"; color: string }
  | { kind: "gradient"; from: string; to: string; angle: number }
  | { kind: "transparent" }
  | { kind: "blur"; amount: number }
  | { kind: "image"; src: string };

export type FramePattern = "stripes" | "dots" | "checks" | "zigzag";
export interface Frame {
  kind: "none" | "solid" | "rounded" | "gradient" | "pattern" | "shadow" | "polaroid" | "film";
  thickness: number; color: string; color2: string; radius: number; pattern: FramePattern;
}

export interface CollageState { layoutId: string; gutter: number; radius: number; padding: number }

export interface Doc {
  id: string; name: string; width: number; height: number;
  background: Background; layers: Layer[]; frame: Frame;
  collage: CollageState | null; platform?: string;
}

export interface VideoClip { id: string; name: string; url: string; duration: number; sourceWidth?: number; sourceHeight?: number; trimStart: number; trimEnd: number; speed: number }
export interface VideoText { id: string; text: string; start: number; end: number; color: string; size: number; y: number }
export interface VideoState { clips: VideoClip[]; texts: VideoText[]; filterId: string | null; music: { name: string; url: string; volume: number } | null; crop: "original" | "1:1" | "9:16" | "16:9" }
