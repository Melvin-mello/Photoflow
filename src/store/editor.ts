import { create } from "zustand";
import { applyCollage } from "@/lib/editor/collage";
import { createDoc, createImageLayer, fitBox, uid } from "@/lib/editor/defaults";
import type { Guide } from "@/lib/editor/geometry";
import { commit, createHistory, jumpTo, redo, undo, type History } from "@/lib/editor/history";
import { measureTextHeight } from "@/lib/editor/text";
import type { Doc, ImageLayer, Layer, RetouchTool } from "@/lib/editor/types";

export type ToolId = "select" | "adjust" | "filters" | "retouch" | "crop" | "text" | "stickers" | "draw" | "frames" | "collage" | "background" | "layers" | "ai" | "apps" | "history" | "video";
export interface DrawSettings { mode: "brush" | "highlighter" | "eraser"; color: string; size: number; opacity: number }

const TEXT_KEYS = ["text", "size", "font", "weight", "italic", "w", "lineHeight", "letterSpacing", "uppercase"];

interface EditorState {
  history: History<Doc>;
  projectId: string | null;
  selection: string[];
  tool: ToolId;
  zoom: number;
  pan: { x: number; y: number };
  grid: boolean;
  snap: boolean;
  rulers: boolean;
  safeZone: string | null;
  compare: boolean;
  guides: Guide[];
  draw: DrawSettings;
  brush: { tool: RetouchTool; size: number };
  dirty: boolean;
  savedAt: number | null;
  sheetOpen: boolean;

  load: (doc: Doc, projectId: string | null) => void;
  setDoc: (next: Doc, key?: string | null) => void;
  updateDoc: (fn: (d: Doc) => Doc, key?: string | null) => void;
  updateLayer: <T extends Layer = Layer>(id: string, patch: Partial<T>, key?: string | null) => void;
  mapLayers: (ids: string[], fn: (l: Layer) => Layer, key?: string | null) => void;
  addLayer: (layer: Layer, select?: boolean) => void;
  removeLayers: (ids: string[]) => void;
  duplicateLayers: (ids: string[]) => void;
  moveLayer: (id: string, dir: "up" | "down" | "top" | "bottom") => void;
  reorder: (from: number, to: number) => void;
  select: (ids: string[], additive?: boolean) => void;
  group: () => void;
  ungroup: () => void;
  importImages: (items: { src: string; w: number; h: number; name: string }[]) => void;
  setCollage: (patch: Partial<NonNullable<Doc["collage"]>> & { layoutId?: string }) => void;
  undo: () => void;
  redo: () => void;
  jumpTo: (i: number) => void;
  set: (patch: Partial<EditorState>) => void;
  markSaved: () => void;
}

