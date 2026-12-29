import {
  useEffect, useMemo, useState,
} from "react";
import {
  Activity, Palette, Save, Trash2, RotateCcw,
} from "lucide-react";
import type {
  Adjustments, ImageLayer,
} from "@/lib/editor/types";
import {
  grades, histogram, histogramPath,
} from "@/lib/editor/lumoramaPro";
import {
  defaultAdjustments, uid,
} from "@/lib/editor/defaults";
import {
  preloadDoc, renderDoc,
} from "@/lib/editor/render";
import { processPixels } from "@/lib/editor/filters";
import { previewGeometry } from "@/lib/editor/previewGeometry";
import { useDoc, useEditor } from "@/store/editor";
import { storageKey } from "@/config/brand";
import "./lumoramaPro.css";

type Histogram = ReturnType<typeof histogram>;

type SavedPreset = {
  id: string;
  name: string;
  adjustments: Adjustments;
};

const curves = [
  { key: "curveShadows", title: "Shadows" },
  { key: "curveMid", title: "Midtones" },
  { key: "curveHighlights", title: "Highlights" },
] as const;

const presetKey = storageKey("studio.personal-presets.v1");

function validShape(value: unknown, sample: unknown): boolean {
  if (typeof sample === "number") {
    return typeof value === "number" &&
      Number.isFinite(value) && Math.abs(value) <= 360;
  }

  if (!sample || typeof sample !== "object" ||
      !value || typeof value !== "object" ||
      Array.isArray(value)) return false;

  const input = value as Record<string, unknown>;
  const model = sample as Record<string, unknown>;

  return Object.keys(input).length === Object.keys(model).length &&
    Object.keys(model).every(key =>
      Object.prototype.hasOwnProperty.call(input, key) &&
      validShape(input[key], model[key])
    );
}

function loadPresets(): SavedPreset[] {
  try {
    const raw = window.localStorage.getItem(presetKey);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is SavedPreset => {
      if (!item || typeof item !== "object") return false;
      const p = item as Partial<SavedPreset>;
      return typeof p.id === "string" &&
        typeof p.name === "string" &&
        p.name.length > 0 && p.name.length <= 40 &&
        validShape(p.adjustments, defaultAdjustments());
    }).slice(0, 40);
  } catch {
    return [];
  }
}

function copyAdjustments(value: Adjustments): Adjustments {
  return JSON.parse(JSON.stringify(value)) as Adjustments;
}

