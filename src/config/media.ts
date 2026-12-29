// Stock photos from picsum.photos. Avatars stay empty.
export const avatar = (_name: string): string => "";

export const IMAGE_BASE = "https://picsum.photos";
export const img = (seed: string, w = 800, h = 600): string =>
  `${IMAGE_BASE}/seed/${encodeURIComponent(seed)}/${w}/${h}`;
