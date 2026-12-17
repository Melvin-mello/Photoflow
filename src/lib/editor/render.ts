import { isIdentity, processPixels } from "./filters";
import { getFilter } from "./filterDefs";
import { ensureLoaded, getLoaded, loadImage, registerLoaded } from "./images";
import { drawOverlay, fillMask, shapePath } from "./shapes";
import { drawTextBody } from "./text";
import type { Doc, DrawLayer, Frame, ImageLayer, Layer, ShapeLayer, StickerLayer } from "./types";

type Ctx = CanvasRenderingContext2D;

export interface RenderOptions {
  scale: number;
  onLoad?: () => void;
  /** Show unedited photos (hold-to-compare). */
  original?: boolean;
  /** Draw a checkerboard / nothing for transparent backgrounds (export keeps transparency). */
  transparent?: boolean;
}
interface Env extends RenderOptions { doc: Doc; onLoad: () => void }

const noop = (): void => undefined;
const svgUrl = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/* ------------------------------- processed image cache ------------------------------- */
const processed = new WeakMap<object, Map<string, HTMLCanvasElement>>();

function getProcessed(im: HTMLImageElement, l: ImageLayer, target: number, original: boolean): CanvasImageSource {
  const filter = getFilter(l.filter.id);
  const amount = l.filter.amount / 100;
  if (original || isIdentity(l.adjustments, filter, l.retouch)) return im;
  const longest = Math.max(im.naturalWidth, im.naturalHeight);
  const t = Math.max(128, Math.min(longest, 4096, Math.ceil(target / 128) * 128));
  const key = JSON.stringify([l.adjustments, l.filter, l.retouch, t]);
  let bucket = processed.get(im);
  if (!bucket) processed.set(im, (bucket = new Map()));
  const hit = bucket.get(key);
  if (hit) return hit;
  const s = t / longest;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(im.naturalWidth * s));
  c.height = Math.max(1, Math.round(im.naturalHeight * s));
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return im;
  g.drawImage(im, 0, 0, c.width, c.height);
  const data = g.getImageData(0, 0, c.width, c.height);
  processPixels(data.data, c.width, c.height, l.adjustments, filter, amount, l.retouch);
  g.putImageData(data, 0, 0);
  bucket.set(key, c);
  if (bucket.size > 8) bucket.delete(bucket.keys().next().value as string);
  return c;
}

/* ------------------------------------- layer bodies ------------------------------------- */
function drawImageLayer(ctx: Ctx, l: ImageLayer, env: Env): void {
  const im = getLoaded(l.src);
  if (!im) {
    ensureLoaded(l.src, env.onLoad);
    ctx.fillStyle = "rgba(128,128,140,0.25)";
    ctx.fillRect(-l.w / 2, -l.h / 2, l.w, l.h);
    return;
  }
  const nw = im.naturalWidth, nh = im.naturalHeight;
  const base = l.fit === "cover" ? Math.max(l.w / nw, l.h / nh) : Math.min(l.w / nw, l.h / nh);
  const a = (l.straighten * Math.PI) / 180;
  const k = l.straighten === 0 ? 1 : Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(l.w / l.h, l.h / l.w);
  const s = base * Math.max(1, l.zoom) * k;
  const dw = nw * s, dh = nh * s;
  const src = getProcessed(im, l, Math.max(dw, dh) * env.scale, Boolean(env.original));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-l.w / 2, -l.h / 2, l.w, l.h, Math.min(l.radius, Math.min(l.w, l.h) / 2));
  ctx.clip();
  ctx.translate((l.offsetX * Math.max(0, dw - l.w)) / 2, (l.offsetY * Math.max(0, dh - l.h)) / 2);
  ctx.rotate(a);
  ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
  if (l.border && l.border.width > 0) {
    ctx.save();
    ctx.strokeStyle = l.border.color;
    ctx.lineWidth = l.border.width * 2;
    ctx.beginPath();
    ctx.roundRect(-l.w / 2, -l.h / 2, l.w, l.h, Math.min(l.radius, Math.min(l.w, l.h) / 2));
    ctx.clip();
    ctx.stroke();
    ctx.restore();
  }
}

