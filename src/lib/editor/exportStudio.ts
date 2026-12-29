export interface ExportStatus {
  phase: "preparing" | "rendering" | "finishing";
  percent: number;
  current: number;
  total: number;
  clip: number;
  clips: number;
}

export function exportStatus(
  phase: ExportStatus["phase"],
  current: number,
  total: number,
  clip: number,
  clips: number,
): ExportStatus {
  const length = Number.isFinite(total)
    ? Math.max(0, total)
    : 0;

  const position = Number.isFinite(current)
    ? Math.max(0, Math.min(length, current))
    : 0;

  return {
    phase,
    current: position,
    total: length,
    clip: Math.max(0, Math.min(clips, clip)),
    clips,
    percent: phase === "finishing"
      ? 99
      : length > 0
        ? Math.min(99, Math.floor(position / length * 100))
        : 0,
  };
}

export function exportTime(seconds: number): string {
  const safe = Number.isFinite(seconds)
    ? Math.max(0, Math.floor(seconds))
    : 0;

  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;

  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export function checkExport(signal: AbortSignal): void {
  if (signal.aborted) {
    throw signal.reason ?? new Error("Export cancelled.");
  }
}

export function guardedExport<T>(
  task: Promise<T>,
  signal: AbortSignal,
  timeout: number,
  label: string,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;

    const timer = setTimeout(() => {
      finish(false, new Error(`${label} timed out.`));
    }, timeout);

    function cleanup() {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    }

    function finish(ok: boolean, result: unknown) {
      if (settled) return;

      settled = true;
      cleanup();

      if (ok) resolve(result as T);
      else reject(result);
    }

    function abort() {
      finish(
        false,
        signal.reason ?? new Error("Export cancelled."),
      );
    }

    signal.addEventListener("abort", abort, { once: true });

    task.then(
      value => finish(true, value),
      error => finish(false, error),
    );

    if (signal.aborted) abort();
  });
}

export function waitForMedia(
  media: HTMLMediaElement,
  event: "loadeddata" | "seeked",
  signal: AbortSignal,
  timeout = 20000,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false;

    const timer = window.setTimeout(() => {
      finish(new Error("Media preparation timed out."));
    }, timeout);

    function finish(error?: unknown) {
      if (settled) return;

      settled = true;
      window.clearTimeout(timer);

      media.removeEventListener(event, ready);
      media.removeEventListener("error", failed);
      signal.removeEventListener("abort", aborted);

      if (error !== undefined) reject(error);
      else resolve();
    }

    function ready() {
      finish();
    }

    function failed() {
      finish(new Error("A media file could not be decoded."));
    }

    function aborted() {
      finish(signal.reason ?? new Error("Export cancelled."));
    }

    media.addEventListener(event, ready);
    media.addEventListener("error", failed);
    signal.addEventListener("abort", aborted, { once: true });

    if (signal.aborted) aborted();
    else if (media.error) failed();
    else if (event === "loadeddata" && media.readyState >= 2) {
      ready();
    } else if (event === "seeked" && !media.seeking) {
      ready();
    }
  });
}

export function releaseMedia(
  media: HTMLMediaElement | null,
): void {
  if (!media) return;

  try {
    media.pause();
    media.removeAttribute("src");
    media.load();
  } catch {
    // Cleanup must not prevent release of other resources.
  }
}

export function stopTracks(
  stream: MediaStream | null,
): void {
  if (!stream) return;

  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // Continue releasing remaining tracks.
    }
  }
}
