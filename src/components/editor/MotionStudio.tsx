import { useEffect, useState } from "react";
import {
  waveformPeaks,
  transitionOpacity,
  textMotion,
  type MotionSettings,
  type MotionKind,
  type TransitionKind,
} from "@/lib/editor/motionStudio";
import type { VideoText } from "@/lib/editor/types";
import "./motionStudio.css";

const transitions: [TransitionKind, string][] = [
  ["cut", "Cut"],
  ["black", "Dip black"],
  ["white", "Dip white"],
];

const animations: [MotionKind, string][] = [
  ["none", "Still"],
  ["fade", "Fade"],
  ["rise", "Rise"],
  ["drop", "Drop"],
  ["zoom", "Zoom"],
  ["slide", "Slide"],
];

function MotionRange({
  title,
  value,
  min,
  max,
  step,
  unit,
  change,
}: {
  title: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  change: (value: number) => void;
}) {
  return (
    <label className="lmm-range">
      <span>
        {title}
        <strong>
          {Number(value.toFixed(2))}{unit}
        </strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={event => change(Number(event.target.value))}
      />
    </label>
  );
}

function Waveform({
  url,
  time,
}: {
  url: string;
  time: number;
}) {
  const [peaks, setPeaks] = useState<number[]>([]);
  const [duration, setDuration] = useState(0);
  const [message, setMessage] = useState("Reading track…");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    setPeaks([]);
    setDuration(0);
    setMessage("Reading track…");

    async function load() {
      if (!url.startsWith("blob:")) {
        throw new Error("Local files only");
      }

      const probe = document.createElement("audio");
      probe.preload = "metadata";

      try {
        const seconds = await new Promise<number>((resolve, reject) => {
          const timeout = window.setTimeout(
            () => finish(false),
            10000,
          );

          function finish(ok: boolean) {
            window.clearTimeout(timeout);
            controller.signal.removeEventListener("abort", abort);
            probe.onloadedmetadata = null;
            probe.onerror = null;
            if (ok) resolve(probe.duration);
            else reject(new Error("Metadata unavailable"));
          }

          function abort() {
            finish(false);
          }

          controller.signal.addEventListener("abort", abort, {
            once: true,
          });

          probe.onloadedmetadata = () => finish(true);
          probe.onerror = () => finish(false);
          probe.src = url;
        });

        if (!active) return;

        if (
          !Number.isFinite(seconds) ||
          seconds <= 0 ||
          seconds > 300
        ) {
          setMessage("Waveform available for tracks up to 5 minutes.");
          return;
        }

        const response = await fetch(url, {
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Track unavailable");

        const blob = await response.blob();

        if (blob.size > 20 * 1024 * 1024) {
          if (active) setMessage("Waveform preview limited to 20 MB.");
          return;
        }

        if (!active) return;

        const context = new OfflineAudioContext(1, 1, 12000);
        const buffer = await context.decodeAudioData(
          await blob.arrayBuffer(),
        );

        if (!active) return;

        const channels = Array.from(
          { length: Math.min(buffer.numberOfChannels, 2) },
          (_, i) => buffer.getChannelData(i),
        );

        setPeaks(waveformPeaks(channels, 96));
        setDuration(buffer.duration);
        setMessage("");
      } finally {
        probe.removeAttribute("src");
        probe.load();
      }
    }

    void load().catch(() => {
      if (active) {
        setMessage("Waveform unavailable. Music can still be used.");
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [url]);

  const position = duration > 0
    ? (Math.max(0, time) % duration) / duration
    : 0;

  return (
    <div className="lmm-wave">
      <div className="lmm-wave-title">
        <span>TRACK WAVEFORM</span>
        {duration > 0 && (
          <span>{duration.toFixed(1)}s</span>
        )}
      </div>

      {message ? (
        <p role="status">{message}</p>
      ) : (
        <svg
          viewBox="0 0 384 84"
          preserveAspectRatio="none"
          role="img"
          aria-label="Imported music waveform"
        >
          {peaks.map((peak, i) => {
            const h = Math.min(78, Math.max(2, peak * 78));

            return (
              <rect
                key={i}
                x={i * 4}
                y={(84 - h) / 2}
                width="2.6"
                height={h}
                rx="1.3"
                fill={i / peaks.length < position
                  ? "#a0e820"
                  : "#b8a3ff"}
              />
            );
          })}

          <line
            x1={position * 384}
            x2={position * 384}
            y1="0"
            y2="84"
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>
      )}
    </div>
  );
}

export function MotionPreview({
  texts,
  time,
  localTime,
  duration,
  previous,
  next,
  settings,
}: {
  texts: VideoText[];
  time: number;
  localTime: number;
  duration: number;
  previous: boolean;
  next: boolean;
  settings: MotionSettings;
}) {
  const opacity = transitionOpacity(
    localTime,
    duration,
    previous,
    next,
    settings,
  );

  return (
    <>
      {opacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: settings.transition === "white"
              ? "#ffffff"
              : "#000000",
            opacity,
          }}
        />
      )}

      {texts.filter(t =>
        time >= t.start && time <= t.end
      ).map(t => {
        const pose = textMotion(
          time,
          t.start,
          t.end,
          settings,
        );

        return (
          <span
            key={t.id}
            className="pointer-events-none absolute inset-x-0 text-center font-bold [text-shadow:0_2px_8px_rgba(0,0,0,.6)]"
            style={{
              top: `${t.y}%`,
              color: t.color,
              fontSize: t.size * 0.6,
              opacity: pose.opacity,
              transform: `translate(${pose.x}em, ${pose.y}em) scale(${pose.scale})`,
              transformOrigin: "center",
            }}
          >
            {t.text}
          </span>
        );
      })}
    </>
  );
}

export function MotionStudio({
  settings,
  change,
  musicUrl,
  time,
  clips,
  texts,
  updateText,
  disabled,
}: {
  settings: MotionSettings;
  change: (settings: MotionSettings) => void;
  musicUrl?: string;
  time: number;
  clips: number;
  texts: VideoText[];
  updateText: (id: string, patch: Partial<VideoText>) => void;
  disabled: boolean;
}) {
  function update(patch: Partial<MotionSettings>) {
    change({ ...settings, ...patch });
  }

  return (
    <fieldset className="lmm-studio" disabled={disabled}>
      <legend className="lmm-title">
        MOTION STUDIO
      </legend>

      <div className="lmm-intro">
        <span>TIME / MOTION / SOUND</span>
        <strong>FREE</strong>
      </div>

      <details open>
        <summary>Clip transitions</summary>

        <div className="lmm-grid">
          {transitions.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={settings.transition === id}
              onClick={() => update({ transition: id })}
            >
              {name}
            </button>
          ))}
        </div>

        {settings.transition !== "cut" && (
          <MotionRange
            title="Duration"
            value={settings.transitionDuration}
            min={0.2}
            max={3}
            step={0.1}
            unit="s"
            change={transitionDuration =>
              update({ transitionDuration })
            }
          />
        )}

        <p className="lmm-note">
          {clips < 2
            ? "Add a second clip to preview transitions."
            : "Applies at each clip boundary without changing project length."}
        </p>
      </details>

      <details>
        <summary>Motion typography</summary>

        <div className="lmm-grid">
          {animations.map(([id, name]) => (
            <button
              type="button"
              key={id}
              aria-pressed={settings.motion === id}
              onClick={() => update({ motion: id })}
            >
              {name}
            </button>
          ))}
        </div>

        {settings.motion !== "none" && (
          <MotionRange
            title="Animation time"
            value={settings.motionDuration}
            min={0.1}
            max={2}
            step={0.05}
            unit="s"
            change={motionDuration => update({ motionDuration })}
          />
        )}

        <p className="lmm-note">
          Entrance and exit motion applies to all timed text.
        </p>

        {texts.length === 0 && (
          <p className="lmm-note">
            Add a text overlay to customize its appearance.
          </p>
        )}

        {texts.map((text, i) => (
          <div className="lmm-text" key={text.id}>
            <div className="lmm-name">
              {i + 1} / {text.text || "Untitled text"}
            </div>

            <MotionRange
              title="Text size"
              min={8}
              max={160}
              step={1}
              value={text.size}
              unit="px"
              change={size => updateText(text.id, { size })}
            />

            <MotionRange
              title="Vertical position"
              min={0}
              max={95}
              step={1}
              value={text.y}
              unit="%"
              change={y => updateText(text.id, { y })}
            />
          </div>
        ))}
      </details>

      <details open={Boolean(musicUrl)}>
        <summary>Audio Studio</summary>

        {musicUrl ? (
          <>
            <Waveform url={musicUrl} time={time} />

            <MotionRange
              title="Fade in"
              value={settings.fadeIn}
              min={0}
              max={10}
              step={0.1}
              unit="s"
              change={fadeIn => update({ fadeIn })}
            />

            <MotionRange
              title="Fade out"
              value={settings.fadeOut}
              min={0}
              max={10}
              step={0.1}
              unit="s"
              change={fadeOut => update({ fadeOut })}
            />

            <p className="lmm-note">
              Fades follow project time. Use Music to set master volume.
            </p>
          </>
        ) : (
          <p className="lmm-note">
            Import a music track to unlock waveform and fade controls.
          </p>
        )}
      </details>
    </fieldset>
  );
}