function LiveHistogram() {
  const doc = useDoc();
  const [data, setData] = useState<Histogram | null>(null);
  const [failed, setFailed] = useState(false);
  const [rgb, setRgb] = useState(true);

  useEffect(() => {
    let stopped = false;

    setFailed(false);
    setData(null);

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          await preloadDoc(doc);

          if (stopped) return;

          const size = previewGeometry(doc.width, doc.height, 384);
          const canvas = document.createElement("canvas");

          canvas.width = size.width;
          canvas.height = size.height;

          const ctx = canvas.getContext("2d", {
            willReadFrequently: true,
          });

          if (!ctx) throw new Error("Canvas unavailable");

          renderDoc(ctx, doc, {
            scale: size.scale,
            transparent: true,
          });

          const pixels = ctx.getImageData(
            0, 0, size.width, size.height
          );

          const result = histogram(pixels.data);

          canvas.width = 1;
          canvas.height = 1;

          if (!stopped) setData(result);
        } catch {
          if (!stopped) setFailed(true);
        }
      })();
    }, 220);

    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [doc]);

  const peak = data
    ? Math.max(
        1, ...data.red, ...data.green,
        ...data.blue, ...data.light
      )
    : 1;

  return (
    <div className="lmp-monitor">
      <div className="lmp-monitor-head">
        <span>HISTOGRAM</span>
        <button
          type="button"
          aria-pressed={rgb}
          onClick={() => setRgb(value => !value)}
        >
          {rgb ? "RGB" : "LUMA"}
        </button>
      </div>

      {data ? (
        <>
          <svg
            viewBox="0 0 255 100"
            width="100%"
            height="100"
            role="img"
            aria-label={rgb
              ? "Red, green and blue histogram"
              : "Luminance histogram"}
            preserveAspectRatio="none"
          >
            {[25,50,75].map(y => (
              <line
                key={y}
                x1="0" x2="255" y1={y} y2={y}
                stroke="#ffffff24"
              />
            ))}

            {[64,128,192].map(x => (
              <line
                key={x}
                x1={x} x2={x} y1="0" y2="100"
                stroke="#ffffff24"
              />
            ))}

            {rgb ? (
              <>
                <path d={histogramPath(data.red, peak)}
                  fill="#ff4466" fillOpacity=".43"
                  stroke="#ff5577" strokeWidth=".8"/>
                <path d={histogramPath(data.green, peak)}
                  fill="#9bea31" fillOpacity=".43"
                  stroke="#a0e820" strokeWidth=".8"/>
                <path d={histogramPath(data.blue, peak)}
                  fill="#5599ff" fillOpacity=".43"
                  stroke="#78aaff" strokeWidth=".8"/>
              </>
            ) : (
              <path
                d={histogramPath(data.light, Math.max(1, ...data.light))}
                fill="#e9e3ff"
                fillOpacity=".68"
                stroke="white"
                strokeWidth=".8"
              />
            )}
          </svg>

          <div className="lmp-exposure">
            <span>
              Shadows
              <b className={data.dark > 2 ? "lmp-warning" : ""}>
                {data.dark.toFixed(1)}%
              </b>
            </span>
            <span>
              Highlights
              <b className={data.bright > 2 ? "lmp-warning" : ""}>
                {data.bright.toFixed(1)}%
              </b>
            </span>
          </div>

          <p>
            {data.pixels
              ? "Near-black and near-white pixels in the sampled design."
              : "No opaque pixels detected."}
          </p>
        </>
      ) : (
        <p role="status">
          {failed
            ? "Histogram unavailable for this design."
            : "Analyzing composition…"}
        </p>
      )}
    </div>
  );
}

