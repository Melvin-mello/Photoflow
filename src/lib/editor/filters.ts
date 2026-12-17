import { HSL_BANDS, type Adjustments, type FilterDef, type HslBand, type NumericAdjustmentKey, type RetouchState } from "./types";

/**
 * Pure CPU pixel pipeline (no DOM) so it can be unit-tested and reused for preview + export.
 * Order: tone → colour → HSL → mono/split-tone → fade → detail (sharpen/clarity)
 *        → retouch → vignette → grain.
 */
const clamp255 = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : v);
const BAND_CENTERS: Record<HslBand, number> = { red: 0, orange: 30, yellow: 60, green: 120, aqua: 180, blue: 240, purple: 275, magenta: 320 };

const NUMERIC_KEYS: NumericAdjustmentKey[] = [
  "brightness", "contrast", "saturation", "vibrance", "exposure", "highlights", "shadows", "warmth", "tint", "sharpness", "clarity",
  "grain", "vignette", "fade", "hue", "curveShadows", "curveMid", "curveHighlights",
];

/** Combine manual adjustments with a filter scaled by intensity (0..1). */
export function effectiveAdjustments(adj: Adjustments, filter: FilterDef | null, amount: number): Adjustments {
  const out: Adjustments = { ...adj, hsl: adj.hsl };
  if (!filter) return out;
  for (const k of NUMERIC_KEYS) {
    const add = (filter.adj[k] ?? 0) * amount;
    if (add !== 0) out[k] = out[k] + add;
  }
  return out;
}

export function isIdentity(adj: Adjustments, filter: FilterDef | null, retouch?: RetouchState): boolean {
  if (filter) return false;
  if (retouch && (retouch.skinSmooth > 0 || retouch.strokes.length > 0)) return false;
  for (const k of NUMERIC_KEYS) if (adj[k] !== 0) return false;
  return HSL_BANDS.every((b) => adj.hsl[b].h === 0 && adj.hsl[b].s === 0 && adj.hsl[b].l === 0);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = (((h % 360) + 360) % 360) / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hueToRgb(p, q, h + 1 / 3) * 255, hueToRgb(p, q, h) * 255, hueToRgb(p, q, h - 1 / 3) * 255];
}

/** Separable box blur (running sum). Returns a new buffer; alpha untouched. */
export function boxBlur(src: Uint8ClampedArray, w: number, h: number, r: number): Uint8ClampedArray {
  if (r < 1) return new Uint8ClampedArray(src);
  const tmp = new Uint8ClampedArray(src.length);
  const out = new Uint8ClampedArray(src);
  const win = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += src[(y * w + Math.min(w - 1, Math.max(0, x))) * 4 + c];
      for (let x = 0; x < w; x++) {
        tmp[(y * w + x) * 4 + c] = sum / win;
        sum += src[(y * w + Math.min(w - 1, x + r + 1)) * 4 + c] - src[(y * w + Math.max(0, x - r)) * 4 + c];
      }
    }
  }
  for (let x = 0; x < w; x++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += tmp[(Math.min(h - 1, Math.max(0, y)) * w + x) * 4 + c];
      for (let y = 0; y < h; y++) {
        out[(y * w + x) * 4 + c] = sum / win;
        sum += tmp[(Math.min(h - 1, y + r + 1) * w + x) * 4 + c] - tmp[(Math.max(0, y - r) * w + x) * 4 + c];
      }
    }
  }
  return out;
}

