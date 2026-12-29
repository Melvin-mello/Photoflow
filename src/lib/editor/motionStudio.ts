export type TransitionKind = "cut" | "black" | "white";

export type MotionKind =
  | "none"
  | "fade"
  | "rise"
  | "drop"
  | "zoom"
  | "slide";

export interface MotionSettings {
  transition: TransitionKind;
  transitionDuration: number;
  motion: MotionKind;
  motionDuration: number;
  fadeIn: number;
  fadeOut: number;
}

export const initialMotion: MotionSettings = {
  transition: "cut",
  transitionDuration: 0.5,
  motion: "none",
  motionDuration: 0.45,
  fadeIn: 0,
  fadeOut: 0,
};

export function clampUnit(value: number): number {
  return Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : 0;
}

export function smooth(value: number): number {
  const x = clampUnit(value);
  return x * x * (3 - 2 * x);
}

export function transitionOpacity(
  localTime: number,
  duration: number,
  hasPrevious: boolean,
  hasNext: boolean,
  settings: MotionSettings,
): number {
  if (
    settings.transition === "cut" ||
    duration <= 0 ||
    settings.transitionDuration <= 0
  ) return 0;

  const half = Math.min(
    settings.transitionDuration / 2,
    duration / 2,
  );

  const start = hasPrevious
    ? 1 - smooth(localTime / half)
    : 0;

  const end = hasNext
    ? 1 - smooth((duration - localTime) / half)
    : 0;

  return clampUnit(Math.max(start, end));
}

export function textMotion(
  time: number,
  start: number,
  end: number,
  settings: MotionSettings,
) {
  const neutral = {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
  };

  if (time < start || time > end || end <= start) {
    return { ...neutral, opacity: 0 };
  }

  if (settings.motion === "none") return neutral;

  const span = Math.min(
    Math.max(0.01, settings.motionDuration),
    (end - start) / 2,
  );

  const entry = smooth((time - start) / span);
  const exit = smooth((end - time) / span);
  const visible = Math.min(entry, exit);
  const remaining = 1 - visible;

  return {
    opacity: visible,
    x: settings.motion === "slide"
      ? -1.6 * remaining
      : 0,
    y: settings.motion === "rise"
      ? 0.95 * remaining
      : settings.motion === "drop"
        ? -0.95 * remaining
        : 0,
    scale: settings.motion === "zoom"
      ? 0.68 + 0.32 * visible
      : 1,
  };
}

export function musicLevel(
  volume: number,
  time: number,
  total: number,
  settings: MotionSettings,
): number {
  if (total <= 0) return 0;

  const start = settings.fadeIn > 0
    ? smooth(time / settings.fadeIn)
    : 1;

  const end = settings.fadeOut > 0
    ? smooth((total - time) / settings.fadeOut)
    : 1;

  return clampUnit(volume / 100)
    * Math.min(start, end);
}

export function frameTarget(
  current: number,
  direction: number,
  fps: number,
  speed: number,
  start: number,
  end: number,
): number {
  const delta = Math.sign(direction)
    * Math.max(0.01, speed)
    / Math.max(1, fps);

  return Math.max(start, Math.min(end, current + delta));
}

export function waveformPeaks(
  channels: readonly Float32Array[],
  bars = 96,
): number[] {
  const count = Math.max(1, Math.min(512, Math.floor(bars)));
  const length = channels[0]?.length ?? 0;

  if (!length) return Array<number>(count).fill(0);

  const result: number[] = [];

  for (let i = 0; i < count; i++) {
    const from = Math.floor(i * length / count);
    const until = Math.max(
      from + 1,
      Math.floor((i + 1) * length / count),
    );

    let peak = 0;

    for (const channel of channels) {
      for (let j = from; j < until && j < channel.length; j++) {
        peak = Math.max(peak, Math.abs(channel[j] ?? 0));
      }
    }

    result.push(clampUnit(peak));
  }

  return result;
}

export function paintTransition(
  ctx: CanvasRenderingContext2D,
  opacity: number,
  kind: TransitionKind,
): void {
  if (kind === "cut" || opacity <= 0) return;

  ctx.save();
  ctx.filter = "none";
  ctx.globalAlpha = clampUnit(opacity);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = kind === "white" ? "#ffffff" : "#000000";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

export function beginTextMotion(
  ctx: CanvasRenderingContext2D,
  pose: ReturnType<typeof textMotion>,
  anchorY: number,
  fontSize: number,
): void {
  ctx.save();

  const center = ctx.canvas.width / 2;

  ctx.globalAlpha *= pose.opacity;
  ctx.translate(
    center + pose.x * fontSize,
    anchorY + pose.y * fontSize,
  );
  ctx.scale(pose.scale, pose.scale);
  ctx.translate(-center, -anchorY);
}
