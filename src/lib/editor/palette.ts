import { loadImage } from "./images";

export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(f, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgbToHex = (r: number, g: number, b: number): string => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;

export function luminance([r, g, b]: [number, number, number]): number {
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** WCAG contrast ratio between two colours. */
export function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export const readableOn = (hex: string): string => (contrastRatio(hexToRgb(hex), [255, 255, 255]) >= contrastRatio(hexToRgb(hex), [20, 18, 31]) ? "#ffffff" : "#14121f");

const cache = new Map<string, string[]>();

/** Median-cut palette extraction from an image source. */
export async function extractPalette(src: string, n = 5): Promise<string[]> {
  const hit = cache.get(src + n);
  if (hit) return hit;
  const im = await loadImage(src);
  const c = document.createElement("canvas");
  const s = 64 / Math.max(im.naturalWidth, im.naturalHeight);
  c.width = Math.max(1, Math.round(im.naturalWidth * s));
  c.height = Math.max(1, Math.round(im.naturalHeight * s));
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return [];
  g.drawImage(im, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let px: [number, number, number][] = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) px.push([d[i], d[i + 1], d[i + 2]]);
  return (cache.set(src + n, medianCut(px, n)), cache.get(src + n) ?? []);
  function medianCut(all: [number, number, number][], count: number): string[] {
    let boxes: [number, number, number][][] = [all];
    while (boxes.length < count) {
      boxes.sort((a, b) => b.length - a.length);
      const box = boxes.shift();
      if (!box || box.length < 2) break;
      const range = [0, 1, 2].map((ch) => Math.max(...box.map((p) => p[ch])) - Math.min(...box.map((p) => p[ch])));
      const ch = range.indexOf(Math.max(...range));
      box.sort((a, b) => a[ch] - b[ch]);
      const mid = box.length >> 1;
      boxes.push(box.slice(0, mid), box.slice(mid));
    }
    px = [];
    return boxes.filter((b) => b.length).map((b) => rgbToHex(b.reduce((a, p) => a + p[0], 0) / b.length, b.reduce((a, p) => a + p[1], 0) / b.length, b.reduce((a, p) => a + p[2], 0) / b.length));
  }
}