function gradientFor(ctx: Ctx, w: number, h: number, g: { from: string; to: string; angle: number }): CanvasGradient {
  const a = (g.angle * Math.PI) / 180;
  const dx = Math.cos(a), dy = Math.sin(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const grad = ctx.createLinearGradient(-dx * half, -dy * half, dx * half, dy * half);
  grad.addColorStop(0, g.from);
  grad.addColorStop(1, g.to);
  return grad;
}

function drawShapeLayer(ctx: Ctx, l: ShapeLayer): void {
  shapePath(ctx, l.shape, l.w, l.h, l.radius);
  ctx.fillStyle = l.gradient ? gradientFor(ctx, l.w, l.h, l.gradient) : l.fill;
  ctx.fill();
  if (l.strokeWidth > 0) {
    ctx.strokeStyle = l.stroke;
    ctx.lineWidth = l.strokeWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function drawSticker(ctx: Ctx, l: StickerLayer, env: Env): void {
  const url = svgUrl(l.svg);
  const im = getLoaded(url);
  if (!im) {
    ensureLoaded(url, env.onLoad);
    return;
  }
  ctx.drawImage(im, -l.w / 2, -l.h / 2, l.w, l.h);
}

function drawStrokes(ctx: Ctx, l: DrawLayer): void {
  ctx.translate(-l.w / 2, -l.h / 2);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of l.strokes) {
    if (s.pts.length === 0) continue;
    ctx.save();
    ctx.globalCompositeOperation = s.mode === "eraser" ? "destination-out" : "source-over";
    ctx.globalAlpha = s.mode === "highlighter" ? Math.min(s.opacity, 0.4) : s.opacity;
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = s.size;
    if (s.mode === "highlighter") ctx.lineCap = "square";
    ctx.beginPath();
    ctx.moveTo(s.pts[0][0], s.pts[0][1]);
    if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.01, s.pts[0][1]);
    for (let i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i][0], s.pts[i][1]);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBody(ctx: Ctx, l: Layer, env: Env): void {
  switch (l.type) {
    case "image": return drawImageLayer(ctx, l, env);
    case "text": return drawTextBody(ctx, l, env.onLoad);
    case "shape": return drawShapeLayer(ctx, l);
    case "sticker": return drawSticker(ctx, l, env);
    case "overlay": return drawOverlay(ctx, l.kind, l.w, l.h, l.intensity);
    case "draw": return drawStrokes(ctx, l);
  }
}

function applyTransform(ctx: Ctx, l: Layer, scale: number): void {
  ctx.translate((l.x + l.w / 2) * scale, (l.y + l.h / 2) * scale);
  ctx.rotate((l.rotation * Math.PI) / 180);
  ctx.scale(scale * (l.flipX ? -1 : 1), scale * (l.flipY ? -1 : 1));
}

const scratchPool: HTMLCanvasElement[] = [];
function scratch(depth: number, w: number, h: number): HTMLCanvasElement {
  const c = (scratchPool[depth] ??= document.createElement("canvas"));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  } else c.getContext("2d")?.clearRect(0, 0, w, h);
  return c;
}

function drawLayer(ctx: Ctx, l: Layer, env: Env, below: Layer | undefined): void {
  if (!l.visible) return;
  const complex = Boolean(l.mask) || (l.clipToBelow && below) || l.type === "draw";
  if (!complex) {
    ctx.save();
    ctx.globalAlpha = l.opacity;
    ctx.globalCompositeOperation = l.blend;
    applyTransform(ctx, l, env.scale);
    if (l.shadow) {
      ctx.shadowColor = l.shadow.color;
      ctx.shadowBlur = l.shadow.blur * env.scale;
      ctx.shadowOffsetX = l.shadow.x * env.scale;
      ctx.shadowOffsetY = l.shadow.y * env.scale;
    }
    drawBody(ctx, l, env);
    ctx.restore();
    return;
  }
  const W = Math.ceil(env.doc.width * env.scale), H = Math.ceil(env.doc.height * env.scale);
  const sc = scratch(0, W, H);
  const sg = sc.getContext("2d");
  if (!sg) return;
  sg.save();
  applyTransform(sg, l, env.scale);
  drawBody(sg, l, env);
  sg.restore();
  if (l.mask) {
    sg.save();
    applyTransform(sg, l, env.scale);
    sg.globalCompositeOperation = l.mask.invert ? "destination-out" : "destination-in";
    fillMask(sg, l.mask.shape, l.w, l.h);
    sg.restore();
  }
  if (l.clipToBelow && below) {
    sg.save();
    sg.globalCompositeOperation = "destination-in";
    applyTransform(sg, below, env.scale);
    drawBody(sg, below, env);
    sg.restore();
  }
  ctx.save();
  ctx.globalAlpha = l.opacity;
  ctx.globalCompositeOperation = l.blend;
  if (l.shadow) {
    ctx.shadowColor = l.shadow.color;
    ctx.shadowBlur = l.shadow.blur * env.scale;
    ctx.shadowOffsetX = l.shadow.x * env.scale;
    ctx.shadowOffsetY = l.shadow.y * env.scale;
  }
  ctx.drawImage(sc, 0, 0);
  ctx.restore();
}

/* ------------------------------------- background & frame ------------------------------------- */
function drawBackground(ctx: Ctx, doc: Doc, env: Env): void {
  const W = doc.width * env.scale, H = doc.height * env.scale;
  const bg = doc.background;
  if (bg.kind === "color") {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, W, H);
  } else if (bg.kind === "gradient") {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.fillStyle = gradientFor(ctx, W, H, bg);
    ctx.fillRect(-W / 2, -H / 2, W, H);
    ctx.restore();
  } else if (bg.kind === "image" || bg.kind === "blur") {
    const src = bg.kind === "image" ? bg.src : (doc.layers.find((x) => x.type === "image" && x.visible) as ImageLayer | undefined)?.src;
    const im = src ? getLoaded(src) : undefined;
    if (src && !im) ensureLoaded(src, env.onLoad);
    if (!im) {
      ctx.fillStyle = "#888";
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    const draw = (c: CanvasRenderingContext2D, w: number, h: number, k: number) => {
      const dw = im.naturalWidth * s * k, dh = im.naturalHeight * s * k;
      c.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
    };
    if (bg.kind === "image") draw(ctx, W, H, 1);
    else {
      const f = 6 + bg.amount / 4;
      const small = scratch(1, Math.max(8, Math.round(W / f)), Math.max(8, Math.round(H / f)));
      const sg = small.getContext("2d");
      if (!sg) return;
      draw(sg, small.width, small.height, small.width / W);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(small, 0, 0, W, H);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(0, 0, W, H);
    }
  }
}

function patternCanvas(kind: Frame["pattern"], a: string, b: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d");
  if (!g) return c;
  g.fillStyle = a;
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = b;
  g.strokeStyle = b;
  if (kind === "stripes") { g.beginPath(); g.moveTo(-8, 40); g.lineTo(40, -8); g.lineTo(40, 8); g.lineTo(8, 40); g.fill(); g.fillRect(0, 0, 8, 8); }
  if (kind === "dots") { g.beginPath(); g.arc(16, 16, 7, 0, Math.PI * 2); g.fill(); }
  if (kind === "checks") { g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16); }
  if (kind === "zigzag") { g.lineWidth = 6; g.beginPath(); g.moveTo(0, 24); g.lineTo(8, 8); g.lineTo(16, 24); g.lineTo(24, 8); g.lineTo(32, 24); g.stroke(); }
  return c;
}

