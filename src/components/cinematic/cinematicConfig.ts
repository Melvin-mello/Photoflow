export const cinematicConfig = {
  video: "/cinematic/master-scroll.mp4",
  poster: "/cinematic/opening.webp",
  fps: 60,
  startFrame: 0,
  endFrame: null as number | null,
  seekTimeoutMs: 5000,
  mobileBreakpoint: 768,
  maxPixelRatio: 1.5,
  mobilePixelRatio: 1.25,
  effects: {
    cardTilt: 2.4,
    pointerDepth: 0.012,
    glassBlur: 12,
    mobileBlur: 7,
  },
} as const;

export function clamp01(value: number): number {
  return Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : 0;
}

export function frameRange(duration: number) {
  const fps = cinematicConfig.fps;
  const count = Math.max(1, Math.round(duration * fps));
  const last = count - 1;
  const start = Math.min(
    last, Math.max(0, cinematicConfig.startFrame)
  );
  const end = Math.max(
    start,
    Math.min(last, cinematicConfig.endFrame ?? last)
  );
  return { start, end, fps };
}

export function timelineFrame(
  progress: number,
  duration: number,
): number {
  const { start, end } = frameRange(duration);
  return start + Math.round(
    clamp01(progress) * (end - start)
  );
}
