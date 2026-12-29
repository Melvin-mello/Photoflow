import { useEffect, useRef, useState } from "react";
import type {
  Adjustments, Doc, ImageLayer,
} from "@/lib/editor/types";
import {
  preloadDoc, renderDoc,
} from "@/lib/editor/render";
import {
  previewGeometry, previewSplit,
} from "@/lib/editor/previewGeometry";

type Props = {
  doc: Doc;
  image: ImageLayer;
  adjustments: Adjustments;
};

type PreviewState = "loading" | "ready" | "error";

export function LumoramaCompare({
  doc, image, adjustments,
}: Props) {
  const before = useRef<HTMLCanvasElement>(null);
  const after = useRef<HTMLCanvasElement>(null);

  const [split, setSplit] = useState(50);
  const [status, setStatus] = useState<PreviewState>("loading");

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          if (cancelled) return;

          setStatus("loading");

          const original = before.current;
          const edited = after.current;

          if (!original || !edited) return;

          const size = previewGeometry(
            doc.width, doc.height, 768
          );

          const proposed: Doc = {
            ...doc,
            layers: doc.layers.map(layer =>
              layer.id === image.id && layer.type === "image"
                ? { ...layer, adjustments }
                : layer
            ),
          };

          await preloadDoc(doc);

          if (cancelled) return;

          const originalContext = original.getContext("2d");
          const editedContext = edited.getContext("2d");

          if (!originalContext || !editedContext) {
            throw new Error("Preview canvas unavailable");
          }

          for (const canvas of [original, edited]) {
            if (canvas.width !== size.width) {
              canvas.width = size.width;
            }
            if (canvas.height !== size.height) {
              canvas.height = size.height;
            }
          }

          if (cancelled) return;

          renderDoc(originalContext, doc, {
            scale: size.scale,
          });

          renderDoc(editedContext, proposed, {
            scale: size.scale,
          });

          if (!cancelled) setStatus("ready");
        } catch {
          if (!cancelled) setStatus("error");
        }
      })();
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [doc, image, adjustments]);

  const position = previewSplit(split);

  return (
    <section
      className="lma-comparison"
      aria-label="Before and after photo preview"
    >
      <div className="lma-compare-heading">
        <strong>Visual preview</strong>
        <span>NON-DESTRUCTIVE</span>
      </div>

      <div
        className="lma-compare-stage"
        style={{
          aspectRatio: `${doc.width} / ${doc.height}`,
          width: `min(100%, ${330 * doc.width / doc.height}px)`,
        }}
      >
        <canvas
          ref={before}
          className="lma-preview-canvas"
          aria-label="Current design before proposed edits"
          role="img"
        />

        <canvas
          ref={after}
          className="lma-preview-canvas"
          aria-label="Design with proposed edits"
          role="img"
          style={{
            clipPath: `inset(0 0 0 ${position}%)`,
          }}
        />

        {status === "ready" && (
          <>
            {position > 18 && (
              <span className="lma-before-tag">
                BEFORE
              </span>
            )}

            {position < 82 && (
              <span className="lma-after-tag">
                AFTER
              </span>
            )}

            {position > 0 && position < 100 && (
              <div
                className="lma-split-line"
                aria-hidden
                style={{ left: `${position}%` }}
              >
                <span>↔</span>
              </div>
            )}

            <input
              className="lma-compare-range"
              type="range"
              min={0}
              max={100}
              step={1}
              value={position}
              aria-label="Before and after comparison"
              aria-valuetext={
                `${position}% before, ${100 - position}% after`
              }
              onChange={event =>
                setSplit(previewSplit(Number(event.target.value)))
              }
              onKeyDown={event => event.stopPropagation()}
            />
          </>
        )}

        {status !== "ready" && (
          <div className="lma-preview-status" role="status">
            {status === "loading"
              ? "Rendering preview…"
              : "Preview unavailable for this design."}
          </div>
        )}
      </div>

      <div className="lma-compare-actions">
        {[
          { label: "Before", value: 100 },
          { label: "Compare", value: 50 },
          { label: "After", value: 0 },
        ].map(item => (
          <button
            key={item.label}
            type="button"
            disabled={status !== "ready"}
            aria-pressed={position === item.value}
            onClick={() => setSplit(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="lma-preview-hint">
        Drag across the image to compare. Your design remains
        unchanged until you apply the edit.
      </p>
    </section>
  );
}