function drawFrame(ctx: Ctx, doc: Doc, scale: number): void {
  const f = doc.frame;
  if (f.kind === "none") return;
  const W = doc.width * scale, H = doc.height * scale;
  const t = Math.min(f.thickness * scale, Math.min(W, H) / 2.2);
  const rad = f.radius * scale;
  const hole = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.rect(-10, -10, W + 20, H + 20);
    ctx.roundRect(x, y, w, h, r);
  };
  ctx.save();
  if (f.kind === "polaroid") {
    const bottom = t * 3.2;
    hole(t, t, W - 2 * t, H - t - bottom, 2 * scale);
    ctx.fillStyle = f.color;
    ctx.fill("evenodd");
  } else if (f.kind === "film") {
    const bar = t * 1.4;
    ctx.fillStyle = f.color2 === "#ff4f8b" ? "#0b0b0d" : f.color2;
    ctx.fillRect(0, 0, W, bar);
    ctx.fillRect(0, H - bar, W, bar);
    ctx.fillStyle = f.color;
    const hw = bar * 0.4, step = bar * 0.9;
    for (let x = step / 2; x < W; x += step) {
      ctx.beginPath(); ctx.roundRect(x, bar * 0.3, hw, bar * 0.4, 3 * scale); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x, H - bar * 0.7, hw, bar * 0.4, 3 * scale); ctx.fill();
    }
  } else if (f.kind === "shadow") {
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = t;
    hole(0, 0, W, H, 0);
    ctx.fillStyle = "#000";
    ctx.fill("evenodd");
  } else {
    hole(t, t, W - 2 * t, H - 2 * t, f.kind === "rounded" ? rad : 0);
    if (f.kind === "gradient") {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, f.color);
      g.addColorStop(1, f.color2);
      ctx.fillStyle = g;
    } else if (f.kind === "pattern") ctx.fillStyle = ctx.createPattern(patternCanvas(f.pattern, f.color, f.color2), "repeat") ?? f.color;
    else ctx.fillStyle = f.color;
    ctx.fill("evenodd");
  }
  ctx.restore();
}