export const useEditor = create<EditorState>((set, get) => ({
  history: createHistory(createDoc(1080, 1080)),
  projectId: null,
  selection: [],
  tool: "select",
  zoom: 1,
  pan: { x: 0, y: 0 },
  grid: false,
  snap: true,
  rulers: false,
  safeZone: null,
  compare: false,
  guides: [],
  draw: { mode: "brush", color: "#ff4f8b", size: 18, opacity: 1 },
  brush: { tool: "blemish", size: 24 },
  dirty: false,
  savedAt: null,
  sheetOpen: true,

  load: (doc, projectId) => set({ history: createHistory(doc), projectId, selection: [], dirty: false, savedAt: null, tool: "select", zoom: 0, pan: { x: 0, y: 0 } }),
  setDoc: (next, key = null) => set((s) => ({ history: commit(s.history, next, key), dirty: true })),
  updateDoc: (fn, key = null) => set((s) => ({ history: commit(s.history, fn(s.history.present), key), dirty: true })),
  updateLayer: (id, patch, key = null) =>
    get().updateDoc((d) => ({
      ...d,
      layers: d.layers.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch } as Layer;
        if (next.type === "text" && Object.keys(patch).some((k) => TEXT_KEYS.includes(k)) && !("h" in patch)) next.h = measureTextHeight(next);
        return next;
      }),
    }), key ?? `layer:${id}:${Object.keys(patch).join(",")}`),
  mapLayers: (ids, fn, key = null) => get().updateDoc((d) => ({ ...d, layers: d.layers.map((l) => (ids.includes(l.id) ? fn(l) : l)) }), key),
  addLayer: (layer, sel = true) => {
    get().updateDoc((d) => ({ ...d, layers: [...d.layers, layer] }));
    if (sel) set({ selection: [layer.id] });
  },
  removeLayers: (ids) => {
    get().updateDoc((d) => ({ ...d, layers: d.layers.filter((l) => !ids.includes(l.id)) }));
    set({ selection: [] });
  },
  duplicateLayers: (ids) => {
    const copies: Layer[] = [];
    get().updateDoc((d) => {
      d.layers.filter((l) => ids.includes(l.id)).forEach((l) => copies.push({ ...l, id: uid("l"), name: `${l.name} copy`, x: l.x + 24, y: l.y + 24, groupId: undefined, cell: undefined } as Layer));
      return { ...d, layers: [...d.layers, ...copies] };
    });
    set({ selection: copies.map((c) => c.id) });
  },
  moveLayer: (id, dir) =>
    get().updateDoc((d) => {
      const i = d.layers.findIndex((l) => l.id === id);
      if (i < 0) return d;
      const j = dir === "up" ? i + 1 : dir === "down" ? i - 1 : dir === "top" ? d.layers.length - 1 : 0;
      if (j < 0 || j >= d.layers.length || j === i) return d;
      const layers = [...d.layers];
      const [it] = layers.splice(i, 1);
      layers.splice(j, 0, it);
      return { ...d, layers };
    }),
  reorder: (from, to) =>
    get().updateDoc((d) => {
      if (from === to || from < 0 || to < 0 || from >= d.layers.length || to >= d.layers.length) return d;
      const layers = [...d.layers];
      const [it] = layers.splice(from, 1);
      layers.splice(to, 0, it);
      return { ...d, layers };
    }),
  select: (ids, additive = false) =>
    set((s) => {
      const doc = s.history.present;
      const expanded = new Set(ids);
      ids.forEach((id) => {
        const gid = doc.layers.find((l) => l.id === id)?.groupId;
        if (gid) doc.layers.filter((l) => l.groupId === gid).forEach((l) => expanded.add(l.id));
      });
      if (!additive) return { selection: Array.from(expanded) };
      const cur = new Set(s.selection);
      expanded.forEach((id) => (cur.has(id) ? cur.delete(id) : cur.add(id)));
      return { selection: Array.from(cur) };
    }),
  group: () => {
    const { selection } = get();
    if (selection.length < 2) return;
    const gid = uid("g");
    get().mapLayers(selection, (l) => ({ ...l, groupId: gid }));
  },
  ungroup: () => get().mapLayers(get().selection, (l) => ({ ...l, groupId: undefined })),
  importImages: (items) => {
    if (items.length === 0) return;
    const d = get().history.present;
    if (d.collage) {
      const cells = d.layers.filter((l): l is ImageLayer => l.type === "image" && l.cell !== undefined).sort((a, b) => (a.cell ?? 0) - (b.cell ?? 0));
      const startAt = Math.max(0, cells.findIndex((c) => get().selection.includes(c.id)));
      let k = 0;
      const repl = new Map<string, (typeof items)[number]>();
      for (let i = startAt; i < cells.length && k < items.length; i++, k++) repl.set(cells[i].id, items[k]);
      get().updateDoc((doc) => ({
        ...doc,
        layers: doc.layers.map((l) => {
          const it = repl.get(l.id);
          return it && l.type === "image" ? { ...l, src: it.src, originalSrc: undefined, natural: { w: it.w, h: it.h }, offsetX: 0, offsetY: 0, zoom: 1 } : l;
        }),
      }));
      return;
    }
    let doc = d;
    if (d.layers.length === 0 && !d.platform) {
      const first = items[0];
      const s = 1080 / Math.max(first.w, first.h);
      doc = { ...doc, width: Math.round(first.w * s), height: Math.round(first.h * s) };
    }
    const layers = items.map((it, i) => {
      const l = createImageLayer(it.src, { w: it.w, h: it.h }, fitBox({ w: it.w, h: it.h }, doc.width, doc.height, items.length > 1 ? 0.6 : 1), it.name);
      if (items.length > 1) { l.x += i * 30; l.y += i * 30; }
      return l;
    });
    get().setDoc({ ...doc, layers: [...doc.layers, ...layers] });
    set({ selection: [layers[layers.length - 1].id], tool: "adjust" });
  },
  setCollage: (patch) => {
    const d = get().history.present;
    const cur = d.collage ?? { layoutId: "L1", gutter: 12, radius: 12, padding: 12 };
    get().setDoc(applyCollage(d, { ...cur, ...patch }), "collage");
    set({ selection: [] });
  },
  undo: () => set((s) => ({ history: undo(s.history), dirty: true })),
  redo: () => set((s) => ({ history: redo(s.history), dirty: true })),
  jumpTo: (i) => set((s) => ({ history: jumpTo(s.history, i), dirty: true })),
  set: (patch) => set(patch),
  markSaved: () => set({ dirty: false, savedAt: Date.now() }),
}));

export const useDoc = (): Doc => useEditor((s) => s.history.present);
export function useSelectedLayer(): Layer | null {
  return useEditor((s) => {
    const id = s.selection[0];
    return id ? s.history.present.layers.find((l) => l.id === id) ?? null : null;
  });
}
export function useSelectedImage(): ImageLayer | null {
  const l = useSelectedLayer();
  return l && l.type === "image" ? l : null;
}