const bump = (l: number, c: number): number => Math.max(0, 1 - Math.abs(l - c) / 0.4);
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const hash = (x: number, y: number): number => {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

export function processPixels(data: Uint8ClampedArray, w: number, h: number, adj: Adjustments, filter: FilterDef | null, amount: number, retouch?: RetouchState): void {
  const a = effectiveAdjustments(adj, filter, amount);
  const expMul = Math.pow(2, a.exposure / 50);
  const bri = a.brightness * 1.2;
  const k = a.contrast * 2.2;
  const cf = (259 * (k + 255)) / (255 * (259 - k));
  const sat = 1 + a.saturation / 100;
  const hasHsl = a.hue !== 0 || HSL_BANDS.some((b) => a.hsl[b].h || a.hsl[b].s || a.hsl[b].l);
  const split = filter?.split;
  const splitAmt = split ? split.amount * amount : 0;
  const monoAmt = filter?.mono ? amount : 0;
  const fade = a.fade / 100;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] * expMul + bri;
    let g = data[i + 1] * expMul + bri;
    let b = data[i + 2] * expMul + bri;
    if (a.contrast !== 0) {
      r = cf * (r - 128) + 128;
      g = cf * (g - 128) + 128;
      b = cf * (b - 128) + 128;
    }
    let lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const lc = lum < 0 ? 0 : lum > 1 ? 1 : lum;
    if (a.shadows || a.highlights || a.curveShadows || a.curveMid || a.curveHighlights) {
      const d =
        (a.shadows / 100) * 60 * (1 - lc) * (1 - lc) +
        (a.highlights / 100) * 60 * lc * lc +
        a.curveShadows * 0.5 * bump(lc, 0.12) +
        a.curveMid * 0.5 * bump(lc, 0.5) +
        a.curveHighlights * 0.5 * bump(lc, 0.88);
      r += d; g += d; b += d;
    }
    if (a.warmth || a.tint) {
      r += a.warmth * 0.45 + a.tint * 0.18;
      b += -a.warmth * 0.45 + a.tint * 0.18;
      g += -a.tint * 0.35;
    }
    if (sat !== 1 || a.vibrance !== 0) {
      lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      let f = sat;
      if (a.vibrance !== 0) {
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const s0 = mx <= 0 ? 0 : (mx - mn) / mx;
        f *= 1 + (a.vibrance / 100) * (1 - Math.min(1, s0));
      }
      r = lum + (r - lum) * f;
      g = lum + (g - lum) * f;
      b = lum + (b - lum) * f;
    }
    if (hasHsl) {
      const [h0, s0, l0] = rgbToHsl(clamp255(r), clamp255(g), clamp255(b));
      let dh = a.hue, ds = 0, dl = 0, tw = 0;
      if (s0 > 0.02) {
        for (const band of HSL_BANDS) {
          let d = Math.abs(h0 - BAND_CENTERS[band]);
          if (d > 180) d = 360 - d;
          const wgt = Math.max(0, 1 - d / 50);
          if (wgt > 0) {
            const sh = a.hsl[band];
            dh += wgt * sh.h * 0.3; ds += wgt * sh.s / 100; dl += wgt * sh.l / 200; tw += wgt;
          }
        }
      }
      void tw;
      const [nr, ng, nb] = hslToRgb(h0 + dh, Math.max(0, Math.min(1, s0 * (1 + ds))), Math.max(0, Math.min(1, l0 + dl)));
      r = nr; g = ng; b = nb;
    }
    if (monoAmt > 0) {
      const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r += (gray - r) * monoAmt; g += (gray - g) * monoAmt; b += (gray - b) * monoAmt;
    }
    if (split && splitAmt > 0) {
      const t = Math.max(0, Math.min(1, (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255));
      r += (split.shadow[0] * (1 - t) + split.high[0] * t - 128) * splitAmt * 0.45;
      g += (split.shadow[1] * (1 - t) + split.high[1] * t - 128) * splitAmt * 0.45;
      b += (split.shadow[2] * (1 - t) + split.high[2] * t - 128) * splitAmt * 0.45;
    }
    if (fade > 0) {
      const lift = fade * 0.18 * 255;
      r = lift + r * (1 - fade * 0.18);
      g = lift + g * (1 - fade * 0.18);
      b = lift + b * (1 - fade * 0.18);
    }
    data[i] = clamp255(r);
    data[i + 1] = clamp255(g);
    data[i + 2] = clamp255(b);
  }

  if (a.sharpness > 0 || a.clarity !== 0) {
    const sharpA = a.sharpness / 100;
    const clarA = a.clarity / 100;
    const fine = a.sharpness > 0 ? boxBlur(data, w, h, 1) : null;
    const coarse = a.clarity !== 0 ? boxBlur(data, w, h, Math.max(3, Math.round(Math.max(w, h) / 120))) : null;
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const v = data[i + c];
        let o = v;
        if (fine) o += (v - fine[i + c]) * sharpA * 2.2;
        if (coarse) {
          const mid = 1 - Math.abs(v / 255 - 0.5) * 1.4;
          o += (v - coarse[i + c]) * clarA * 1.4 * Math.max(0, mid);
        }
        data[i + c] = clamp255(o);
      }
    }
  }

  if (retouch) applyRetouch(data, w, h, retouch);

  if (a.vignette !== 0 || a.grain > 0) {
    const vig = a.vignette / 100;
    const gr = a.grain / 100;
    const cx = w / 2, cy = h / 2;
    const maxD = Math.hypot(cx, cy);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let m = 1, add = 0;
        if (vig !== 0) {
          const t = smooth((Math.hypot(x - cx, y - cy) / maxD - 0.3) / 0.7);
          if (vig > 0) m = 1 - vig * 0.85 * t;
          else add = -vig * 200 * t;
        }
        let n = 0;
        if (gr > 0) {
          const L = data[i + 1] / 255;
          n = (hash(x, y) - 0.5) * gr * 70 * (1 - Math.abs(L - 0.5) * 0.8);
        }
        data[i] = clamp255(data[i] * m + add + n);
        data[i + 1] = clamp255(data[i + 1] * m + add + n);
        data[i + 2] = clamp255(data[i + 2] * m + add + n);
      }
    }
  }
}

