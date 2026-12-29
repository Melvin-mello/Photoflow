import type { VideoClip } from "./types";

export function sourceRatio(clip: VideoClip | undefined): number {
  const w = clip?.sourceWidth ?? 0;
  const h = clip?.sourceHeight ?? 0;

  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return 16 / 9;
  }

  return w / h;
}

export function videoOutputSize(ratio: number, shortEdge: number) {
  const r = Number.isFinite(ratio) && ratio > 0
    ? ratio : 16 / 9;

  const edge = shortEdge === 1080 ? 1080 : 720;

  const even = (value: number) =>
    Math.max(2, Math.round(value / 2) * 2);

  let w = r >= 1 ? edge * r : edge;
  let h = r >= 1 ? edge : edge / r;

  const fit = Math.min(1, 3840 / Math.max(w, h));

  w = even(w * fit);
  h = even(h * fit);

  return { width: w, height: h };
}

export function recordingBitrate(
  width: number,
  height: number,
  fps: number,
  quality: "standard" | "high" | "maximum",
) {
  const factor = quality === "maximum"
    ? 0.25 : quality === "high" ? 0.16 : 0.1;

  return Math.min(
    30000000,
    Math.max(1500000, Math.round(width * height * fps * factor))
  );
}
