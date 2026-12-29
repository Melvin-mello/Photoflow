export function previewGeometry(
  width: number,
  height: number,
  limit = 768,
) {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width <= 0 || height <= 0) {
    throw new Error("Invalid document dimensions");
  }

  const maxSide = Number.isFinite(limit)
    ? Math.max(64, Math.min(1024, Math.round(limit)))
    : 768;

  const scale = Math.min(1, maxSide / Math.max(width, height));

  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  };
}

export function previewSplit(value: number) {
  return Number.isFinite(value)
    ? Math.min(100, Math.max(0, value))
    : 50;
}
