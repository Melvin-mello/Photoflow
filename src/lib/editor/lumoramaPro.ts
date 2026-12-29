import type { NumericAdjustmentKey } from "./types";

export type Grade = Partial<Record<NumericAdjustmentKey, number>>;

export const grades: Record<string, Grade> = {
  "Teal Cinema": {
    warmth: -16, tint: -8, contrast: 23,
    highlights: -20, shadows: -8, saturation: -10,
    vignette: 12, grain: 5,
  },
  "Golden Film": {
    warmth: 26, tint: 4, contrast: 13,
    highlights: -14, grain: 13, fade: 9,
  },
  "Nordic": {
    warmth: -19, saturation: -24, brightness: 8,
    contrast: 10, shadows: 14, clarity: 9,
  },
  "Rose Glow": {
    warmth: 8, tint: 18, brightness: 8,
    vibrance: 12, fade: 7, highlights: -15,
  },
  "Noir": {
    saturation: -100, contrast: 35, shadows: -22,
    highlights: 10, grain: 14, vignette: 24,
  },
  "Editorial": {
    saturation: -12, contrast: 18, clarity: 16,
    sharpness: 12, shadows: 8, highlights: -18,
  },
  "Desert": {
    warmth: 25, tint: 3, saturation: -9,
    contrast: 14, fade: 11, grain: 7,
  },
  "Emerald": {
    warmth: -7, tint: -18, contrast: 16,
    vibrance: 20, shadows: -10, vignette: 9,
  },
  "Soft Matte": {
    fade: 24, contrast: -8, shadows: 18,
    highlights: -18, saturation: -10,
  },
  "Cyber Night": {
    warmth: -25, tint: 20, contrast: 28,
    vibrance: 30, shadows: -15, vignette: 20,
  },
  "Clean White": {
    brightness: 11, shadows: 18, contrast: 8,
    highlights: -10, sharpness: 9, clarity: 8,
  },
  "Vintage Print": {
    warmth: 17, grain: 24, fade: 20,
    saturation: -21, highlights: -12,
  },
};

export function histogram(data: Uint8ClampedArray) {
  const red = new Uint32Array(256);
  const green = new Uint32Array(256);
  const blue = new Uint32Array(256);
  const light = new Uint32Array(256);

  let pixels = 0;
  let dark = 0;
  let bright = 0;

  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3]! < 128) continue;

    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;

    const luminance = Math.round(
      0.2126 * r + 0.7152 * g + 0.0722 * b
    );

    red[r] = red[r]! + 1;
    green[g] = green[g]! + 1;
    blue[b] = blue[b]! + 1;
    light[luminance] = light[luminance]! + 1;

    if (luminance <= 2) dark++;
    if (luminance >= 253) bright++;

    pixels++;
  }

  return {
    red, green, blue, light, pixels,
    dark: pixels ? dark * 100 / pixels : 0,
    bright: pixels ? bright * 100 / pixels : 0,
  };
}

export function histogramPath(
  bins: Uint32Array,
  peak: number,
) {
  const max = Math.max(1, peak);
  const points = ["M0 100"];

  for (let x = 0; x < 256; x++) {
    const y = 100 - 96 * Math.sqrt(
      Math.min(1, (bins[x] ?? 0) / max)
    );

    points.push(`L${x} ${y.toFixed(2)}`);
  }

  points.push("L255 100 Z");

  return points.join(" ");
}
