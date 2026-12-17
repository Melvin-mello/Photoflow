import { useCallback, useRef, type PointerEvent as RPointerEvent, type RefObject } from "react";
import { createDrawLayer } from "@/lib/editor/defaults";
import { aabb, clamp, hitTest, snapMove, toLocal, toRad, type Pt } from "@/lib/editor/geometry";
import type { DrawLayer, ImageLayer, Layer, RetouchStroke } from "@/lib/editor/types";
import { useEditor } from "@/store/editor";

export type Handle = [number, number] | "rotate";
type Drag =
  | { kind: "move"; start: Pt; origins: Map<string, { x: number; y: number }>; box: { x: number; y: number; w: number; h: number }; key: string; moved: boolean; cellId?: string }
  | { kind: "resize"; id: string; handle: [number, number]; snap: Layer; key: string }
  | { kind: "rotate"; id: string; key: string }
  | { kind: "pan"; sx: number; sy: number; pan: { x: number; y: number } }
  | { kind: "draw"; layerId: string; key: string }
  | { kind: "retouch"; layerId: string; key: string };

let dragCounter = 0;

/** Map a doc-space point to normalised image coordinates for retouching. */
function imageUV(l: ImageLayer, p: Pt): { u: number; v: number; dw: number } {
  const q = toLocal(l, p);
  const nw = l.natural.w, nh = l.natural.h;
  const base = l.fit === "cover" ? Math.max(l.w / nw, l.h / nh) : Math.min(l.w / nw, l.h / nh);
  const s = base * Math.max(1, l.zoom);
  const dw = nw * s, dh = nh * s;
  const tx = (l.offsetX * Math.max(0, dw - l.w)) / 2, ty = (l.offsetY * Math.max(0, dh - l.h)) / 2;
  return { u: (q.x - tx) / dw + 0.5, v: (q.y - ty) / dh + 0.5, dw };
}

