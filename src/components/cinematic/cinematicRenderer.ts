import { cinematicConfig, clamp01 } from "./cinematicConfig";
import { transitionMask, transitionTile } from "./transitionMask";
import type { CinematicFrame } from "./scrollController";

export interface Projection {
  x: number;
  y: number;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
}

export interface CinematicRenderer {
  resize: () => void;
  poster: (image: HTMLImageElement) => void;
  present: (
    video: HTMLVideoElement,
    state: CinematicFrame,
  ) => void;
  project: (x: number, y: number) => {
    x: number;
    y: number;
  } | null;
  destroy: () => void;
}

const sourceWidth = 862;
const sourceHeight = 1920;

export const framing = {
  opening: {
    x: 6, y: 652, width: 848, height: 624,
  },
  portrait: {
    x: 6, y: 212, width: 848, height: 1496,
  },
  transitionStart: 290,
  transitionEnd: 351,
  maxPixels: 2200000,
  mobileMaxPixels: 1150000,
  extensionWidth: 12,
  extensionHeight: 8,
} as const;

export function smoothStep(value: number): number {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
}

function blend(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function sceneCrop(frame: number) {
  const a = framing.opening;
  const b = framing.portrait;

  const t = smoothStep(
    (frame - framing.transitionStart) /
    (framing.transitionEnd - framing.transitionStart)
  );

  return {
    x: blend(a.x, b.x, t),
    y: blend(a.y, b.y, t),
    width: blend(a.width, b.width, t),
    height: blend(a.height, b.height, t),
  };
}

export function sceneFocus(frame: number, aspect: number) {
  const portrait = smoothStep((frame - 290) / 61);
  const camera = smoothStep((frame - 600) / 65);
  const landscape = smoothStep((aspect - 0.75) / 0.9);

  const openingX = 0.5;
  const portraitX = 0.5;
  const portraitY = blend(0.5, 0.46, landscape);
  const cameraY = blend(0.5, 0.455, landscape);

  return {
    x: blend(openingX, portraitX, portrait),
    y: blend(
      blend(0.5, portraitY, portrait),
      cameraY,
      camera
    ),
  };
}

export function calculateProjection(
  frame: number,
  width: number,
  height: number,
): Projection {
  const crop = sceneCrop(frame);
  const focus = sceneFocus(frame, width / height);

  const scale = Math.max(
    width / crop.width,
    height / crop.height
  );

  const w = crop.width * scale;
  const h = crop.height * scale;

  return {
    x: (width - w) * focus.x - crop.x * scale,
    y: (height - h) * focus.y - crop.y * scale,
    width: sourceWidth * scale,
    height: sourceHeight * scale,
    sourceWidth,
    sourceHeight,
  };
}

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function contextOf(
  canvas: HTMLCanvasElement,
  alpha = true,
) {
  const ctx = canvas.getContext("2d", { alpha });

  if (!ctx) {
    throw new Error("Canvas compositor unavailable");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

function prepareMasks(atlas: HTMLImageElement) {
  const m = transitionMask;

  if (
    atlas.naturalWidth !== m.columns * m.tileWidth ||
    atlas.naturalHeight !== m.rows * m.tileHeight
  ) {
    throw new Error("Invalid transition mask atlas");
  }

  const source = canvasOf(
    atlas.naturalWidth,
    atlas.naturalHeight
  );

  const ctx = source.getContext("2d", {
    willReadFrequently: true,
  });

  if (!ctx) {
    throw new Error("Mask canvas unavailable");
  }

  ctx.drawImage(atlas, 0, 0);

  const tiles = new Map<number, HTMLCanvasElement>();

  for (
    let frame = m.firstFrame;
    frame <= m.lastFrame;
    frame++
  ) {
    const tile = transitionTile(frame);
    if (!tile) continue;

    const pixels = ctx.getImageData(
      tile.x, tile.y, tile.width, tile.height
    );

    const data = pixels.data;

    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i];
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = alpha;
    }

    const canvas = canvasOf(tile.width, tile.height);

    contextOf(canvas).putImageData(pixels, 0, 0);

    tiles.set(frame, canvas);
  }

  source.width = 0;
  source.height = 0;

  return tiles;
}

export function createCinematicRenderer(
  canvas: HTMLCanvasElement,
  atlas: HTMLImageElement,
): CinematicRenderer {
  const output = contextOf(canvas, false);

  const stage = canvasOf(1, 1);
  const scene = contextOf(stage, false);

  const foreground = canvasOf(1, 1);
  const layer = contextOf(foreground);

  const field = canvasOf(
    framing.extensionWidth,
    framing.extensionHeight
  );

  const environment = contextOf(field, false);
  const masks = prepareMasks(atlas);

  let alive = true;
  let projection: Projection | null = null;
  let viewWidth = 1;
  let viewHeight = 1;
  let width = 1;
  let height = 1;

  function resize() {
    if (!alive) return;

    const rect = canvas.getBoundingClientRect();

    viewWidth = Math.max(
      1,
      rect.width || window.innerWidth
    );

    viewHeight = Math.max(
      1,
      rect.height || window.innerHeight
    );

    const mobile =
      viewWidth <= cinematicConfig.mobileBreakpoint;

    const ceiling = mobile
      ? cinematicConfig.mobilePixelRatio
      : cinematicConfig.maxPixelRatio;

    const budget = mobile
      ? framing.mobileMaxPixels
      : framing.maxPixels;

    const ratio = Math.min(
      window.devicePixelRatio || 1,
      ceiling,
      Math.sqrt(budget / (viewWidth * viewHeight))
    );

    const nextWidth = Math.max(
      1,
      Math.round(viewWidth * ratio)
    );

    const nextHeight = Math.max(
      1,
      Math.round(viewHeight * ratio)
    );

    if (
      nextWidth === width &&
      nextHeight === height &&
      canvas.width === width &&
      canvas.height === height
    ) return;

    width = nextWidth;
    height = nextHeight;

    stage.width = width;
    stage.height = height;

    foreground.width = width;
    foreground.height = height;

    scene.imageSmoothingEnabled = true;
    scene.imageSmoothingQuality = "high";

    layer.imageSmoothingEnabled = true;
    layer.imageSmoothingQuality = "high";
  }

  function commit() {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    output.globalCompositeOperation = "copy";
    output.drawImage(stage, 0, 0);
    output.globalCompositeOperation = "source-over";
  }

  function poster(image: HTMLImageElement) {
    if (!alive || !image.naturalWidth) return;

    const scale = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight
    );

    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;

    scene.drawImage(
      image,
      (width - w) / 2,
      (height - h) / 2,
      w,
      h
    );

    commit();
  }

  function drawEnvironment(video: HTMLVideoElement) {
    const w = field.width;
    const h = field.height;

    environment.imageSmoothingEnabled = true;
    environment.imageSmoothingQuality = "high";

    environment.drawImage(
      video,
      105, 862, 652, 196,
      0, 0, w, h
    );

    scene.fillStyle = "#1a1830";
    scene.fillRect(0, 0, width, height);

    scene.save();
    scene.globalAlpha = 0.87;
    scene.imageSmoothingEnabled = true;
    scene.imageSmoothingQuality = "high";

    scene.drawImage(
      field,
      -width * 0.18,
      -height * 0.18,
      width * 1.36,
      height * 1.36
    );

    scene.restore();
  }

  function present(
    video: HTMLVideoElement,
    state: CinematicFrame,
  ) {
    if (!alive) return;

    if (
      video.readyState < 2 ||
      video.seeking ||
      !video.videoWidth ||
      !video.videoHeight
    ) return;

    if (
      video.videoWidth !== sourceWidth ||
      video.videoHeight !== sourceHeight
    ) {
      throw new Error(
        "Video dimensions do not match framing profile"
      );
    }

    const frame = state.frame;

    const p = calculateProjection(
      frame, width, height
    );

    const mask = masks.get(frame);

    if (mask) {
      drawEnvironment(video);

      layer.clearRect(0, 0, width, height);

      layer.globalCompositeOperation = "source-over";

      layer.drawImage(
        video,
        p.x, p.y, p.width, p.height
      );

      layer.globalCompositeOperation = "destination-in";

      layer.drawImage(
        mask,
        p.x, p.y, p.width, p.height
      );

      layer.globalCompositeOperation = "source-over";

      scene.drawImage(foreground, 0, 0);
    } else {
      scene.drawImage(
        video,
        p.x, p.y, p.width, p.height
      );
    }

    projection = p;
    commit();
  }

  resize();

  return {
    resize,
    poster,
    present,

    project(x: number, y: number) {
      if (!alive || !projection) return null;

      return {
        x: (
          projection.x + x * projection.width
        ) * viewWidth / width,

        y: (
          projection.y + y * projection.height
        ) * viewHeight / height,
      };
    },

    destroy() {
      if (!alive) return;

      alive = false;
      projection = null;

      for (const tile of masks.values()) {
        tile.width = 0;
        tile.height = 0;
      }

      masks.clear();

      for (const buffer of [
        stage,
        foreground,
        field,
        canvas,
      ]) {
        buffer.width = 0;
        buffer.height = 0;
      }
    },
  };
}
