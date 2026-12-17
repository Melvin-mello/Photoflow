/**
 * Placeholder imagery. All sample photos come from a royalty-free placeholder
 * service behind this one constant, so you can point it at your own CDN.
 */
export const IMAGE_BASE = "https://picsum.photos";

export const img = (seed: string, w = 800, h = 600): string =>
  `${IMAGE_BASE}/seed/${encodeURIComponent(seed)}/${w}/${h}`;

export const avatar = (seed: string): string => img(`avatar-${seed}`, 96, 96);
