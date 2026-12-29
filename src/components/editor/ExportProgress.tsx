import { useEffect, useRef } from "react";
import {
  exportTime,
  type ExportStatus,
} from "@/lib/editor/exportStudio";
import "./exportStudio.css";

export function ExportProgress({
  status,
  width,
  height,
  fps,
  cancel,
}: {
  status: ExportStatus;
  width: number;
  height: number;
  fps: number;
  cancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (!dialog) return;

    if (!dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    }

    return () => {
      if (dialog.open && typeof dialog.close === "function") {
        dialog.close();
      }
    };
  }, []);

  const title = status.phase === "preparing"
    ? "Preparing your video"
    : status.phase === "finishing"
      ? "Finalizing your video"
      : "Rendering your video";

  return (
    <dialog
      ref={ref}
      className="lme-dialog"
      aria-labelledby="lumorama-export-title"
      aria-describedby="lumorama-export-hint"
      onCancel={event => {
        event.preventDefault();
        cancel();
      }}
    >
      <div className="lme-header">
        <span>LUMORAMA</span>
        <strong>EXPORT STUDIO</strong>
      </div>

      <div className="lme-content">
        <div className="lme-status" role="status">
          <h2 id="lumorama-export-title">{title}</h2>
          <span>
            {status.phase === "rendering"
              ? `Clip ${status.clip} of ${status.clips}`
              : status.phase === "finishing"
                ? "Packaging the recording"
                : "Preparing media and audio"}
          </span>
        </div>

        <div className="lme-number">
          {status.percent}<span>%</span>
        </div>

        <div
          className="lme-track"
          role="progressbar"
          aria-label="Video export progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={status.percent}
        >
          <div style={{ width: `${status.percent}%` }} />
        </div>

        <div className="lme-time">
          <span>{exportTime(status.current)}</span>
          <span>{exportTime(status.total)}</span>
        </div>

        <div className="lme-specs">
          <span>{width} × {height}</span>
          <span>{fps} FPS target</span>
          <span>WebM</span>
        </div>

        <p id="lumorama-export-hint">
          Export runs in real time. Keep this tab visible and
          your screen awake until the recording finishes.
        </p>

        <button
          type="button"
          className="lme-cancel"
          onClick={cancel}
        >
          Cancel export
        </button>
      </div>
    </dialog>
  );
}