export function LumoramaPro({
  image,
}: {
  image: ImageLayer;
}) {
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState<SavedPreset[]>(loadPresets);
  const [monitor, setMonitor] = useState(true);

  const adj = image.adjustments;
  const locked = "locked" in image && !!image.locked;

  function update(next: Adjustments) {
    const state = useEditor.getState();
    const current = state.history.present.layers.find(
      layer => layer.id === image.id
    );

    if (!current || current !== image || locked) {
      setNotice("Select the current unlocked photo layer.");
      return;
    }

    state.updateLayer<ImageLayer>(image.id, {
      adjustments: next,
    });
  }

  function persist(next: SavedPreset[], message: string) {
    try {
      window.localStorage.setItem(
        presetKey, JSON.stringify(next)
      );
      setSaved(next);
      setNotice(message);
    } catch {
      setNotice("Browser storage is unavailable.");
    }
  }

  function savePreset() {
    const title = name.trim();

    if (!title) {
      setNotice("Enter a preset name.");
      return;
    }

    if (saved.length >= 40) {
      setNotice("Delete a preset before saving another.");
      return;
    }

    persist([
      {
        id: uid("preset"),
        name: title,
        adjustments: copyAdjustments(adj),
      },
      ...saved,
    ], "Preset saved in this browser.");

    setName("");
  }

  const curvePath = useMemo(() => {
    const pixels = new Uint8ClampedArray(256 * 4);

    for (let i = 0; i < 256; i++) {
      pixels[i * 4] = i;
      pixels[i * 4 + 1] = i;
      pixels[i * 4 + 2] = i;
      pixels[i * 4 + 3] = 255;
    }

    const adjustment = {
      ...defaultAdjustments(),
      curveShadows: adj.curveShadows,
      curveMid: adj.curveMid,
      curveHighlights: adj.curveHighlights,
    };

    processPixels(pixels, 256, 1, adjustment, null, 0);

    const points: string[] = [];

    for (let i = 0; i < 256; i++) {
      points.push(
        `${i === 0 ? "M" : "L"}${i} ${255 - pixels[i * 4]!}`
      );
    }

    return points.join(" ");
  }, [adj.curveShadows, adj.curveMid, adj.curveHighlights]);

  return (
    <section className="lmp-studio" aria-label="Professional photo tools">
      <div className="lmp-header">
        <Activity size={18} aria-hidden />
        <span>COLOR STUDIO</span>
        <b>FREE</b>
      </div>

      <button
        type="button"
        className="lmp-toggle"
        aria-expanded={monitor}
        onClick={() => setMonitor(value => !value)}
      >
        {monitor ? "Hide histogram" : "Show histogram"}
      </button>

      {monitor && <LiveHistogram />}

      <details className="lmp-section">
        <summary>Tonal curves</summary>

        <div className="lmp-curve">
          <svg
            viewBox="0 0 255 255"
            role="img"
            aria-label="Current three-zone tonal response curve"
          >
            {[0,64,128,192,255].map(n => (
              <g key={n} stroke="#ffffff30" strokeWidth="1">
                <line x1={n} x2={n} y1="0" y2="255"/>
                <line y1={n} y2={n} x1="0" x2="255"/>
              </g>
            ))}

            <path
              d="M0 255 L255 0"
              stroke="#ffffff70"
              strokeDasharray="5 5"
              fill="none"
            />

            <path
              d={curvePath}
              stroke="#a0e820"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>

        {curves.map(item => (
          <label className="lmp-slider" key={item.key}>
            <span>
              {item.title}
              <b>{adj[item.key]}</b>
            </span>
            <input
              type="range"
              min={-100}
              max={100}
              step={1}
              disabled={locked}
              value={adj[item.key]}
              onKeyDown={event => event.stopPropagation()}
              onChange={event => update({
                ...adj,
                [item.key]: Number(event.target.value),
              })}
            />
          </label>
        ))}

        <button
          type="button"
          className="lmp-reset"
          disabled={locked}
          onClick={() => update({
            ...adj,
            curveShadows: 0,
            curveMid: 0,
            curveHighlights: 0,
          })}
        >
          <RotateCcw size={14} aria-hidden />
          Reset curves
        </button>
      </details>

      <details className="lmp-section">
        <summary>Color grading · 12 looks</summary>

        <p className="lmp-caption">
          Apply a complete adjustment recipe.
          Your existing filter and retouching are preserved.
        </p>

        <div className="lmp-grades">
          {Object.entries(grades).map(([title, recipe], i) => (
            <button
              type="button"
              key={title}
              data-tone={i % 4}
              disabled={locked}
              onClick={() => {
                update({
                  ...defaultAdjustments(),
                  ...recipe,
                });
                setNotice(`${title} selected.`);
              }}
            >
              <Palette size={14} aria-hidden />
              {title}
            </button>
          ))}
        </div>
      </details>

      <details className="lmp-section">
        <summary>My presets · {saved.length}</summary>

        <p className="lmp-caption">
          Save your current adjustments on this browser.
          Presets are shared by users of this browser profile.
        </p>

        <input
          className="lmp-name"
          type="text"
          placeholder="Name your preset"
          aria-label="Preset name"
          maxLength={40}
          value={name}
          onChange={event => setName(event.target.value)}
          onKeyDown={event => {
            event.stopPropagation();

            if (event.key === "Enter" &&
                !event.nativeEvent.isComposing) {
              event.preventDefault();
              savePreset();
            }
          }}
        />

        <button
          type="button"
          className="lmp-save"
          onClick={savePreset}
        >
          <Save size={15} aria-hidden />
          Save current adjustments
        </button>

        {saved.map(item => (
          <div className="lmp-saved" key={item.id}>
            <button
              type="button"
              disabled={locked}
              onClick={() => {
                update(copyAdjustments(item.adjustments));
                setNotice(`${item.name} selected.`);
              }}
            >
              {item.name}
            </button>

            <button
              type="button"
              aria-label={`Delete ${item.name}`}
              onClick={() => {
                if (window.confirm(`Delete preset "${item.name}"?`)) {
                  persist(
                    saved.filter(p => p.id !== item.id),
                    "Preset deleted."
                  );
                }
              }}
            >
              <Trash2 size={15} aria-hidden />
            </button>
          </div>
        ))}
      </details>

      {locked && (
        <p className="lmp-caption">
          Unlock this image layer to apply adjustments.
        </p>
      )}

      {notice && (
        <p className="lmp-notice" role="status">{notice}</p>
      )}
    </section>
  );
}