/* ------------------------------------------ public API ------------------------------------------ */
export function renderDoc(ctx: Ctx, doc: Doc, opts: RenderOptions): void {
  const env: Env = { ...opts, doc, onLoad: opts.onLoad ?? noop };
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, doc.width * opts.scale, doc.height * opts.scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (doc.background.kind !== "transparent") drawBackground(ctx, doc, env);
  doc.layers.forEach((l, i) => drawLayer(ctx, l, env, doc.layers[i - 1]));
  drawFrame(ctx, doc, opts.scale);
  ctx.restore();
}

/** Loads every asset the doc needs so a subsequent renderDoc is complete. */
export async function preloadDoc(doc: Doc): Promise<void> {
  const srcs = new Set<string>();
  doc.layers.forEach((l) => {
    if (l.type === "image") srcs.add(l.src);
    if (l.type === "sticker") srcs.add(svgUrl(l.svg));
  });
  if (doc.background.kind === "image") srcs.add(doc.background.src);
  await Promise.all(
    Array.from(srcs).map(async (s) => {
      try {
        registerLoaded(s, await loadImage(s));
      } catch {
        /* missing image: renderer draws a placeholder */
      }
    }),
  );
  const fonts = doc.layers.filter((l) => l.type === "text").map((l) => (l.type === "text" ? `${l.weight} 16px "${l.font}"` : ""));
  await Promise.all(fonts.map((f) => document.fonts?.load(f).catch(() => undefined)));
}

export type ExportFormat = "png" | "jpeg" | "webp";
export interface ExportOptions { format: ExportFormat; quality: number; scale: number; transparent: boolean }

export async function exportDoc(doc: Doc, o: ExportOptions): Promise<Blob> {
  await preloadDoc(doc);
  const maxSide = 8192;
  const scale = Math.min(o.scale, maxSide / Math.max(doc.width, doc.height));
  const c = document.createElement("canvas");
  c.width = Math.round(doc.width * scale);
  c.height = Math.round(doc.height * scale);
  const g = c.getContext("2d");
  if (!g) throw new Error("Canvas is not available in this browser.");
  const d: Doc = o.transparent && o.format !== "jpeg" ? { ...doc, background: { kind: "transparent" } } : doc;
  if (o.format === "jpeg" && d.background.kind === "transparent") {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
  }
  renderDoc(g, d, { scale });
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Export failed. Try a smaller scale."))), `image/${o.format}`, o.quality));
}