export function useCanvasInteractions(wrapRef: RefObject<HTMLDivElement | null>, zoom: number) {
  const drag = useRef<Drag | null>(null);
  const spaceDown = useRef(false);

  const toDoc = useCallback((e: { clientX: number; clientY: number }): Pt => {
    const r = wrapRef.current?.getBoundingClientRect();
    return r ? { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom } : { x: 0, y: 0 };
  }, [wrapRef, zoom]);

  const onDown = useCallback((e: RPointerEvent<HTMLElement>, handle?: Handle) => {
    const st = useEditor.getState();
    const doc = st.history.present;
    const p = toDoc(e);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const key = `drag${++dragCounter}`;

    if (e.button === 1 || spaceDown.current || (e.button === 0 && e.altKey && st.tool === "select")) {
      drag.current = { kind: "pan", sx: e.clientX, sy: e.clientY, pan: st.pan };
      return;
    }
    if (st.tool === "draw") {
      let layer = doc.layers.find((l): l is DrawLayer => l.id === st.selection[0] && l.type === "draw");
      if (!layer) {
        layer = createDrawLayer(doc.width, doc.height);
        st.addLayer(layer);
      }
      const id = layer.id;
      const stroke = { mode: st.draw.mode, color: st.draw.color, size: st.draw.size, opacity: st.draw.opacity, pts: [[p.x, p.y]] as [number, number][] };
      st.updateLayer<DrawLayer>(id, { strokes: [...layer.strokes, stroke] }, key);
      drag.current = { kind: "draw", layerId: id, key };
      return;
    }
    if (st.tool === "retouch") {
      const l = doc.layers.find((x): x is ImageLayer => x.id === st.selection[0] && x.type === "image") ?? (hitTest(doc, p) as Layer | null);
      if (l && l.type === "image") {
        st.select([l.id]);
        const { u, v, dw } = imageUV(l, p);
        const stroke: RetouchStroke = { tool: st.brush.tool, pts: [[u, v]], size: st.brush.size / 2 / dw };
        st.updateLayer<ImageLayer>(l.id, { retouch: { ...l.retouch, strokes: [...l.retouch.strokes, stroke] } }, key);
        drag.current = { kind: "retouch", layerId: l.id, key };
      }
      return;
    }
    if (handle === "rotate" && st.selection[0]) {
      drag.current = { kind: "rotate", id: st.selection[0], key };
      return;
    }
    if (Array.isArray(handle) && st.selection[0]) {
      const snap = doc.layers.find((l) => l.id === st.selection[0]);
      if (snap) drag.current = { kind: "resize", id: snap.id, handle, snap, key };
      return;
    }
    const hit = hitTest(doc, p);
    if (!hit) {
      if (!e.shiftKey) st.select([]);
      drag.current = { kind: "pan", sx: e.clientX, sy: e.clientY, pan: st.pan };
      return;
    }
    if (!st.selection.includes(hit.id) || e.shiftKey) st.select([hit.id], e.shiftKey);
    const sel = useEditor.getState().selection;
    const layers = doc.layers.filter((l) => sel.includes(l.id) && !l.locked);
    const isCell = hit.type === "image" && hit.cell !== undefined;
    if (layers.length === 0 && !isCell) return;
    const boxes = layers.map(aabb);
    const bx0 = Math.min(...boxes.map((b) => b.x0)), by0 = Math.min(...boxes.map((b) => b.y0));
    drag.current = {
      kind: "move", start: p, key, moved: false, cellId: isCell ? hit.id : undefined,
      origins: new Map(layers.map((l) => [l.id, { x: l.x, y: l.y }])),
      box: { x: bx0, y: by0, w: Math.max(...boxes.map((b) => b.x1)) - bx0, h: Math.max(...boxes.map((b) => b.y1)) - by0 },
    };
  }, [toDoc]);

  const onMove = useCallback((e: RPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const st = useEditor.getState();
    const doc = st.history.present;
    if (d.kind === "pan") { st.set({ pan: { x: d.pan.x + e.clientX - d.sx, y: d.pan.y + e.clientY - d.sy } }); return; }
    const p = toDoc(e);
    if (d.kind === "draw") {
      const l = doc.layers.find((x): x is DrawLayer => x.id === d.layerId && x.type === "draw");
      if (!l) return;
      const strokes = l.strokes.slice();
      const last = strokes[strokes.length - 1];
      strokes[strokes.length - 1] = { ...last, pts: [...last.pts, [p.x, p.y]] };
      st.updateLayer<DrawLayer>(d.layerId, { strokes }, d.key);
    } else if (d.kind === "retouch") {
      const l = doc.layers.find((x): x is ImageLayer => x.id === d.layerId && x.type === "image");
      if (!l) return;
      const strokes = l.retouch.strokes.slice();
      const last = strokes[strokes.length - 1];
      const { u, v } = imageUV(l, p);
      strokes[strokes.length - 1] = { ...last, pts: [...last.pts, [u, v]] };
      st.updateLayer<ImageLayer>(d.layerId, { retouch: { ...l.retouch, strokes } }, d.key);
    } else if (d.kind === "move") {
      const dx = p.x - d.start.x, dy = p.y - d.start.y;
      if (!d.moved && Math.hypot(dx, dy) * zoom < 3) return;
      d.moved = true;
      if (d.cellId) return;
      let ox = dx, oy = dy;
      if (st.snap && !e.metaKey) {
        const s = snapMove(doc, Array.from(d.origins.keys()), { ...d.box, x: d.box.x + dx, y: d.box.y + dy }, 6 / zoom, st.grid ? 50 : 0);
        ox = s.x - d.box.x; oy = s.y - d.box.y;
        st.set({ guides: s.guides });
      }
      st.mapLayers(Array.from(d.origins.keys()), (l) => { const o = d.origins.get(l.id); return o ? { ...l, x: o.x + ox, y: o.y + oy } : l; }, d.key);
    } else if (d.kind === "rotate") {
      const l = doc.layers.find((x) => x.id === d.id);
      if (!l) return;
      let a = (Math.atan2(p.y - (l.y + l.h / 2), p.x - (l.x + l.w / 2)) * 180) / Math.PI + 90;
      a = ((a % 360) + 540) % 360 - 180;
      if (e.shiftKey || Math.abs(a % 45) < 3 || Math.abs(Math.abs(a % 45) - 45) < 3) a = Math.round(a / 45) * 45;
      st.updateLayer(d.id, { rotation: Math.round(a * 10) / 10 }, d.key);
    } else if (d.kind === "resize") {
      const l = d.snap;
      const q = toLocal(l, p);
      const [hx, hy] = d.handle;
      let w = l.w, h = l.h, cxl = 0, cyl = 0;
      if (hx !== 0) { const ax = (-hx * l.w) / 2; w = Math.max(16, hx * (q.x - ax)); cxl = ax + (hx * w) / 2; }
      if (hy !== 0) { const ay = (-hy * l.h) / 2; h = Math.max(16, hy * (q.y - ay)); cyl = ay + (hy * h) / 2; }
      const keepAspect = hx !== 0 && hy !== 0 && (l.type === "image" || l.type === "sticker" || l.type === "text" || e.shiftKey);
      if (keepAspect) {
        const s = Math.max(w / l.w, h / l.h);
        w = l.w * s; h = l.h * s;
        cxl = -hx * l.w / 2 + (hx * w) / 2; cyl = -hy * l.h / 2 + (hy * h) / 2;
      }
      const a = toRad(l.rotation);
      const cx = l.x + l.w / 2 + cxl * Math.cos(a) - cyl * Math.sin(a);
      const cy = l.y + l.h / 2 + cxl * Math.sin(a) + cyl * Math.cos(a);
      const patch: Record<string, unknown> = { x: cx - w / 2, y: cy - h / 2, w, h };
      if (l.type === "text") {
        if (hx !== 0 && hy !== 0) patch.size = l.size * (w / l.w);
        patch.h = hx !== 0 && hy !== 0 ? l.h * (w / l.w) : l.h;
        patch.y = hx !== 0 && hy !== 0 ? patch.y : l.y + (l.h - (patch.h as number)) / 2;
      }
      st.updateLayer(d.id, patch, d.key);
    }
  }, [toDoc, zoom]);

  const onUp = useCallback((e: RPointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    const st = useEditor.getState();
    st.set({ guides: [] });
    if (d?.kind === "move" && d.cellId && d.moved) {
      const doc = st.history.present;
      const target = hitTest(doc, toDoc(e));
      const a = doc.layers.find((l) => l.id === d.cellId);
      if (a && target && target.id !== a.id && a.type === "image" && target.type === "image" && target.cell !== undefined) {
        const swap = (x: ImageLayer, y: ImageLayer): ImageLayer => ({ ...x, src: y.src, originalSrc: y.originalSrc, natural: y.natural, adjustments: y.adjustments, filter: y.filter, retouch: y.retouch, offsetX: y.offsetX, offsetY: y.offsetY, zoom: y.zoom, straighten: y.straighten, alt: y.alt });
        st.updateDoc((dd) => ({ ...dd, layers: dd.layers.map((l) => (l.id === a.id ? swap(a, target) : l.id === target.id ? swap(target, a) : l)) }));
      }
    }
  }, [toDoc]);

  return { onDown, onMove, onUp, toDoc, setSpace: (v: boolean) => { spaceDown.current = v; }, clampZoom: (z: number) => clamp(z, 0.05, 8) };
}
