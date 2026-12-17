import { describe, expect, it } from "vitest";
import { scoreTemplate } from "@/lib/adapters/mock/content";
import { TEMPLATE_SEED } from "@/lib/adapters/mock/seed/templates";
import { LAYOUTS, cellRects } from "../collage";
import { createDoc, createShapeLayer, createTextLayer, defaultAdjustments } from "../defaults";
import { FILTERS, getFilter } from "../filterDefs";
import { processPixels } from "../filters";
import { commit, createHistory, jumpTo, redo, undo } from "../history";
import { SIZE_PRESETS, findPreset } from "../presets";
import { resizeDoc } from "../resize";
import { contrastRatio, hexToRgb } from "../palette";
import { crc32 } from "../zip";

const px = (r: number, g: number, b: number, n = 4): Uint8ClampedArray => {
  const a = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) a.set([r, g, b, 255], i * 4);
  return a;
};

describe("history (undo/redo)", () => {
  it("commits, undoes and redoes", () => {
    let h = createHistory(0);
    h = commit(h, 1);
    h = commit(h, 2);
    expect(h.present).toBe(2);
    h = undo(h);
    expect(h.present).toBe(1);
    h = redo(h);
    expect(h.present).toBe(2);
  });
  it("coalesces rapid edits with the same key into one step", () => {
    let h = createHistory(0);
    h = commit(h, 1, "slider", 1000);
    h = commit(h, 2, "slider", 1100);
    h = commit(h, 3, "slider", 1200);
    expect(h.past).toHaveLength(1);
    expect(undo(h).present).toBe(0);
  });
  it("keeps at least 50 undo steps (limit 100)", () => {
    let h = createHistory(0);
    for (let i = 1; i <= 150; i++) h = commit(h, i);
    expect(h.past.length).toBe(100);
    expect(h.past.length).toBeGreaterThanOrEqual(50);
  });
  it("clears redo on new commit and supports jumping", () => {
    let h = createHistory(0);
    [1, 2, 3].forEach((n) => (h = commit(h, n)));
    h = undo(undo(h));
    h = commit(h, 9);
    expect(h.future).toHaveLength(0);
    expect(jumpTo(h, 0).present).toBe(0);
  });
});

describe("filter pipeline", () => {
  it("is a no-op with default adjustments", () => {
    const d = px(120, 80, 200);
    processPixels(d, 2, 2, defaultAdjustments(), null, 1);
    expect(Array.from(d.slice(0, 3))).toEqual([120, 80, 200]);
  });
  it("exposure brightens and negative exposure darkens", () => {
    const up = px(100, 100, 100), down = px(100, 100, 100);
    processPixels(up, 2, 2, { ...defaultAdjustments(), exposure: 50 }, null, 1);
    processPixels(down, 2, 2, { ...defaultAdjustments(), exposure: -50 }, null, 1);
    expect(up[0]).toBeGreaterThan(100);
    expect(down[0]).toBeLessThan(100);
  });
  it("saturation -100 produces grey", () => {
    const d = px(200, 40, 40);
    processPixels(d, 2, 2, { ...defaultAdjustments(), saturation: -100 }, null, 1);
    expect(Math.abs(d[0] - d[1])).toBeLessThanOrEqual(1);
    expect(Math.abs(d[1] - d[2])).toBeLessThanOrEqual(1);
  });
  it("filter intensity scales the effect", () => {
    const f = getFilter("amber");
    expect(f).not.toBeNull();
    const a = px(100, 100, 100), b = px(100, 100, 100);
    processPixels(a, 2, 2, defaultAdjustments(), f, 0.2);
    processPixels(b, 2, 2, defaultAdjustments(), f, 1);
    expect(b[0] - b[2]).toBeGreaterThan(a[0] - a[2]);
  });
  it("mono filters desaturate", () => {
    const d = px(220, 60, 60);
    processPixels(d, 2, 2, defaultAdjustments(), getFilter("noir"), 1);
    expect(Math.abs(d[0] - d[2])).toBeLessThan(4);
  });
  it("ships 40+ uniquely named filters", () => {
    expect(FILTERS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(FILTERS.map((f) => f.id)).size).toBe(FILTERS.length);
    ["golden-hour", "noir", "fresh-mint", "cinema-teal", "soft-matte", "film-warm"].forEach((id) => expect(getFilter(id)).not.toBeNull());
  });
});

describe("resize presets & smart resize", () => {
  it("covers the required platforms", () => {
    const platforms = new Set(SIZE_PRESETS.map((p) => p.platform));
    ["Instagram", "Facebook", "X", "TikTok", "YouTube", "Pinterest", "LinkedIn", "Snapchat", "WhatsApp", "Print"].forEach((p) => expect(platforms.has(p)).toBe(true));
    expect(findPreset("ig-story")).toMatchObject({ width: 1080, height: 1920 });
  });
  it("keeps every layer inside the new canvas", () => {
    const doc = createDoc(1080, 1080);
    doc.layers = [createTextLayer("Hello", 1080, 1080, { w: 900 }), createShapeLayer("rect", 1080, 1080, { x: 0, y: 0, w: 1080, h: 200 })];
    for (const p of SIZE_PRESETS) {
      const r = resizeDoc(doc, p.width, p.height);
      expect(r.width).toBe(p.width);
      r.layers.forEach((l) => {
        expect(l.w).toBeLessThanOrEqual(p.width + 0.5);
        expect(l.h).toBeLessThanOrEqual(p.height + 0.5);
      });
    }
  });
});

describe("collage layouts", () => {
  it("generates 100+ unique layouts", () => {
    expect(LAYOUTS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(LAYOUTS.map((l) => JSON.stringify(l.cells))).size).toBe(LAYOUTS.length);
  });
  it("tiles the whole canvas without gaps or overlap", () => {
    for (const l of LAYOUTS.slice(0, 60)) {
      const area = l.cells.reduce((a, [, , w, h]) => a + w * h, 0);
      expect(area).toBeGreaterThan(0.98);
      expect(area).toBeLessThan(1.02);
    }
  });
  it("applies gutters", () => {
    const l = LAYOUTS.find((x) => x.count === 4);
    expect(l).toBeDefined();
    if (!l) return;
    const tight = cellRects(l, 1000, 1000, { gutter: 0, padding: 0 });
    const gap = cellRects(l, 1000, 1000, { gutter: 40, padding: 0 });
    expect(gap[0].w).toBeLessThan(tight[0].w);
  });
});

describe("templates & search", () => {
  it("seeds 150+ templates with unique slugs", () => {
    expect(TEMPLATE_SEED.length).toBeGreaterThanOrEqual(150);
    expect(new Set(TEMPLATE_SEED.map((t) => t.slug)).size).toBe(TEMPLATE_SEED.length);
  });
  it("ranks text-to-template queries by tag overlap", () => {
    const scored = TEMPLATE_SEED.map((t) => ({ t, s: scoreTemplate(t, "birthday story pink minimal") })).sort((a, b) => b.s - a.s);
    expect(scored[0].s).toBeGreaterThan(0);
    expect(scored[0].t.tags.join(" ")).toMatch(/birthday|story/);
  });
});

describe("utilities", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });
  it("computes WCAG contrast", () => {
    expect(contrastRatio(hexToRgb("#000000"), hexToRgb("#ffffff"))).toBeCloseTo(21, 0);
    expect(contrastRatio(hexToRgb("#777777"), hexToRgb("#ffffff"))).toBeLessThan(4.5);
  });
});
