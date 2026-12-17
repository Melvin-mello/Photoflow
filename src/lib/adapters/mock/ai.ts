import type { Adjustments } from "@/lib/editor/types";
import { loadImage } from "@/lib/editor/images";
import { SIZE_PRESETS } from "@/lib/editor/presets";
import type { AIAdapter } from "../types";
import { delay } from "./store";

/**
 * Mock AI adapter: everything runs locally with simple heuristics so the UI is fully
 * functional. Replace with calls to your ML service (or ONNX Runtime Web) as needed.
 */
async function sample(url: string, size = 64): Promise<ImageData> {
  const im = await loadImage(url);
  const c = document.createElement("canvas");
  const s = size / Math.max(im.naturalWidth, im.naturalHeight);
  c.width = Math.max(1, Math.round(im.naturalWidth * s));
  c.height = Math.max(1, Math.round(im.naturalHeight * s));
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("Canvas unavailable");
  g.drawImage(im, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}

function stats(d: ImageData) {
  const lum: number[] = [];
  let sat = 0;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.data.length; i += 4) {
    const R = d.data[i], G = d.data[i + 1], B = d.data[i + 2];
    lum.push(0.2126 * R + 0.7152 * G + 0.0722 * B);
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    sat += mx === 0 ? 0 : (mx - mn) / mx;
    r += R; g += G; b += B;
  }
  lum.sort((a, c) => a - c);
  const n = lum.length;
  return { mean: lum.reduce((a, c) => a + c, 0) / n / 255, p5: lum[Math.floor(n * 0.05)] / 255, p95: lum[Math.floor(n * 0.95)] / 255, sat: sat / n, r: r / n, g: g / n, b: b / n };
}

const clamp = (v: number, lo = -100, hi = 100) => Math.max(lo, Math.min(hi, Math.round(v)));

