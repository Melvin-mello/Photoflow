import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { findPreset } from "@/lib/editor/presets";
import { renderDoc } from "@/lib/editor/render";
import type { Layer, TextLayer } from "@/lib/editor/types";
import { useDoc, useEditor } from "@/store/editor";
import { cn } from "@/utils/cn";
import { useCanvasInteractions, type Handle } from "./useCanvasInteractions";
import type { Peer } from "./useCollab";

const HANDLES: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const CURSORS: Record<string, string> = { "-1,-1": "nwse-resize", "1,1": "nwse-resize", "1,-1": "nesw-resize", "-1,1": "nesw-resize", "0,-1": "ns-resize", "0,1": "ns-resize", "-1,0": "ew-resize", "1,0": "ew-resize" };

function Rulers({ zoom, ox, oy, w, h }: { zoom: number; ox: number; oy: number; w: number; h: number }) {
  const step = zoom > 0.6 ? 100 : zoom > 0.25 ? 200 : 500;
  const ticks = (len: number) => Array.from({ length: Math.floor(len / step) + 1 }, (_, i) => i * step);
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute left-0 right-0 top-0 h-5 border-b border-line bg-surface/90 text-[9px] text-muted">{ticks(w).map((t) => <span key={t} className="absolute top-0 border-l border-line pl-0.5" style={{ left: ox + t * zoom }}>{t}</span>)}</div>
      <div aria-hidden className="pointer-events-none absolute bottom-0 left-0 top-0 w-5 border-r border-line bg-surface/90 text-[9px] text-muted">{ticks(h).map((t) => <span key={t} className="absolute left-0 border-t border-line pt-0.5 [writing-mode:vertical-rl]" style={{ top: oy + t * zoom }}>{t}</span>)}</div>
    </>
  );
}

