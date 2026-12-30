import { adapters } from "@/lib/adapters";
import type { AiAction } from "./aiTools";
import { createTextLayer } from "./defaults";
import { CROP_RATIOS, findPreset } from "./presets";
import { previewGeometry } from "./previewGeometry";
import { preloadDoc, renderDoc } from "./render";
import { resizeDoc } from "./resize";
import { measureTextHeight } from "./text";
import type { Adjustments, Doc, Frame, ImageLayer } from "./types";

export function describeAction(a: AiAction): string {
  switch (a.tool) {
    case "filter": return a.value === "none" ? "Remove filter" : `Filter ${a.value} at ${a.amount}%`;
    case "crop": return `Crop to ${a.value}`;
    case "rotate": return `Rotate ${a.amount} degrees`;
    case "flip": return `Flip ${a.value}`;
    case "straighten": return `Straighten ${a.amount} degrees`;
    case "text": return `Add text: ${a.value}`;
    case "skin_smooth": return `Skin smoothing ${a.amount}%`;
    case "remove_background": return "Remove background";
    case "canvas": return `Canvas size: ${findPreset(a.value)?.name ?? a.value} (${findPreset(a.value)?.platform ?? ""})`;
    case "frame": return `Frame: ${a.value}`;
  }
}

export async function applyActions(doc: Doc, layerId: string, adjustments: Adjustments, actions: AiAction[]): Promise<Doc> {
  const patch = (d: Doc, fn: (l: ImageLayer) => ImageLayer): Doc =>
    ({ ...d, layers: d.layers.map((l) => (l.id === layerId && l.type === "image" ? fn(l) : l)) });
  let next = patch(doc, (l) => ({ ...l, adjustments }));
  for (const a of actions) {
    switch (a.tool) {
      case "filter": next = patch(next, (l) => ({ ...l, filter: { id: a.value === "none" ? null : a.value, amount: a.amount } })); break;
      case "crop": {
        const r = CROP_RATIOS.find((c) => c.id === a.value)?.ratio;
        if (!r) break;
        const { width, height } = next;
        next = patch(next, (l) => {
          let w = Math.sqrt(l.w * l.h * r), h = w / r;
          const k = Math.min(1, width / w, height / h);
          w *= k; h *= k;
          return { ...l, x: l.x + l.w / 2 - w / 2, y: l.y + l.h / 2 - h / 2, w, h, offsetX: 0, offsetY: 0 };
        });
        break;
      }
      case "rotate": next = patch(next, (l) => ({ ...l, rotation: (l.rotation + a.amount) % 360 })); break;
      case "flip": next = patch(next, (l) => (a.value === "horizontal" ? { ...l, flipX: !l.flipX } : { ...l, flipY: !l.flipY })); break;
      case "straighten": next = patch(next, (l) => ({ ...l, straighten: a.amount })); break;
      case "skin_smooth": next = patch(next, (l) => ({ ...l, retouch: { ...l.retouch, skinSmooth: a.amount } })); break;
      case "remove_background": {
        const layer = next.layers.find((l) => l.id === layerId);
        if (layer?.type !== "image") break;
        const out = await adapters.ai.removeBackground(layer.src);
        next = patch(next, (l) => ({ ...l, src: out, originalSrc: l.originalSrc ?? l.src }));
        break;
      }
      case "canvas": {
        const p = findPreset(a.value);
        if (p) next = { ...resizeDoc(next, p.width, p.height), platform: p.id };
        break;
      }
      case "frame": next = { ...next, frame: { ...next.frame, kind: a.value as Frame["kind"] } }; break;
      case "text": {
        const t = createTextLayer(a.value, next.width, next.height);
        t.h = measureTextHeight(t);
        t.y = Math.max(0, Math.min(next.height - t.h, (next.height * a.amount) / 100 - t.h / 2));
        next = { ...next, layers: [...next.layers, t] };
        break;
      }
    }
  }
  return next;
}

export async function snapshot(doc: Doc): Promise<string> {
  await preloadDoc(doc);
  const size = previewGeometry(doc.width, doc.height, 1024);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Canvas unavailable");
  const view: Doc = doc.background.kind === "transparent" ? { ...doc, background: { kind: "color", color: "#ffffff" } } : doc;
  renderDoc(g, view, { scale: size.scale });
  for (const quality of [0.82, 0.6, 0.4]) {
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1] ?? "";
    if (data && data.length <= 600000) return data;
  }
  throw new Error("Design too large to send");
}
