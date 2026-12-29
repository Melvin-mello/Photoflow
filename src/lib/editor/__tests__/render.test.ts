// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { TEMPLATE_SEED } from "@/lib/adapters/mock/seed/templates";
import { applyCollage } from "../collage";
import { createDoc, createDrawLayer, createImageLayer, createOverlayLayer, createShapeLayer, createStickerLayer, createTextLayer, defaultFrame } from "../defaults";
import { FILTERS } from "../filterDefs";
import { registerLoaded } from "../images";
import { renderDoc } from "../render";
import { STICKERS } from "../stickers";
import type { Doc, Frame } from "../types";

/** Real pixel rendering through node-canvas: exercises the whole engine, not just the maths. */
function fakePhoto(src: string, w = 160, h = 120): void {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("canvas unavailable");
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#3b5bdb"); grad.addColorStop(1, "#f76707");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  registerLoaded(src, Object.assign(c, { naturalWidth: w, naturalHeight: h }) as unknown as HTMLImageElement);
}

function paint(doc: Doc, scale = 0.25): Uint8ClampedArray {
  const c = document.createElement("canvas");
  c.width = Math.round(doc.width * scale); c.height = Math.round(doc.height * scale);
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("canvas unavailable");
  renderDoc(g, doc, { scale });
  return g.getImageData(0, 0, c.width, c.height).data;
}
const opaquePixels = (d: Uint8ClampedArray): number => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; };

/** Real rendering needs the native node-canvas binary; skip (not pass) where it is missing. */
const HAS_CANVAS = (() => { try { return !!document.createElement("canvas").getContext("2d"); } catch { return false; } })();
describe.skipIf(!HAS_CANVAS)("render engine (real canvas)", () => {
  if (HAS_CANVAS) for (let i = 0; i < 6; i++) fakePhoto(`sample:${i}`);

  it("renders a sample of the 160 templates without throwing", () => {
    for (const t of TEMPLATE_SEED.filter((_, i) => i % 7 === 0)) {
      const doc: Doc = { ...createDoc(t.width, t.height), ...t.doc, id: t.slug, name: t.name, collage: null };
      expect(opaquePixels(paint(doc, 0.1))).toBeGreaterThan(0);
    }
  });

  it("applies adjustments + every filter to a photo layer", () => {
    for (const f of FILTERS) {
      const doc = createDoc(200, 150);
      const l = createImageLayer("sample:0", { w: 160, h: 120 }, { x: 0, y: 0, w: 200, h: 150 });
      l.filter = { id: f.id, amount: 100 };
      l.adjustments = { ...l.adjustments, exposure: 10, vibrance: 20, clarity: 10, grain: 10, vignette: 20 };
      l.retouch = { skinSmooth: 30, strokes: [{ tool: "blemish", pts: [[0.5, 0.5]], size: 0.1 }, { tool: "teeth", pts: [[0.4, 0.4]], size: 0.1 }, { tool: "eyes", pts: [[0.3, 0.3]], size: 0.1 }, { tool: "redeye", pts: [[0.6, 0.6]], size: 0.1 }] };
      doc.layers = [l];
      expect(opaquePixels(paint(doc, 1))).toBe(200 * 150);
    }
  });

  it("changes pixels when a filter is applied vs original", () => {
    const base = createDoc(100, 100);
    const l = createImageLayer("sample:1", { w: 160, h: 120 }, { x: 0, y: 0, w: 100, h: 100 });
    base.layers = [l];
    const a = paint(base, 1);
    const b = paint({ ...base, layers: [{ ...l, filter: { id: "noir", amount: 100 } }] }, 1);
    expect(Array.from(a.slice(0, 400)).join()).not.toBe(Array.from(b.slice(0, 400)).join());
  });

  it("renders collages for several layouts", () => {
    for (const id of ["L1", "L20", "L60", "L120"]) {
      const d = applyCollage(createDoc(1080, 1080), { layoutId: id, gutter: 20, padding: 20, radius: 24 });
      expect(d.layers.length).toBeGreaterThan(1);
      expect(opaquePixels(paint(d, 0.1))).toBeGreaterThan(0);
    }
  });

  it("renders text (curved, outlined, gradient, pill), shapes, stickers, overlays, drawing, masks, blend modes and frames", () => {
    const doc = createDoc(400, 400);
    doc.background = { kind: "gradient", from: "#5b3df5", to: "#ff4f8b", angle: 120 };
    doc.layers = [
      createTextLayer("Curved headline", 400, 400, { curve: 60, stroke: { width: 3, color: "#000" }, gradient: { from: "#fff", to: "#ff0" , angle: 90 }, pill: { color: "#fff", padding: 10, radius: 99 }, letterSpacing: 3, uppercase: true, underline: true, textShadow: { color: "#0008", blur: 6, x: 0, y: 2 } }),
      ...(["rect", "ellipse", "triangle", "star", "heart", "diamond", "hexagon", "line", "arrow"] as const).map((k) => createShapeLayer(k, 400, 400, { gradient: k === "star" ? { from: "#f00", to: "#00f", angle: 45 } : null })),
      createStickerLayer(STICKERS[0].svg, "s", 400, 400),
      ...(["leak-warm", "bokeh", "dust", "paper", "halftone", "scanlines", "glow", "grid-lines", "leak-cool", "leak-rose"] as const).map((k) => createOverlayLayer(k, 400, 400)),
    ];
    const draw = createDrawLayer(400, 400);
    draw.strokes = [{ mode: "brush", color: "#fff", size: 10, opacity: 1, pts: [[10, 10], [200, 200]] }, { mode: "eraser", color: "#000", size: 20, opacity: 1, pts: [[100, 100], [120, 120]] }, { mode: "highlighter", color: "#ff0", size: 20, opacity: 1, pts: [[50, 300], [300, 300]] }];
    const masked = createShapeLayer("rect", 400, 400, { mask: { shape: "heart", invert: true }, blend: "multiply", opacity: 0.5 });
    const clipped = createShapeLayer("ellipse", 400, 400, { clipToBelow: true, shadow: { color: "#000", blur: 8, x: 2, y: 2 } });
    doc.layers.push(draw, masked, clipped);
    for (const kind of ["solid", "rounded", "gradient", "pattern", "shadow", "polaroid", "film"] as Frame["kind"][]) {
      for (const pattern of ["stripes", "dots", "checks", "zigzag"] as const) {
        doc.frame = { ...defaultFrame(), kind, pattern };
        expect(opaquePixels(paint(doc, 0.5))).toBeGreaterThan(0);
      }
    }
    doc.background = { kind: "blur", amount: 40 };
    doc.layers.unshift(createImageLayer("sample:2", { w: 160, h: 120 }, { x: 0, y: 0, w: 400, h: 300 }));
    expect(opaquePixels(paint(doc, 0.5))).toBeGreaterThan(0);
  });

  it("keeps a transparent background transparent", () => {
    const doc = createDoc(50, 50);
    doc.background = { kind: "transparent" };
    expect(opaquePixels(paint(doc, 1))).toBe(0);
  });
});