export function EditorCanvas({ peers, onPointer }: { peers: Peer[]; onPointer: (x: number, y: number) => void }) {
  const doc = useDoc();
  const { selection, zoom: zoomState, pan, grid, rulers, safeZone, compare, guides, tool, snap } = useEditor();
  const box = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [tick, setTick] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const pad = rulers ? 56 : 32;
  const fit = Math.max(0.05, Math.min((size.w - pad * 2) / doc.width, (size.h - pad * 2) / doc.height));
  const zoom = zoomState > 0 ? zoomState : fit;
  const { onDown, onMove, onUp, toDoc, setSpace } = useCanvasInteractions(wrap, zoom);

  useEffect(() => {
    const el = cv.current;
    const g = el?.getContext("2d");
    if (!el || !g) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let scale = zoom * dpr;
    scale = Math.min(scale, 3600 / Math.max(doc.width, doc.height));
    el.width = Math.max(1, Math.round(doc.width * scale));
    el.height = Math.max(1, Math.round(doc.height * scale));
    renderDoc(g, doc, { scale, original: compare, onLoad: () => setTick((t) => t + 1) });
  }, [doc, zoom, compare, tick]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.code === "Space" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) { setSpace(true); } };
    const up = (e: KeyboardEvent) => { if (e.code === "Space") setSpace(false); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [setSpace]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const st = useEditor.getState();
      if (e.ctrlKey || e.metaKey) st.set({ zoom: Math.max(0.05, Math.min(8, zoom * (e.deltaY < 0 ? 1.1 : 0.9))) });
      else st.set({ pan: { x: st.pan.x - e.deltaX, y: st.pan.y - e.deltaY } });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoom]);

  const selected = doc.layers.filter((l) => selection.includes(l.id));
  const single = selected.length === 1 ? selected[0] : null;
  const preset = safeZone ? findPreset(safeZone) : undefined;
  const W = doc.width * zoom, H = doc.height * zoom;
  const ox = (size.w - W) / 2 + pan.x, oy = (size.h - H) / 2 + pan.y;
  const editLayer = editing ? (doc.layers.find((l) => l.id === editing && l.type === "text") as TextLayer | undefined) : undefined;
  const cursor = tool === "draw" || tool === "retouch" ? "crosshair" : "default";

  const rectStyle = (l: Layer) => ({ left: l.x * zoom, top: l.y * zoom, width: l.w * zoom, height: l.h * zoom, transform: `rotate(${l.rotation}deg)` });

  return (
    <div ref={box} className="relative h-full w-full touch-none select-none overflow-hidden bg-surface-2 [background-image:radial-gradient(var(--c-line)_1px,transparent_1px)] [background-size:18px_18px]" style={{ cursor }}
      onPointerDown={(e) => onDown(e)} onPointerMove={(e) => { onMove(e); const p = toDoc(e); onPointerMove(p.x, p.y); }} onPointerUp={onUp} onPointerCancel={onUp}
      onDoubleClick={(e) => { const p = toDoc(e); const t = [...doc.layers].reverse().find((l) => l.type === "text" && l.visible && p.x >= l.x && p.x <= l.x + l.w && p.y >= l.y && p.y <= l.y + l.h); if (t) { useEditor.getState().select([t.id]); setEditing(t.id); } }}>
      <div ref={wrap} className="absolute shadow-lift" style={{ left: ox, top: oy, width: W, height: H }}>
        {doc.background.kind === "transparent" && <div aria-hidden className="checker absolute inset-0" />}
        <canvas ref={cv} role="img" aria-label={`Canvas preview of ${doc.name}, ${doc.width} by ${doc.height} pixels`} className="absolute inset-0 h-full w-full" />
        {grid && <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: "linear-gradient(to right, rgba(139,115,255,.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(139,115,255,.35) 1px, transparent 1px)", backgroundSize: `${50 * zoom}px ${50 * zoom}px` }} />}
        {preset?.safe && <div aria-hidden className="pointer-events-none absolute inset-0"><div className="absolute inset-0 bg-black/25" style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0, ${preset.safe[3] * 100}% ${preset.safe[0] * 100}%, ${preset.safe[3] * 100}% ${(1 - preset.safe[2]) * 100}%, ${(1 - preset.safe[1]) * 100}% ${(1 - preset.safe[2]) * 100}%, ${(1 - preset.safe[1]) * 100}% ${preset.safe[0] * 100}%, ${preset.safe[3] * 100}% ${preset.safe[0] * 100}%)` }} /><div className="absolute border-2 border-dashed border-white/80" style={{ left: `${preset.safe[3] * 100}%`, top: `${preset.safe[0] * 100}%`, right: `${preset.safe[1] * 100}%`, bottom: `${preset.safe[2] * 100}%` }} /></div>}
        {guides.map((g, i) => <div key={i} aria-hidden className="pointer-events-none absolute bg-accent" style={g.axis === "x" ? { left: g.pos * zoom, top: 0, bottom: 0, width: 1 } : { top: g.pos * zoom, left: 0, right: 0, height: 1 }} />)}
        {tool !== "draw" && selected.filter((l) => l.visible && l.type !== "overlay" && l.type !== "draw").map((l) => (
          <div key={l.id} aria-hidden className="pointer-events-none absolute border-2 border-brand" style={rectStyle(l)}>
            {single?.id === l.id && !l.locked && tool !== "retouch" && (
              <>
                {HANDLES.map(([hx, hy]) => (
                  <span key={`${hx}${hy}`} onPointerDown={(e) => { e.stopPropagation(); onDown(e, [hx, hy] as Handle); }} onPointerMove={onMove} onPointerUp={onUp} className="pointer-events-auto absolute h-3 w-3 rounded-sm border-2 border-brand bg-white" style={{ left: `calc(${(hx + 1) * 50}% - 6px)`, top: `calc(${(hy + 1) * 50}% - 6px)`, cursor: CURSORS[`${hx},${hy}`] }} />
                ))}
                <span onPointerDown={(e) => { e.stopPropagation(); onDown(e, "rotate"); }} onPointerMove={onMove} onPointerUp={onUp} className="pointer-events-auto absolute left-1/2 h-4 w-4 -translate-x-1/2 cursor-grab rounded-full border-2 border-brand bg-white" style={{ top: -28 }} />
              </>
            )}
          </div>
        ))}
        {peers.map((p) => <div key={p.id} aria-hidden className="pointer-events-none absolute z-10 transition-all duration-75" style={{ left: p.x * zoom, top: p.y * zoom }}><svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 1l5 13 2-5 5-2z" fill={p.color} /></svg><span className="ml-3 rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: p.color }}>{p.name}</span></div>)}
        {editLayer && (
          <textarea autoFocus aria-label="Edit text" value={editLayer.text} onChange={(e) => useEditor.getState().updateLayer<TextLayer>(editLayer.id, { text: e.target.value.replace(/[<>]/g, "") }, `text:${editLayer.id}`)} onBlur={() => setEditing(null)} onKeyDown={(e) => e.key === "Escape" && setEditing(null)} onPointerDown={(e) => e.stopPropagation()}
            className={cn("absolute resize-none overflow-hidden border-2 border-dashed border-accent bg-black/40 p-0 text-white outline-none")} style={{ ...rectStyle(editLayer), fontFamily: `"${editLayer.font}"`, fontSize: editLayer.size * zoom, fontWeight: editLayer.weight, lineHeight: editLayer.lineHeight, textAlign: editLayer.align, letterSpacing: editLayer.letterSpacing * zoom }} />
        )}
      </div>
      {rulers && <Rulers zoom={zoom} ox={ox} oy={oy} w={doc.width} h={doc.height} />}
      <p className="pointer-events-none absolute bottom-2 left-3 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-muted shadow-soft">{doc.width}×{doc.height} · {Math.round(zoom * 100)}%{snap ? " · snap" : ""}</p>
    </div>
  );

  function onPointerMove(x: number, y: number) { onPointer(x, y); }
}
