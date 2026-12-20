export const transitionMask = {
  source: "/cinematic/transition-mask.png",
  firstFrame: 276,
  lastFrame: 365,
  columns: 10,
  rows: 9,
  tileWidth: 144,
  tileHeight: 320,
} as const;

export function transitionTile(frame: number) {
  const m = transitionMask;
  const index = Math.round(frame) - m.firstFrame;

  if (index < 0 || index > m.lastFrame - m.firstFrame) {
    return null;
  }

  return {
    x: (index % m.columns) * m.tileWidth,
    y: Math.floor(index / m.columns) * m.tileHeight,
    width: m.tileWidth,
    height: m.tileHeight,
  };
}
