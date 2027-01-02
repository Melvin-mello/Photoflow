import "./videoPreviewStudio.css";
import { ExportProgress } from "./ExportProgress";
import {
  exportStatus,
  checkExport,
  guardedExport,
  waitForMedia,
  releaseMedia,
  stopTracks,
  type ExportStatus,
} from "@/lib/editor/exportStudio";
import { MotionStudio, MotionPreview } from "./MotionStudio";
import {
  initialMotion,
  transitionOpacity,
  textMotion,
  paintTransition,
  beginTextMotion,
  musicLevel,
  frameTarget,
} from "@/lib/editor/motionStudio";
import {
  sourceRatio, videoOutputSize, recordingBitrate,
} from "@/lib/editor/videoOutput";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Music, Pause, Play, Plus, Scissors, Trash2, Type } from "lucide-react";
import { FILTERS, getFilter } from "@/lib/editor/filterDefs";
import type { FilterDef, VideoClip, VideoState, VideoText } from "@/lib/editor/types";
import { downloadBlob } from "@/lib/editor/zip";
import { finalizeVideo } from "@/lib/editor/finalizeVideo";
import { Button } from "@/components/ui/button";
import { Input, MiniSelect, Slider } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { Chip, ColorField, Section, btn, pickFiles } from "./panels/ui";
import { cn } from "@/utils/cn";

const uid = () => Math.random().toString(36).slice(2, 9);
const CROPS: Record<VideoState["crop"], { label: string; ratio: number }> = { original: { label: "Original", ratio: 16 / 9 }, "1:1": { label: "1:1", ratio: 1 }, "9:16": { label: "9:16", ratio: 9 / 16 }, "16:9": { label: "16:9", ratio: 16 / 9 } };

export function cssFilter(f: FilterDef | null): string {
  if (!f) return "none";
  const a = f.adj;
  const parts = [`brightness(${1 + ((a.exposure ?? 0) + (a.brightness ?? 0)) / 200})`, `contrast(${1 + (a.contrast ?? 0) / 150})`, `saturate(${1 + (a.saturation ?? 0) / 100 + (a.vibrance ?? 0) / 200})`];
  if (a.hue) parts.push(`hue-rotate(${a.hue}deg)`);
  if ((a.warmth ?? 0) > 0) parts.push(`sepia(${Math.min(0.6, (a.warmth ?? 0) / 100)})`);
  if (f.mono) parts.push("grayscale(1)");
  return parts.join(" ");
}

const dur = (c: VideoClip) => Math.max(0.1, (c.trimEnd - c.trimStart) / c.speed);

