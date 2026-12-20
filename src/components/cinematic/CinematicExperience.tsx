import { useEffect, useRef } from "react";
import { cinematicConfig } from "./cinematicConfig";
import {
  createScrollController,
  type CinematicController,
} from "./scrollController";
import {
  createCinematicRenderer,
  type CinematicRenderer,
} from "./cinematicRenderer";
import { transitionMask } from "./transitionMask";
import {
  applySceneMaterials,
  clearSceneMaterials,
} from "./sceneMaterials";
import {
  createEnvironmentalTypography,
  type EnvironmentalTypography,
} from "./environmentalTypography";
import { createSpatialGlass } from "./spatialGlass";
import {
  chooseDeliveryMode,
  reportedDeviceMemory,
  supportsCinematicVideo,
} from "./deliveryPolicy";
import "./cinematic.css";
import "./spatialGlass.css";

interface DataConnection extends EventTarget {
  saveData?: boolean;
  effectiveType?: string;
}

export default function CinematicExperience() {
  const worldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const world = worldRef.current;
    const root = world?.closest("main")?.parentElement;

    if (!world || !root) return;

    try {
      return createSpatialGlass(root);
    } catch {
      // Optional depth must never block the homepage.
      return;
    }
  }, []);

  useEffect(() => {
    const world = worldRef.current;
    const canvas = canvasRef.current;
    const poster = posterRef.current;

    if (!world || !canvas || !poster) return;

    const main = world.closest("main");
    const root = main?.parentElement;

    if (!main || !root) return;

    const nav = navigator as Navigator & {
      connection?: DataConnection;
    };

    const connection = nav.connection;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const contrast = window.matchMedia(
      "(forced-colors: active)"
    );

    const transparency = window.matchMedia(
      "(prefers-reduced-transparency: reduce)"
    );

    let disposed = false;
    let generation = 0;
    let controller: CinematicController | null = null;
    let renderer: CinematicRenderer | null = null;
    let typography: EnvironmentalTypography | null = null;
    let typographyUnavailable = false;
    let video: HTMLVideoElement | null = null;
    let timer = 0;
    let mode = "";
    let materialFrame = -1;
    let cancelAtlas: (() => void) | null = null;

    function clearTimer() {
      if (timer) window.clearTimeout(timer);
      timer = 0;
    }

    function release() {
      typography?.destroy();
      typography = null;
      typographyUnavailable = false;
      generation++;
      clearTimer();

      cancelAtlas?.();
      cancelAtlas = null;

      if (controller) {
        controller.destroy();
      } else if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }

      controller = null;
      video = null;

      renderer?.destroy();
      renderer = null;

      canvas!.style.visibility = "hidden";
      poster!.style.visibility = "visible";

      world!.removeAttribute("data-live");
      materialFrame = -1;
    }

    function fallback(id: number) {
      if (disposed || generation !== id) return;

      release();
      mode = "static";

      if (poster!.naturalWidth > 0) {
        root!.setAttribute("data-lumora-film", "static");
        applySceneMaterials(root!, 0);
      } else {
        root!.removeAttribute("data-lumora-film");
        clearSceneMaterials(root!);
      }
    }

    function resize() {
      if (disposed || !renderer) return;

      try {
        renderer.resize();
        typography?.refresh();
        controller?.refresh();
      } catch {
        fallback(generation);
      }
    }

    function begin() {
      if (disposed) return;

      const highContrast =
        document.documentElement.classList.contains("contrast") ||
        contrast.matches;

      const saveData =
        connection?.saveData === true ||
        connection?.effectiveType === "slow-2g" ||
        connection?.effectiveType === "2g";

      const nextMode = chooseDeliveryMode({
        highContrast,
        reducedMotion: reduced.matches,
        reducedTransparency: transparency.matches,
        saveData,
        deviceMemory: reportedDeviceMemory(),
        videoSupported:
          highContrast ||
          reduced.matches ||
          transparency.matches ||
          saveData
            ? true
            : supportsCinematicVideo(),
      });

      if (transparency.matches) {
        root!.setAttribute("data-lc-solid", "");
      } else {
        root!.removeAttribute("data-lc-solid");
      }

      if (nextMode === mode) return;

      release();

      mode = nextMode;
      const id = generation;

      if (mode === "off") {
        root!.removeAttribute("data-lumora-film");
        clearSceneMaterials(root!);
        return;
      }

      if (!poster!.naturalWidth) {
        mode = "";
        return;
      }

      root!.setAttribute("data-lumora-film", "static");
      applySceneMaterials(root!, 0);

      if (mode === "static") return;

      const atlas = new Image();

      cancelAtlas = () => {
        atlas.onload = null;
        atlas.onerror = null;
        atlas.removeAttribute("src");
      };

      timer = window.setTimeout(
        () => fallback(id),
        25000
      );

      atlas.onerror = () => fallback(id);

      atlas.onload = () => {
        if (disposed || generation !== id) return;

        try {
          renderer = createCinematicRenderer(
            canvas!,
            atlas
          );

          video = document.createElement("video");

          video.muted = true;
          video.defaultMuted = true;
          video.playsInline = true;
          video.preload = "auto";
          video.autoplay = false;
          video.loop = false;

          video.setAttribute("muted", "");
          video.setAttribute("playsinline", "");
          video.setAttribute("aria-hidden", "true");

          const activeVideo = video;

          controller = createScrollController(
            activeVideo,
            {
              present(state) {
                if (
                  disposed ||
                  id !== generation ||
                  !renderer
                ) return;

                renderer.present(activeVideo, state);

            /*
             * Decorative annotations use only the
             * already-presented cinematic frame.
             */
            if (!typographyUnavailable) {
              try {
                if (
                  !typography &&
                  window.innerWidth >= 1024 &&
                  window.innerHeight >= 600 &&
                  !window.matchMedia(
                    "(pointer: coarse)"
                  ).matches &&
                  !window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                  ).matches &&
                  !root!.hasAttribute("data-lc-solid")
                ) {
                  typography = createEnvironmentalTypography(
                    world!,
                    root!,
                  );
                }

                typography?.present(
                  state.frame,
                  renderer.project,
                );
              } catch {
                typographyUnavailable = true;
                typography?.destroy();
                typography = null;
              }
            }

                clearTimer();

                if (materialFrame !== state.frame) {
                  applySceneMaterials(
                    root!,
                    state.progress
                  );
                  materialFrame = state.frame;
                }

                if (!world!.hasAttribute("data-live")) {
                  canvas!.style.visibility = "visible";
                  poster!.style.visibility = "hidden";

                  world!.setAttribute("data-live", "");
                  root!.setAttribute(
                    "data-lumora-film",
                    "motion"
                  );
                }
              },

              error() {
                fallback(id);
              },
            }
          );

          activeVideo.src = cinematicConfig.video;
          activeVideo.load();
          controller.refresh();
        } catch {
          fallback(id);
        }
      };

      atlas.src = transitionMask.source;
    }

    function posterFailed() {
      if (disposed) return;

      release();
      mode = "off";

      root!.removeAttribute("data-lumora-film");
      clearSceneMaterials(root!);
    }

    const themeObserver = new MutationObserver(begin);

    themeObserver.observe(
      document.documentElement,
      {
        attributes: true,
        attributeFilter: ["class"],
      }
    );

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(resize)
        : null;

    resizeObserver?.observe(world);

    const media = [
      reduced,
      contrast,
      transparency,
    ];

    for (const query of media) {
      query.addEventListener?.("change", begin);
    }

    connection?.addEventListener?.("change", begin);

    poster.addEventListener("load", begin);
    poster.addEventListener("error", posterFailed);

    window.addEventListener("resize", resize);
    window.addEventListener("pageshow", resize);
    window.addEventListener("orientationchange", resize);

    window.visualViewport?.addEventListener(
      "resize", resize
    );

    if (poster.complete) {
      if (poster.naturalWidth) begin();
      else posterFailed();
    }

    return () => {
      disposed = true;

      themeObserver.disconnect();
      resizeObserver?.disconnect();

      for (const query of media) {
        query.removeEventListener?.("change", begin);
      }

      connection?.removeEventListener?.("change", begin);

      poster.removeEventListener("load", begin);
      poster.removeEventListener("error", posterFailed);

      window.removeEventListener("resize", resize);
      window.removeEventListener("pageshow", resize);
      window.removeEventListener(
        "orientationchange", resize
      );

      window.visualViewport?.removeEventListener(
        "resize", resize
      );

      release();

      root.removeAttribute("data-lumora-film");
      root.removeAttribute("data-lc-solid");
      clearSceneMaterials(root);
    };
  }, []);

  return (
    <div
      ref={worldRef}
      className="lc-world"
      aria-hidden="true"
    >
      <img
        ref={posterRef}
        className="lc-opening"
        src={cinematicConfig.poster}
        alt=""
        loading="eager"
        fetchPriority="high"
        draggable={false}
      />
      <canvas
        ref={canvasRef}
        className="lc-canvas"
      />
      <div className="lc-atmosphere" />
    </div>
  );
}