export const mockAI: AIAdapter = {
  async autoEnhance(url) {
    await delay(500);
    const s = stats(await sample(url));
    const out: Partial<Adjustments> = {
      exposure: clamp((0.5 - s.mean) * 60),
      contrast: clamp((0.8 - (s.p95 - s.p5)) * 45),
      shadows: clamp(s.p5 < 0.08 ? 30 : 10),
      highlights: clamp(s.p95 > 0.95 ? -30 : -8),
      vibrance: clamp(s.sat < 0.35 ? 30 : 12),
      clarity: 12,
      sharpness: 14,
      warmth: clamp((s.b - s.r) / 4),
    };
    return out;
  },
  async suggestFilter(url) {
    await delay(450);
    const s = stats(await sample(url));
    if (s.sat < 0.12) return { filterId: "noir", reason: "Low colour — a monochrome look will emphasise tone and texture." };
    if (s.mean < 0.35) return { filterId: "cinema-teal", reason: "A moody, dark scene suits a teal & orange cinematic grade." };
    if (s.r > s.b + 20) return { filterId: "golden-hour", reason: "Warm tones detected — golden hour will enrich them." };
    if (s.mean > 0.65) return { filterId: "soft-matte", reason: "Bright and airy: a soft matte look keeps highlights gentle." };
    return { filterId: "fresh-mint", reason: "Cool, balanced colours pair well with a fresh, clean grade." };
  },
  async generateCaption({ topic, tone, platform }) {
    await delay(600);
    const t = topic.trim() || "this moment";
    const openers: Record<string, string> = {
      playful: `Plot twist: ${t} just got better ✨`,
      professional: `Introducing ${t}.`,
      inspiring: `${t[0].toUpperCase()}${t.slice(1)} — because every small step counts.`,
      minimal: `${t}.`,
    };
    const base = t.toLowerCase().split(/\s+/).filter((w) => w.length > 3).slice(0, 3);
    const tags = [...base, platform.toLowerCase(), "creative", "design", "photooftheday", "inspo"].map((w) => `#${w.replace(/[^a-z0-9]/gi, "")}`);
    return { caption: `${openers[tone] ?? openers.minimal}\n\nSave this for later and tell us what you think 👇`, hashtags: Array.from(new Set(tags)) };
  },
  async suggestCrops(url) {
    await delay(500);
    const d = await sample(url, 48);
    let sx = 0, sy = 0, sw = 0;
    for (let y = 1; y < d.height - 1; y++) {
      for (let x = 1; x < d.width - 1; x++) {
        const i = (y * d.width + x) * 4;
        const j = (y * d.width + x + 1) * 4;
        const k = ((y + 1) * d.width + x) * 4;
        const w = Math.abs(d.data[i] - d.data[j]) + Math.abs(d.data[i] - d.data[k]);
        sx += x * w; sy += y * w; sw += w;
      }
    }
    const fx = sw ? sx / sw / d.width : 0.5;
    const fy = sw ? sy / sw / d.height : 0.5;
    return ["ig-post", "ig-story", "yt-thumb", "pin"].map((id) => {
      const p = SIZE_PRESETS.find((x) => x.id === id);
      return { presetId: id, focusX: fx, focusY: fy, note: `${p?.platform} ${p?.name}: centre on the subject at ${Math.round(fx * 100)}% / ${Math.round(fy * 100)}%.` };
    });
  },
  async removeBackground(url) {
    await delay(700);
    const im = await loadImage(url);
    const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) throw new Error("Canvas unavailable");
    g.drawImage(im, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h);
    // Average border colour = assumed background.
    let br = 0, bg = 0, bb = 0, n = 0;
    const add = (x: number, y: number) => { const i = (y * w + x) * 4; br += d.data[i]; bg += d.data[i + 1]; bb += d.data[i + 2]; n++; };
    for (let x = 0; x < w; x += 4) { add(x, 0); add(x, h - 1); }
    for (let y = 0; y < h; y += 4) { add(0, y); add(w - 1, y); }
    br /= n; bg /= n; bb /= n;
    const dist = (i: number) => Math.hypot(d.data[i] - br, d.data[i + 1] - bg, d.data[i + 2] - bb);
    const TH = 46;
    const seen = new Uint8Array(w * h);
    const stack: number[] = [];
    const push = (x: number, y: number) => { const p = y * w + x; if (!seen[p] && dist(p * 4) < TH) { seen[p] = 1; stack.push(p); } };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (stack.length) {
      const p = stack.pop() as number;
      const x = p % w, y = (p - x) / w;
      if (x > 0) push(x - 1, y);
      if (x < w - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < h - 1) push(x, y + 1);
    }
    for (let p = 0; p < seen.length; p++) if (seen[p]) d.data[p * 4 + 3] = 0;
    g.putImageData(d, 0, 0);
    // Feather the edge slightly by blurring the alpha channel only.
    const f = document.createElement("canvas");
    f.width = w; f.height = h;
    const fg = f.getContext("2d");
    if (!fg) throw new Error("Canvas unavailable");
    fg.filter = "blur(1.2px)";
    fg.drawImage(c, 0, 0);
    return f.toDataURL("image/png");
  },
  async upscale(url, factor) {
    await delay(900);
    const im = await loadImage(url);
    const c = document.createElement("canvas");
    c.width = im.naturalWidth * factor; c.height = im.naturalHeight * factor;
    const g = c.getContext("2d");
    if (!g) throw new Error("Canvas unavailable");
    g.imageSmoothingQuality = "high";
    g.filter = "contrast(1.04) saturate(1.03)";
    g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.92);
  },
  async denoise(url, strength) {
    await delay(700);
    const im = await loadImage(url);
    const c = document.createElement("canvas");
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    const g = c.getContext("2d");
    if (!g) throw new Error("Canvas unavailable");
    g.drawImage(im, 0, 0);
    g.globalAlpha = Math.min(0.85, strength / 100);
    g.filter = `blur(${0.6 + strength / 60}px)`;
    g.drawImage(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.92);
  },
  async slimFace(url, amount) {
    await delay(600);
    return { url, supported: false, note: `Demo mode: face slimming (${amount}%) needs a face-landmark model. Connect one in AIAdapter.slimFace.` };
  },
};