function applyRetouch(data: Uint8ClampedArray, w: number, h: number, rt: RetouchState): void {
  if (rt.skinSmooth > 0) {
    const blur = boxBlur(boxBlur(data, w, h, Math.max(2, Math.round(w / 200))), w, h, Math.max(2, Math.round(w / 200)));
    const amt = (rt.skinSmooth / 100) * 0.85;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      if (cb > 77 && cb < 127 && cr > 133 && cr < 173 && r > 60) {
        data[i] = r + (blur[i] - r) * amt;
        data[i + 1] = g + (blur[i + 1] - g) * amt;
        data[i + 2] = b + (blur[i + 2] - b) * amt;
      }
    }
  }
  if (rt.strokes.length === 0) return;
  const needsBlur = rt.strokes.some((s) => s.tool === "blemish");
  const soft = needsBlur ? boxBlur(boxBlur(data, w, h, Math.max(3, Math.round(w / 90))), w, h, Math.max(3, Math.round(w / 90))) : null;
  for (const s of rt.strokes) {
    const rad = Math.max(2, s.size * w);
    for (const [nx, ny] of s.pts) {
      const px = nx * w, py = ny * h;
      const x0 = Math.max(0, Math.floor(px - rad)), x1 = Math.min(w - 1, Math.ceil(px + rad));
      const y0 = Math.max(0, Math.floor(py - rad)), y1 = Math.min(h - 1, Math.ceil(py + rad));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x - px, y - py) / rad;
          if (d > 1) continue;
          const f = smooth(1 - d);
          const i = (y * w + x) * 4;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          if (s.tool === "blemish" && soft) {
            data[i] = r + (soft[i] - r) * f; data[i + 1] = g + (soft[i + 1] - g) * f; data[i + 2] = b + (soft[i + 2] - b) * f;
          } else if (s.tool === "teeth") {
            const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            const yellow = Math.max(0, (r + g) / 2 - b) / 255;
            const sd = 1 - f * Math.min(0.8, 0.3 + yellow * 2);
            data[i] = clamp255(gray + (r - gray) * sd + 14 * f); data[i + 1] = clamp255(gray + (g - gray) * sd + 14 * f); data[i + 2] = clamp255(gray + (b - gray) * sd + 16 * f);
          } else if (s.tool === "eyes") {
            data[i] = clamp255(r * (1 + 0.14 * f) + 8 * f); data[i + 1] = clamp255(g * (1 + 0.14 * f) + 8 * f); data[i + 2] = clamp255(b * (1 + 0.14 * f) + 8 * f);
          } else if (s.tool === "redeye" && r > 70 && r > (g + b) * 0.75) {
            const t = Math.max(g, b);
            data[i] = r + (t * 0.8 - r) * f;
          }
        }
      }
    }
  }
}