/** Video mode: trim, split, speed, crop, filter, timed text and music; exports WebM via MediaRecorder (swap for ffmpeg.wasm to get MP4). */
export function VideoMode() {
  const { toast } = useToast();
  const [v, setV] = useState<VideoState>({ clips: [], texts: [], filterId: null, music: null, crop: "original" });
  const [sel, setSel] = useState(0);

  const [previewStatus, setPreviewStatus] = useState<{
    clipId: string;
    phase: "loading" | "ready" | "error";
    message: string;
  }>({
    clipId: "",
    phase: "loading",
    message: "",
  });

  const [previewAttempt, setPreviewAttempt] = useState(0);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [motionSettings, setMotionSettings] = useState(initialMotion);
  const [motionClock, setMotionClock] = useState<number | null>(null);

  const [timelineZoom, setTimelineZoom] = useState(28);
  const [outputEdge, setOutputEdge] = useState(720);
  const [outputFps, setOutputFps] = useState(30);
  const [outputQuality, setOutputQuality] =
    useState<"standard" | "high" | "maximum">("high");
  const vid = useRef<HTMLVideoElement>(null);
  const aud = useRef<HTMLAudioElement>(null);
  const clip = v.clips[sel];
  const total = v.clips.reduce((a, c) => a + dur(c), 0);
  const offset = v.clips.slice(0, sel).reduce((a, c) => a + dur(c), 0);
  const filter = useMemo(() => cssFilter(getFilter(v.filterId)), [v.filterId]);

  const upd = (patch: Partial<VideoClip>) => setV((s) => ({ ...s, clips: s.clips.map((c, i) => (i === sel ? { ...c, ...patch } : c)) }));

  const addClips = async () => {
    const files = await pickFiles("video/mp4,video/webm,video/quicktime", true);
    for (const f of files) {
      if (f.size > 300 * 1024 * 1024) { toast(`${f.name} is larger than 300 MB`, "error"); continue; }
      const url = URL.createObjectURL(f);
      const meta = await new Promise<{
        duration: number;
        width: number;
        height: number;
      } | null>((resolve) => {
        const el = document.createElement("video");
        let finished = false;

        const finish = (value: {
          duration: number;
          width: number;
          height: number;
        } | null) => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          el.onloadedmetadata = null;
          el.onerror = null;
          el.removeAttribute("src");
          el.load();
          resolve(value);
        };

        const timer = window.setTimeout(() => finish(null), 15000);

        el.preload = "metadata";
        el.onloadedmetadata = () => {
          const duration = el.duration;
          const width = el.videoWidth;
          const height = el.videoHeight;

          if (!Number.isFinite(duration) || duration <= 0 ||
              width <= 0 || height <= 0) {
            finish(null);
            return;
          }

          finish({ duration, width, height });
        };
        el.onerror = () => finish(null);
        el.src = url;
      });
      if (!meta) {
        URL.revokeObjectURL(url);
        toast(`Unable to read ${f.name}. Try another video.`, "error");
        continue;
      }
      const d = meta.duration;
      setV((s) => ({ ...s, clips: [...s.clips, { id: uid(), name: f.name.replace(/[<>]/g, ""), url, duration: d, sourceWidth: meta.width, sourceHeight: meta.height, trimStart: 0, trimEnd: d, speed: 1 }] }));
    }
  };

  useEffect(() => {
    const el = vid.current;
    if (!el || !clip) return;

    const activeId = clip.id;
    let cancelled = false;
    let prepared = false;
    let timer: number | undefined;

    function active() {
      return !cancelled && vid.current === el;
    }

    function ready() {
      if (!active() || !el) return;
      if (el.readyState < 2 || el.videoWidth <= 0 ||
          el.videoHeight <= 0) return;

      window.clearTimeout(timer);

      setPreviewStatus({
        clipId: activeId,
        phase: "ready",
        message: "",
      });
    }

    function failed() {
      if (!active() || !el) return;

      window.clearTimeout(timer);

      const code = el.error?.code;

      const message =
        code === 3
          ? "This video could not be decoded. Try an MP4 with H.264 video."
          : code === 4
          ? "This video format or codec is not supported by your browser."
          : code === 2
          ? "The video could not be read. Import the file again."
          : "The video preview could not be loaded. Retry or import another clip.";

      el.pause();
      aud.current?.pause();
      setPlaying(false);

      setPreviewStatus({
        clipId: activeId,
        phase: "error",
        message,
      });
    }

    function prepare() {
      if (!active() || !el || prepared) return;
      prepared = true;

      try {
        el.playbackRate = clip.speed;

        const target = Math.max(0, clip.trimStart);

        if (Math.abs(el.currentTime - target) > 0.001) {
          el.currentTime = target;
        }

        setTime(offset);
        ready();

        if (playing) {
          void el.play().catch(() => {
            if (!active()) return;
            setPlaying(false);
            aud.current?.pause();

            if (el.error) failed();
          });
        }
      } catch {
        failed();
      }
    }

    setPreviewStatus({
      clipId: activeId,
      phase: "loading",
      message: "",
    });

    el.addEventListener("loadedmetadata", prepare);
    el.addEventListener("loadeddata", ready);
    el.addEventListener("canplay", ready);
    el.addEventListener("seeked", ready);
    el.addEventListener("playing", ready);
    el.addEventListener("error", failed);

    timer = window.setTimeout(() => {
      if (!active()) return;

      if (el.readyState >= 2 && el.videoWidth > 0) {
        ready();
        return;
      }

      setPreviewStatus({
        clipId: activeId,
        phase: "error",
        message: "Video loading is taking too long. Retry or press Play.",
      });
    }, 20000);

    if (el.error) {
      failed();
    } else if (el.readyState >= 1) {
      prepare();
    } else if (el.networkState === 0) {
      el.load();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);

      el.removeEventListener("loadedmetadata", prepare);
      el.removeEventListener("loadeddata", ready);
      el.removeEventListener("canplay", ready);
      el.removeEventListener("seeked", ready);
      el.removeEventListener("playing", ready);
      el.removeEventListener("error", failed);
    };
  }, [clip?.id, clip?.url, previewAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = vid.current;
    if (el && clip) el.playbackRate = clip.speed;
  }, [clip?.speed, clip?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (aud.current) aud.current.volume = (v.music?.volume ?? 80) / 100; }, [v.music?.volume]);

  const toggle = () => {
    if (exportController.current) return;
    const el = vid.current;
    if (!el || !clip) return;
    if (playing) { el.pause(); aud.current?.pause(); setPlaying(false); } else { if (el.currentTime >= clip.trimEnd || el.currentTime < clip.trimStart) el.currentTime = clip.trimStart; el.playbackRate = clip.speed; void el.play(); void aud.current?.play(); setPlaying(true); }
  };
  const onTime = () => {
    const el = vid.current;
    if (!el || !clip) return;
    setTime(offset + (el.currentTime - clip.trimStart) / clip.speed);
    if (el.currentTime >= clip.trimEnd) { if (sel < v.clips.length - 1) setSel(sel + 1); else { el.pause(); aud.current?.pause(); setPlaying(false); } }
  };
  const studioSeek = (requested: number) => {
    const el = vid.current;
    if (!clip || !el || exporting || !Number.isFinite(requested)) return;

    const target = Math.min(
      Math.max(clip.trimStart, requested),
      Math.max(clip.trimStart, clip.trimEnd - 0.001)
    );

    el.pause();
    aud.current?.pause();
    setPlaying(false);

    try {
      el.currentTime = target;
      const position = offset + (target - clip.trimStart) / clip.speed;
      setTime(position);

      const audio = aud.current;
      if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Math.max(0, Math.min(position, audio.duration));
      }
    } catch {
      toast("Wait for the video to finish loading.", "info");
    }
  };

  const studioMove = (direction: number) => {
    if (!clip || exporting || playing) return;
    const target = sel + direction;
    if (target < 0 || target >= v.clips.length) return;

    const clips = [...v.clips];
    const moved = clips.splice(sel, 1)[0];
    if (!moved) return;

    clips.splice(target, 0, moved);
    setV({ ...v, clips });
    setSel(target);

    const start = clips.slice(0, target).reduce(
      (sum, item) => sum + (item.trimEnd - item.trimStart) / item.speed,
      0
    );
    setTime(start);
    if (vid.current) vid.current.currentTime = moved.trimStart;
  };

  const studioDuplicate = () => {
    if (!clip || exporting || playing) return;
    const clips = [...v.clips];

    clips.splice(sel + 1, 0, {
      ...clip,
      id: uid(),
      name: `${clip.name} copy`,
    });

    setV({ ...v, clips });
  };

  const split = () => {
    const el = vid.current;
    if (!el || !clip || el.currentTime <= clip.trimStart + 0.2 || el.currentTime >= clip.trimEnd - 0.2) return toast("Move the playhead inside the clip to split", "info");
    const t = el.currentTime;
    setV((s) => ({ ...s, clips: s.clips.flatMap((c, i) => (i === sel ? [{ ...c, trimEnd: t }, { ...c, id: uid(), trimStart: t }] : [c])) }));
  };
  const addText = () => setV((s) => ({ ...s, texts: [...s.texts, { id: uid(), text: "Your caption", start: 0, end: Math.max(2, Math.min(5, total)), color: "#ffffff", size: 48, y: 80 } as VideoText] }));


  useEffect(() => {
    if (!playing || exporting || !clip) {
      setMotionClock(null);
      return;
    }

    let raf = 0;
    let previous = -100;

    const tick = (now: number) => {
      const media = vid.current;

      if (media && now - previous >= 30) {
        const local = Math.max(
          0,
          Math.min(
            clip.trimEnd - clip.trimStart,
            media.currentTime - clip.trimStart,
          ),
        ) / clip.speed;

        const current = offset + local;

        setMotionClock(current);

        const music = aud.current;

        if (music && v.music) {
          music.volume = musicLevel(
            v.music.volume,
            current,
            total,
            motionSettings,
          );
        }

        previous = now;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(raf);
  }, [
    playing,
    exporting,
    clip,
    offset,
    total,
    motionSettings,
    v.music,
  ]);

  useEffect(() => {
    const music = aud.current;

    if (!music || !v.music || exporting) return;

    music.volume = musicLevel(
      v.music.volume,
      time,
      total,
      motionSettings,
    );
  }, [v.music, time, total, motionSettings, exporting]);

  const motionTime = playing && motionClock !== null
    ? motionClock
    : time;

  const stepOutputFrame = (direction: number) => {
    const media = vid.current;

    if (!media || !clip || exporting || playing) return;

    const target = frameTarget(
      media.currentTime,
      direction,
      outputFps,
      clip.speed,
      clip.trimStart,
      clip.trimEnd,
    );

    media.currentTime = target;

    setTime(
      offset + (target - clip.trimStart) / clip.speed,
    );
  };


  const exportController = useRef<AbortController | null>(null);

  const [exportProgress, setExportProgress] =
    useState<ExportStatus | null>(null);

  useEffect(() => {
    return () => {
      exportController.current?.abort(
        new DOMException("Editor closed.", "AbortError"),
      );
      exportController.current = null;
    };
  }, []);

  const cancelExport = () => {
    exportController.current?.abort(
      new DOMException("Export cancelled.", "AbortError"),
    );
  };

  const exportVideo = async () => {
    if (
      v.clips.length === 0 ||
      exporting ||
      exportController.current
    ) return;

    if (
      !Number.isFinite(total) ||
      total <= 0 ||
      v.clips.some(item =>
        !Number.isFinite(item.speed) ||
        item.speed <= 0 ||
        !Number.isFinite(item.trimStart) ||
        !Number.isFinite(item.trimEnd) ||
        item.trimEnd <= item.trimStart
      )
    ) {
      toast("Check your clip durations before exporting.", "error");
      return;
    }

    const controller = new AbortController();
    const signal = controller.signal;

    exportController.current = controller;

    vid.current?.pause();
    aud.current?.pause();

    setPlaying(false);
    setExporting(true);

    setExportProgress(exportStatus(
      "preparing",
      0,
      total,
      1,
      v.clips.length,
    ));

    let recording: MediaRecorder | null = null;
    let captured: MediaStream | null = null;
    let audioOutput: MediaStream | null = null;
    let audioContext: AudioContext | null = null;
    let exportVideoElement: HTMLVideoElement | null = null;
    let exportMusic: HTMLAudioElement | null = null;
    let animationFrame = 0;

    const fail = (message: string) => {
      if (!signal.aborted) {
        controller.abort(new Error(message));
      }
    };

    const visibility = () => {
      if (document.hidden) {
        fail("Export stopped because the tab became hidden. Keep it visible and try again.");
      }
    };

    document.addEventListener("visibilitychange", visibility);

    try {
      if (
        typeof MediaRecorder === "undefined" ||
        typeof AudioContext === "undefined"
      ) {
        throw new Error(
          "Video recording with audio is unavailable in this browser.",
        );
      }

      if (document.hidden) {
        throw new Error("Keep the editor visible during export.");
      }

      const supportedType = [
          "video/mp4;codecs=avc1.64002A,mp4a.40.2",
          "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
          "video/mp4;codecs=avc1,mp4a.40.2",
          "video/webm;codecs=vp8,opus",
          "video/webm;codecs=vp9,opus",
          "video/webm",
        ].find(type => MediaRecorder.isTypeSupported(type));

      if (!supportedType) {
        throw new Error("Video recording is unavailable in this browser.");
      }

      const ratio = v.crop === "original"
        ? sourceRatio(v.clips[0])
        : CROPS[v.crop].ratio;

      const { width: W, height: H } =
        videoOutputSize(ratio, outputEdge);

      const c = document.createElement("canvas");

      c.width = W - (W % 2);
      c.height = H - (H % 2);

      const g = c.getContext("2d");

      if (!g || typeof c.captureStream !== "function") {
        throw new Error("Canvas video recording is unavailable.");
      }

      const ctx = new AudioContext();
      audioContext = ctx;

      await guardedExport(
        ctx.resume(),
        signal,
        10000,
        "Audio initialization",
      );

      if (ctx.state !== "running") {
        throw new Error("The browser could not start the audio engine.");
      }

      checkExport(signal);

      const dest = ctx.createMediaStreamDestination();

      audioOutput = dest.stream;

      const el = document.createElement("video");

      exportVideoElement = el;

      el.playsInline = true;
      el.preload = "auto";
      el.muted = false;
      el.volume = 1;

      const originalSource = ctx.createMediaElementSource(el);

      originalSource.connect(dest);

      const musicGain = ctx.createGain();

      musicGain.gain.value = 0;
      musicGain.connect(dest);

      let music: HTMLAudioElement | null = null;

      if (v.music) {
        music = document.createElement("audio");
        exportMusic = music;

        music.preload = "auto";
        music.loop = true;
        music.volume = 1;
        music.src = v.music.url;

        const musicSource = ctx.createMediaElementSource(music);

        musicSource.connect(musicGain);

        music.load();

        await waitForMedia(music, "loadeddata", signal);

        musicGain.gain.value = musicLevel(
          v.music.volume,
          0,
          total,
          motionSettings,
        );
      }

      checkExport(signal);

      const stream = c.captureStream(outputFps);

      captured = stream;

      const audioTracks = dest.stream.getAudioTracks();

      if (
        stream.getVideoTracks().length === 0 ||
        audioTracks.length === 0
      ) {
        throw new Error("The browser could not prepare recording tracks.");
      }

      for (const track of audioTracks) {
        stream.addTrack(track);
      }

      const rec = new MediaRecorder(stream, {
        mimeType: supportedType,
        videoBitsPerSecond: recordingBitrate(
          W,
          H,
          outputFps,
          outputQuality,
        ),
      });

      recording = rec;

      const chunks: Blob[] = [];

      let finishing = false;

      const done = new Promise<Blob>(resolve => {
        rec.ondataavailable = event => {
          if (event.data.size && !signal.aborted) {
            chunks.push(event.data);
          }
        };

        rec.onstop = () => {
          if (!finishing && !signal.aborted) {
            fail("The browser stopped the recording unexpectedly.");
          }

          resolve(new Blob(chunks, {
            type: rec.mimeType || "video/webm",
          }));
        };

        rec.onerror = () => {
          fail("The video recorder encountered an error.");
        };
      });

      let gt = 0;
      let lastProgress = -1;

      for (const [index, cl] of v.clips.entries()) {
        checkExport(signal);

        setExportProgress(exportStatus(
          "preparing",
          gt,
          total,
          index + 1,
          v.clips.length,
        ));

        el.pause();
        el.src = cl.url;
        el.load();

        await waitForMedia(el, "loadeddata", signal);

        checkExport(signal);

        if (!el.videoWidth || !el.videoHeight) {
          throw new Error(`Clip ${index + 1} has no decodable video.`);
        }

        el.playbackRate = cl.speed;

        if (Math.abs(el.currentTime - cl.trimStart) > 0.0001) {
          el.currentTime = cl.trimStart;
          await waitForMedia(el, "seeked", signal);
        }

        if (el.readyState < 2) {
          await waitForMedia(el, "loadeddata", signal);
        }

        checkExport(signal);

        const length = dur(cl);

        const drawFrame = () => {
          const local = Math.max(
            0,
            Math.min(
              length,
              (el.currentTime - cl.trimStart) / cl.speed,
            ),
          );

          const t = Math.min(total, gt + local);

          const scale = Math.max(
            c.width / el.videoWidth,
            c.height / el.videoHeight,
          );

          g.save();

          try {
            g.filter = "none";
            g.fillStyle = "#000";
            g.fillRect(0, 0, c.width, c.height);
            g.filter = filter;

            g.drawImage(
              el,
              (c.width - el.videoWidth * scale) / 2,
              (c.height - el.videoHeight * scale) / 2,
              el.videoWidth * scale,
              el.videoHeight * scale,
            );
          } finally {
            g.restore();
          }

          paintTransition(
            g,
            transitionOpacity(
              local,
              length,
              index > 0,
              index < v.clips.length - 1,
              motionSettings,
            ),
            motionSettings.transition,
          );

          if (v.music) {
            musicGain.gain.setValueAtTime(
              musicLevel(
                v.music.volume,
                t,
                total,
                motionSettings,
              ),
              ctx.currentTime,
            );
          }

          for (const x of v.texts) {
            if (t < x.start || t > x.end) continue;

            const pose = textMotion(
              t,
              x.start,
              x.end,
              motionSettings,
            );

            const fontSize = x.size * (c.width / 640);

            beginTextMotion(
              g,
              pose,
              c.height * x.y / 100,
              fontSize,
            );

            try {
              g.font = `700 ${fontSize}px Inter, sans-serif`;
              g.textAlign = "center";
              g.fillStyle = x.color;
              g.shadowColor = "#0008";
              g.shadowBlur = 8;

              g.fillText(
                x.text,
                c.width / 2,
                (x.y / 100) * c.height,
              );
            } finally {
              g.restore();
            }
          }

          const now = performance.now();

          if (now - lastProgress >= 120 || lastProgress < 0) {
            lastProgress = now;

            setExportProgress(exportStatus(
              "rendering",
              t,
              total,
              index + 1,
              v.clips.length,
            ));
          }
        };

        drawFrame();

        if (music && Number.isFinite(music.duration) && music.duration > 0) {
          const musicTime = gt % music.duration;

          if (Math.abs(music.currentTime - musicTime) > 0.04) {
            music.currentTime = musicTime;

            await waitForMedia(music, "seeked", signal);
          }
        }

        checkExport(signal);

        if (index === 0) {
          rec.start(250);
        } else {
          if (rec.state !== "paused") {
            throw new Error("The recording could not resume.");
          }

          rec.resume();
        }

        await guardedExport(
          Promise.all([
            el.play(),
            ...(music ? [music.play()] : []),
          ]),
          signal,
          15000,
          "Media playback",
        );

        checkExport(signal);

        await new Promise<void>((resolve, reject) => {
          let finished = false;
          let lastTime = el.currentTime;
          let lastMovement = performance.now();

          const watchdog = window.setInterval(() => {
            if (performance.now() - lastMovement > 15000) {
              finish(new Error(
                `Clip ${index + 1} stopped responding.`,
              ));
            }
          }, 1000);

          function finish(error?: unknown) {
            if (finished) return;

            finished = true;

            window.clearInterval(watchdog);
            cancelAnimationFrame(animationFrame);

            signal.removeEventListener("abort", abort);
            el.removeEventListener("error", mediaError);

            if (error !== undefined) reject(error);
            else resolve();
          }

          function abort() {
            finish(signal.reason ?? new Error("Export cancelled."));
          }

          function mediaError() {
            finish(new Error(`Clip ${index + 1} failed to play.`));
          }

          const draw = () => {
            if (finished) return;

            try {
              checkExport(signal);

              if (music?.error) {
                throw new Error("The music track failed during export.");
              }

              if (ctx.state !== "running") {
                throw new Error("Audio recording was interrupted.");
              }

              if (Math.abs(el.currentTime - lastTime) > 0.0001) {
                lastTime = el.currentTime;
                lastMovement = performance.now();
              }

              drawFrame();

              if (el.currentTime >= cl.trimEnd || el.ended) {
                el.pause();
                music?.pause();

                if (index < v.clips.length - 1) {
                  rec.pause();
                }

                finish();
                return;
              }

              animationFrame = requestAnimationFrame(draw);
            } catch (error) {
              finish(error);
            }
          };

          signal.addEventListener("abort", abort, { once: true });
          el.addEventListener("error", mediaError);

          draw();
        });

        checkExport(signal);

        gt += length;
      }

      checkExport(signal);

      setExportProgress(exportStatus(
        "finishing",
        total,
        total,
        v.clips.length,
        v.clips.length,
      ));

      finishing = true;

      rec.stop();

      const blob = await guardedExport(
        done,
        signal,
        30000,
        "Video finalization",
      );

      checkExport(signal);

      if (!blob.size) {
        throw new Error("The recording produced an empty video.");
      }

      const finished = await guardedExport(finalizeVideo(blob), signal, 120000, "Video packaging");
        checkExport(signal);
        downloadBlob(finished.blob, `lumorama-video.${finished.ext}`);

      toast(finished.indexed ? `Your video is ready (${finished.ext.toUpperCase()}).` : "Video saved, but skipping may not work in some players.");
    } catch (error) {
      if (exportController.current === controller) {
        const reason = signal.aborted ? signal.reason : error;

        if (
          reason instanceof DOMException &&
          reason.name === "AbortError"
        ) {
          toast("Export cancelled. Your edits are preserved.");
        } else {
          toast(
            reason instanceof Error
              ? reason.message
              : "Video export failed.",
            "error",
          );
        }
      }
    } finally {
      document.removeEventListener("visibilitychange", visibility);

      cancelAnimationFrame(animationFrame);

      if (recording) {
        recording.ondataavailable = null;
        recording.onerror = null;
        recording.onstop = null;

        if (recording.state !== "inactive") {
          try {
            recording.stop();
          } catch {
            // Continue cleanup.
          }
        }
      }

      releaseMedia(exportVideoElement);
      releaseMedia(exportMusic);

      stopTracks(captured);
      stopTracks(audioOutput);

      if (audioContext && audioContext.state !== "closed") {
        void audioContext.close().catch(() => undefined);
      }

      if (exportController.current === controller) {
        exportController.current = null;
        setExporting(false);
        setExportProgress(null);
      }
    }
  };


  const ratio = v.crop === "original"
    ? sourceRatio(v.clips[0])
    : CROPS[v.crop].ratio;

  const outputDimensions = videoOutputSize(ratio, outputEdge);
  return (
    <div className="lmvp-workspace flex h-full min-h-0 flex-col md:flex-row">
      <div className="lmvp-main flex min-h-0 flex-1 flex-col bg-surface-2">
        <div className="lmvp-stage flex min-h-0 flex-1 items-center justify-center p-4">
          {clip ? (
            <div
              className="lmvp-frame relative overflow-hidden rounded-2xl bg-black shadow-lift"
              style={{
                aspectRatio: String(ratio),
                width: `min(100cqw, ${100 * ratio}cqh)`,
              }}
            >
              <video
                key={`${clip.id}:${previewAttempt}`}
                ref={vid}
                src={clip.url}
                className="lmvp-video h-full w-full object-cover"
                style={{ filter }}
                preload="auto"
                playsInline
                onTimeUpdate={onTime}
                aria-label={`Preview of ${clip.name}`}
              />
              <MotionPreview
                texts={v.texts}
                time={motionTime}
                localTime={motionTime - offset}
                duration={(clip.trimEnd - clip.trimStart) / clip.speed}
                previous={sel > 0}
                next={sel < v.clips.length - 1}
                settings={motionSettings}
              />
              {(previewStatus.clipId !== clip.id ||
                previewStatus.phase !== "ready") && (
                <div
                  className="lmvp-feedback"
                  role={
                    previewStatus.clipId === clip.id &&
                    previewStatus.phase === "error"
                      ? "alert"
                      : "status"
                  }
                >
                  {previewStatus.clipId === clip.id &&
                    previewStatus.phase === "error" ? (
                    <div className="lmvp-feedback-card">
                      <strong>Video preview unavailable</strong>
                      <span>{previewStatus.message}</span>
                      <button
                        type="button"
                        disabled={exporting}
                        onClick={() => {
                          vid.current?.pause();
                          aud.current?.pause();
                          setPlaying(false);
                          setPreviewStatus({
                            clipId: clip.id,
                            phase: "loading",
                            message: "",
                          });
                          setPreviewAttempt(value => value + 1);
                        }}
                      >
                        Retry preview
                      </button>
                    </div>
                  ) : (
                    <div className="lmvp-loading">
                      <span aria-hidden="true" />
                      Loading video…
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : <div className="text-center"><p className="mb-3 text-muted">Import clips to start editing.</p><Button onClick={() => void addClips()} icon={<Plus className="h-4 w-4" />}>Import video clips</Button></div>}
        </div>
        <div
          className="lmvp-controls border-t border-line bg-surface p-3"
          role="region"
          aria-label="Video playback and timeline controls"
          tabIndex={0}
        >
          <div className="mb-2 flex flex-wrap items-center gap-2"><button type="button" aria-label={playing ? "Pause" : "Play"} className={btn} onClick={toggle} disabled={!clip}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button><button type="button" className={btn} onClick={split} disabled={!clip}><Scissors className="h-4 w-4" aria-hidden />Split</button><button type="button" className={btn} onClick={() => void addClips()}><Plus className="h-4 w-4" aria-hidden />Clips</button><button type="button" className={cn(btn, "!text-danger")} disabled={!clip} onClick={() => { setV((s) => ({ ...s, clips: s.clips.filter((_, i) => i !== sel) })); setSel(0); }}><Trash2 className="h-4 w-4" aria-hidden />Remove</button><span className="ml-auto text-xs tabular-nums text-muted">{time.toFixed(1)}s / {total.toFixed(1)}s</span></div>
          {clip && (
            <div className="lmm-frame-tools">
              <button
                type="button"
                disabled={playing || exporting}
                onClick={() => stepOutputFrame(-1)}
                aria-label="Move back one output frame"
              >
                −1 frame
              </button>
              <span>
                {motionTime.toFixed(3)}s · {outputFps}fps
              </span>
              <button
                type="button"
                disabled={playing || exporting}
                onClick={() => stepOutputFrame(1)}
                aria-label="Move forward one output frame"
              >
                +1 frame
              </button>
            </div>
          )}

          <div className="space-y-2">
          {clip && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                <span>
                  Clip {sel + 1} / {v.clips.length}
                </span>
                <span className="tabular-nums">
                  {Math.max(0, time).toFixed(2)}s / {total.toFixed(2)}s
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={btn}
                  aria-label="Seek backward 0.1 seconds"
                  disabled={exporting}
                  onClick={() => studioSeek(
                    (vid.current?.currentTime ?? clip.trimStart) - 0.1
                  )}
                >−0.1s</button>

                <input
                  type="range"
                  className="h-10 min-w-0 flex-1 accent-[#7c5cff]"
                  aria-label="Seek within selected video clip"
                  min={clip.trimStart}
                  max={clip.trimEnd}
                  step={0.01}
                  disabled={exporting}
                  value={Math.min(clip.trimEnd, Math.max(
                    clip.trimStart,
                    clip.trimStart + (time - offset) * clip.speed
                  ))}
                  onChange={event => studioSeek(Number(event.target.value))}
                  onKeyDown={event => event.stopPropagation()}
                />

                <button
                  type="button"
                  className={btn}
                  aria-label="Seek forward 0.1 seconds"
                  disabled={exporting}
                  onClick={() => studioSeek(
                    (vid.current?.currentTime ?? clip.trimStart) + 0.1
                  )}
                >+0.1s</button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className={btn}
                  disabled={playing || exporting || sel === 0}
                  onClick={() => studioMove(-1)}
                  aria-label="Move clip left"
                >←</button>

                <button
                  type="button"
                  className={btn}
                  disabled={playing || exporting}
                  onClick={studioDuplicate}
                >Duplicate</button>

                <button
                  type="button"
                  className={btn}
                  disabled={playing || exporting || sel >= v.clips.length - 1}
                  onClick={() => studioMove(1)}
                  aria-label="Move clip right"
                >→</button>

                <label className="ml-auto flex items-center gap-1 text-[10px] font-extrabold">
                  Zoom
                  <input
                    type="range"
                    aria-label="Timeline zoom"
                    min={8}
                    max={100}
                    step={2}
                    value={timelineZoom}
                    className="h-9 w-20 accent-[#7c5cff]"
                    onChange={event => setTimelineZoom(Number(event.target.value))}
                    onKeyDown={event => event.stopPropagation()}
                  />
                </label>
              </div>
            </div>
          )}

          <div
            role="group"
            aria-label="Video timeline"
            className="flex gap-1.5 overflow-x-auto rounded-xl bg-surface-2 p-1"
          >
            {v.clips.map((c, i) => {
              const duration = (c.trimEnd - c.trimStart) / c.speed;
              const progress = i === sel && duration > 0
                ? Math.max(0, Math.min(1, (time - offset) / duration))
                : 0;

              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={exporting}
                  aria-pressed={i === sel}
                  aria-label={`Clip ${i + 1}: ${c.name}, ${duration.toFixed(2)} seconds`}
                  onClick={() => setSel(i)}
                  style={{
                    width: Math.max(85, duration * timelineZoom),
                    minHeight: 58,
                  }}
                  className={cn(
                    "relative shrink-0 overflow-hidden rounded-xl border-2 px-2 py-2 text-left text-[11px] font-extrabold transition-colors",
                    i === sel
                      ? "border-[#111] bg-[#a0e820] text-[#111]"
                      : "border-line bg-brand-soft text-fg"
                  )}
                >
                  <span className="block truncate">
                    {i + 1}. {c.name}
                  </span>
                  <span className="mt-1 block text-[10px] tabular-nums">
                    {duration.toFixed(2)}s · {c.speed}×
                  </span>

                  {i === sel && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-y-0 w-[3px] bg-[#7c5cff]"
                      style={{
                        left: `calc(${progress * 100}% - ${progress * 3}px)`,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
        </div>
      </div>
      <aside className="scroll-thin w-full overflow-y-auto border-t border-line bg-surface p-4 md:w-80 md:border-l md:border-t-0">
        <h2 className="mb-3 font-sans text-base font-extrabold leading-tight">Video Studio</h2>
        {clip && <Section title="Selected clip">
          <Slider label="Trim start" min={0} max={clip.duration} step={0.1} value={clip.trimStart} onChange={(x) => upd({ trimStart: Math.min(x, clip.trimEnd - 0.2) })} format={(x) => `${x.toFixed(1)}s`} />
          <Slider label="Trim end" min={0} max={clip.duration} step={0.1} value={clip.trimEnd} onChange={(x) => upd({ trimEnd: Math.max(x, clip.trimStart + 0.2) })} format={(x) => `${x.toFixed(1)}s`} />
          <label className="block text-xs font-medium">Speed<MiniSelect aria-label="Speed" className="mt-1 w-full" value={clip.speed} onChange={(e) => { upd({ speed: Number(e.target.value) }); if (vid.current) vid.current.playbackRate = Number(e.target.value); }}>{[0.25, 0.5, 1, 1.5, 2, 4].map((s) => <option key={s} value={s}>{s}×</option>)}</MiniSelect></label></Section>}
        <Section title="Crop"><div className="flex flex-wrap gap-1.5">{(Object.keys(CROPS) as VideoState["crop"][]).map((k) => <Chip key={k} active={v.crop === k} onClick={() => setV({ ...v, crop: k })}>{CROPS[k].label}</Chip>)}</div></Section>
        <Section title="Filter"><div className="flex flex-wrap gap-1.5"><Chip active={v.filterId === null} onClick={() => setV({ ...v, filterId: null })}>None</Chip>{FILTERS.map((f) => <Chip key={f.id} active={v.filterId === f.id} onClick={() => setV({ ...v, filterId: f.id })}>{f.name}</Chip>)}</div></Section>
        <Section title="Text overlays" action={<button type="button" className="text-xs font-extrabold text-brand-text underline decoration-ref-purple decoration-2 underline-offset-4" onClick={addText}><Type className="mr-1 inline h-3 w-3" aria-hidden />Add</button>}>
          {v.texts.map((t) => <div key={t.id} className="space-y-2 rounded-xl border-2 border-line bg-surface p-2.5"><Input label="Text" value={t.text} maxLength={80} onChange={(e) => setV({ ...v, texts: v.texts.map((x) => (x.id === t.id ? { ...x, text: e.target.value.replace(/[<>]/g, "") } : x)) })} /><div className="grid grid-cols-2 gap-2"><Slider label="Start" min={0} max={Math.max(1, total)} step={0.1} value={t.start} onChange={(x) => setV({ ...v, texts: v.texts.map((y) => (y.id === t.id ? { ...y, start: x } : y)) })} format={(x) => `${x.toFixed(1)}s`} /><Slider label="End" min={0} max={Math.max(1, total)} step={0.1} value={t.end} onChange={(x) => setV({ ...v, texts: v.texts.map((y) => (y.id === t.id ? { ...y, end: x } : y)) })} format={(x) => `${x.toFixed(1)}s`} /></div><ColorField label="Colour" value={t.color} onChange={(c) => setV({ ...v, texts: v.texts.map((y) => (y.id === t.id ? { ...y, color: c } : y)) })} /><button type="button" className="text-xs font-bold text-danger" onClick={() => setV({ ...v, texts: v.texts.filter((y) => y.id !== t.id) })}>Remove</button></div>)}</Section>
        <Section title="Music"><button type="button" className={cn(btn, "w-full")} onClick={async () => { const [f] = await pickFiles("audio/mpeg,audio/wav,audio/mp4"); if (f) setV({ ...v, music: { name: f.name, url: URL.createObjectURL(f), volume: 80 } }); }}><Music className="h-4 w-4" aria-hidden />{v.music ? v.music.name : "Add your own track"}</button>{v.music && <Slider label="Volume" min={0} max={100} value={v.music.volume} onChange={(x) => setV({ ...v, music: v.music && { ...v.music, volume: x } })} />}{v.music && <audio ref={aud} src={v.music.url} loop />}</Section>
        <MotionStudio
            settings={motionSettings}
            change={setMotionSettings}
            musicUrl={v.music?.url}
            time={motionTime}
            clips={v.clips.length}
            texts={v.texts}
            disabled={exporting}
            updateText={(id, patch) => setV(current => ({
              ...current,
              texts: current.texts.map(text =>
                text.id === id
                  ? { ...text, ...patch }
                  : text
              ),
            }))}
          />
          {exportProgress && (
            <ExportProgress
              status={exportProgress}
              width={outputDimensions.width}
              height={outputDimensions.height}
              fps={outputFps}
              cancel={cancelExport}
            />
          )}

          <Section title="Export Studio">
          <div className="space-y-3">
            <div className="rounded-xl border-2 border-[#111] bg-[#a0e820] p-3 text-[#111] shadow-[3px_3px_0_#111]">
              <div className="text-[10px] font-black uppercase tracking-wide">
                Output dimensions
              </div>
              <div className="mt-1 text-xl font-black leading-none tracking-tight">
                {outputDimensions.width} × {outputDimensions.height}
              </div>
              <div className="mt-2 text-[11px] font-bold">
                MP4 where supported · {outputFps} FPS
              </div>
            </div>

            <label className="block text-xs font-bold">
              Resolution
              <select
                aria-label="Output resolution"
                value={outputEdge}
                disabled={exporting}
                onChange={event => setOutputEdge(Number(event.target.value))}
                className="mt-1 block min-h-11 w-full rounded-xl border-2 border-line bg-surface px-3 text-sm text-fg"
              >
                <option value={720}>HD · 720p</option>
                <option value={1080}>Full HD · 1080p</option>
              </select>
            </label>

            <div>
              <div className="mb-2 text-xs font-bold">Frame rate</div>
              <div className="grid grid-cols-3 gap-2">
                {[24, 30, 60].map(fps => (
                  <button
                    key={fps}
                    type="button"
                    disabled={exporting}
                    aria-pressed={outputFps === fps}
                    onClick={() => setOutputFps(fps)}
                    className={cn(
                      "min-h-11 rounded-xl border-2 px-2 text-xs font-extrabold",
                      outputFps === fps
                        ? "border-[#111] bg-[#ff4d9d] text-[#111]"
                        : "border-line bg-surface text-fg"
                    )}
                  >
                    {fps} FPS
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-xs font-bold">
              Quality
              <select
                aria-label="Video export quality"
                value={outputQuality}
                disabled={exporting}
                onChange={event => setOutputQuality(
                  event.target.value as "standard" | "high" | "maximum"
                )}
                className="mt-1 block min-h-11 w-full rounded-xl border-2 border-line bg-surface px-3 text-sm text-fg"
              >
                <option value="standard">Standard · Smaller file</option>
                <option value="high">High · Recommended</option>
                <option value="maximum">Maximum · Larger file</option>
              </select>
            </label>

            <p className="text-[11px] leading-relaxed text-muted">
              Higher resolutions and frame rates require more device
              resources. Actual recording performance depends on your browser.
            </p>

            {v.crop === "original" && v.clips.length > 1 && (
              <p className="text-[11px] leading-relaxed text-muted">
                Original mode uses the first clip's aspect ratio
                throughout the project.
              </p>
            )}
          </div>
        </Section>
        <Button className="mt-2 w-full" loading={exporting} disabled={exporting || v.clips.length === 0} icon={<Download className="h-4 w-4" />} onClick={() => void exportVideo()}>{exporting ? "Rendering in real time…" : "Export video"}</Button>
        <p className="mt-2 text-[11px] text-muted">MP4 where your browser supports it · Keep this tab open while your video renders.</p>
      </aside>
    </div>
  );
}
