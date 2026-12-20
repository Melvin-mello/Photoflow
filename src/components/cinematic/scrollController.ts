import {
  cinematicConfig,
  clamp01,
  timelineFrame,
} from "./cinematicConfig";

export interface CinematicFrame {
  frame: number;
  seconds: number;
  progress: number;
  requestedProgress: number;
}

export interface CinematicCallbacks {
  present: (state: CinematicFrame) => void;
  progress?: (progress: number) => void;
  error?: (reason: string) => void;
}

export interface CinematicController {
  refresh: () => void;
  destroy: () => void;
  diagnostics: () => {
    target: number;
    presented: number;
    seeks: number;
    frames: number;
    pending: boolean;
  };
}

export function createScrollController(
  video: HTMLVideoElement,
  callbacks: CinematicCallbacks,
): CinematicController {
  const fps = cinematicConfig.fps;
  let alive = true;
  let failed = false;
  let raf = 0;
  let watchdog = 0;
  let distance = 1;
  let measure = true;
  let pending = false;
  let target = -1;
  let presented = -1;
  let requested = 0;
  let seeks = 0;
  let frames = 0;
  let lastProgress = -1;
  let redraw = false;

  video.autoplay = false;
  video.loop = false;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.pause();

  function clearWatchdog() {
    if (watchdog) window.clearTimeout(watchdog);
    watchdog = 0;
  }

  function fail(reason: string) {
    if (!alive || failed) return;
    failed = true;
    pending = false;
    clearWatchdog();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    callbacks.error?.(reason);
  }

  function schedule() {
    if (!alive || failed || document.hidden || raf) return;
    raf = requestAnimationFrame(update);
  }

  function refresh() {
    measure = true;
    redraw = true;
    schedule();
  }

  function timeout() {
    watchdog = 0;
    if (!alive || failed || document.hidden) return;

    if (!video.seeking && video.readyState >= 2) {
      pending = false;
      schedule();
      return;
    }

    fail("Video seeking timed out");
  }

  function armWatchdog() {
    clearWatchdog();
    watchdog = window.setTimeout(
      timeout,
      cinematicConfig.seekTimeoutMs,
    );
  }

  function showFrame(frame: number) {
    if (frame === presented && !redraw) return;
    if (video.readyState < 2 || video.seeking) return;

    const last = timelineFrame(1, video.duration);
    const first = timelineFrame(0, video.duration);

    try {
      callbacks.present({
        frame,
        seconds: frame / fps,
        progress: clamp01(
          (frame - first) / Math.max(1, last - first)
        ),
        requestedProgress: requested,
      });
      presented = frame;
      redraw = false;
      frames++;
    } catch (error) {
      fail(String(error));
    }
  }

  function update() {
    raf = 0;
    if (!alive || failed || document.hidden) return;

    if (measure) {
      const root =
        document.scrollingElement ?? document.documentElement;
      distance = Math.max(
        1,
        root.scrollHeight - root.clientHeight,
      );
      measure = false;
    }

    requested = clamp01(window.scrollY / distance);

    if (requested !== lastProgress) {
      lastProgress = requested;
      callbacks.progress?.(requested);
    }

    if (
      !Number.isFinite(video.duration) ||
      video.duration <= 0 ||
      video.readyState < 1
    ) return;

    target = timelineFrame(requested, video.duration);

    if (pending || video.seeking) return;

    const current = Math.round(video.currentTime * fps);

    if (video.readyState >= 2) {
      showFrame(current);
    }

    if (failed || current === target) return;

    pending = true;
    seeks++;
    armWatchdog();

    try {
      video.currentTime = target / fps;
    } catch (error) {
      pending = false;
      clearWatchdog();
      fail(String(error));
    }
  }

  function settled() {
    if (!alive || failed || video.seeking) return;
    pending = false;
    clearWatchdog();
    schedule();
  }

  function ready() {
    if (!video.seeking) settled();
  }

  function onError() {
    fail(
      video.error?.message ||
      "Cinematic video unavailable"
    );
  }

  function visibility() {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clearWatchdog();
      video.pause();
      return;
    }

    if (video.seeking) {
      pending = true;
      armWatchdog();
    } else {
      pending = false;
    }

    refresh();
  }

  const observer =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(refresh)
      : null;

  observer?.observe(document.documentElement);
  if (document.body) observer?.observe(document.body);

  window.addEventListener(
    "scroll", schedule, { passive: true }
  );
  window.addEventListener("resize", refresh);
  window.addEventListener("orientationchange", refresh);
  window.addEventListener("pageshow", refresh);

  document.addEventListener(
    "visibilitychange", visibility
  );

  video.addEventListener("loadedmetadata", refresh);
  video.addEventListener("durationchange", refresh);
  video.addEventListener("loadeddata", ready);
  video.addEventListener("canplay", ready);
  video.addEventListener("seeked", settled);
  video.addEventListener("error", onError);

  refresh();

  return {
    refresh,

    diagnostics() {
      return {
        target,
        presented,
        seeks,
        frames,
        pending,
      };
    },

    destroy() {
      if (!alive) return;
      alive = false;

      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clearWatchdog();
      observer?.disconnect();

      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", refresh);
      window.removeEventListener(
        "orientationchange", refresh
      );
      window.removeEventListener("pageshow", refresh);

      document.removeEventListener(
        "visibilitychange", visibility
      );

      video.removeEventListener(
        "loadedmetadata", refresh
      );
      video.removeEventListener(
        "durationchange", refresh
      );
      video.removeEventListener("loadeddata", ready);
      video.removeEventListener("canplay", ready);
      video.removeEventListener("seeked", settled);
      video.removeEventListener("error", onError);

      video.pause();
      video.removeAttribute("src");
      video.load();
    },
  };
}
