import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, FlipHorizontal, FlipVertical, Group, Lock, LockOpen, RotateCw, Trash2, Ungroup } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { LAYOUTS } from "@/lib/editor/collage";
import { fileToDataUrl, importImageFile, validateImageFile } from "@/lib/editor/images";
import { CROP_RATIOS, MAGIC_RESIZE_DEFAULTS, PLATFORMS, SIZE_PRESETS } from "@/lib/editor/presets";
import { resizeDoc } from "@/lib/editor/resize";
import { exportDoc } from "@/lib/editor/render";
import { MASK_SHAPES } from "@/lib/editor/shapes";
import type { BlendMode, Layer, ImageLayer } from "@/lib/editor/types";
import { createZip, downloadBlob } from "@/lib/editor/zip";
import { useDoc, useEditor, useSelectedLayer } from "@/store/editor";
import { Input, MiniSelect, Slider, Switch } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { Tabs } from "@/components/ui/misc";
import { cn } from "@/utils/cn";
import { usePalette } from "./DesignPanels";
import { Chip, ColorField, NeedPhoto, Section, Swatches, btn, pickFiles, usePhoto } from "./ui";

export function CropPanel() {
  const doc = useDoc();
  const img = usePhoto();
  const { toast } = useToast();
  const [platform, setPlatform] = useState("Instagram");
  const [custom, setCustom] = useState({ w: doc.width, h: doc.height });
  const [picked, setPicked] = useState<string[]>([...MAGIC_RESIZE_DEFAULTS]);
  const [busy, setBusy] = useState(false);
  const st = useEditor.getState();
  const upd = (patch: Partial<ImageLayer>, key?: string) => img && st.updateLayer<ImageLayer>(img.id, patch, key ? `crop:${key}` : null);

  const setRatio = (r: number | null) => {
    if (!img || r === null) return;
    const area = img.w * img.h;
    let w = Math.sqrt(area * r), h = w / r;
    const k = Math.min(1, doc.width / w, doc.height / h);
    w *= k; h *= k;
    const cx = img.x + img.w / 2, cy = img.y + img.h / 2;
    upd({ x: cx - w / 2, y: cy - h / 2, w, h, offsetX: 0, offsetY: 0 });
  };
  const resizeTo = (w: number, h: number, platformId?: string) => { useEditor.getState().setDoc({ ...resizeDoc(useEditor.getState().history.present, w, h), platform: platformId }); useEditor.getState().set({ zoom: 0 }); };

  const magic = async () => {
    setBusy(true);
    try {
      const files = [];
      for (const id of picked) {
        const p = SIZE_PRESETS.find((x) => x.id === id);
        if (p) files.push({ name: `${doc.name.replace(/\W+/g, "-")}-${p.id}-${p.width}x${p.height}.png`, blob: await exportDoc(resizeDoc(doc, p.width, p.height), { format: "png", quality: 1, scale: 1, transparent: false }) });
      }
      downloadBlob(await createZip(files), `${doc.name.replace(/\W+/g, "-")}-magic-resize.zip`);
      toast(`Exported ${files.length} sizes`);
    } catch (e) { toast(e instanceof Error ? e.message : "Export failed", "error"); }
    setBusy(false);
  };

  return (
    <div>
      <Section title="Canvas size">
        <Tabs label="Platform" size="sm" value={platform} onChange={setPlatform} tabs={[...PLATFORMS, "Custom"].map((p) => ({ id: p, label: p }))} />
        {platform === "Custom" ? <div className="flex items-end gap-2"><Input label="W" type="number" min={64} max={8000} value={custom.w} onChange={(e) => setCustom({ ...custom, w: Number(e.target.value) })} /><Input label="H" type="number" min={64} max={8000} value={custom.h} onChange={(e) => setCustom({ ...custom, h: Number(e.target.value) })} /><button type="button" className={cn(btn, "h-11")} onClick={() => resizeTo(Math.min(8000, Math.max(64, custom.w)), Math.min(8000, Math.max(64, custom.h)))}>Apply</button></div>
          : <ul className="grid grid-cols-2 gap-1.5">{SIZE_PRESETS.filter((p) => p.platform === platform).map((p) => <li key={p.id}><button type="button" aria-pressed={doc.platform === p.id} onClick={() => resizeTo(p.width, p.height, p.id)} className={cn("w-full rounded-xl border p-2 text-left text-xs", doc.platform === p.id ? "border-brand bg-brand-soft" : "border-line bg-surface text-fg hover:bg-ref-green hover:text-ref-ink")}><span className="block font-semibold">{p.name}</span><span className="text-muted">{p.width}×{p.height}</span></button></li>)}</ul>}
        <p className="text-[11px] text-muted">Smart reflow: layers keep their relative positions and proportions.</p></Section>
      <Section title="Magic Resize"><p className="text-xs text-muted">Convert this design to several sizes at once and download a ZIP.</p>
        <div className="flex flex-wrap gap-1.5">{SIZE_PRESETS.filter((p) => p.platform !== "Print" || p.id === "a4").map((p) => <Chip key={p.id} active={picked.includes(p.id)} onClick={() => setPicked((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}>{p.platform} {p.name.split(" ")[0]}</Chip>)}</div>
        <button type="button" disabled={busy || picked.length === 0} onClick={magic} className={cn(btn, "w-full !bg-brand !text-brand-fg")}>{busy ? "Exporting…" : `Export ${picked.length} sizes (ZIP)`}</button></Section>
      {!img ? <NeedPhoto text="Select a photo to crop, straighten or flip it." /> : (
        <>
          <Section title="Crop ratio"><div className="flex flex-wrap gap-1.5">{CROP_RATIOS.map((c) => <Chip key={c.id} onClick={() => setRatio(c.ratio)}>{c.label}</Chip>)}</div></Section>
          <Section title="Transform">
            <div className="flex flex-wrap gap-1.5"><button type="button" className={btn} onClick={() => upd({ rotation: (img.rotation + 90) % 360 })}><RotateCw className="h-4 w-4" aria-hidden />Rotate 90°</button><button type="button" className={btn} onClick={() => upd({ flipX: !img.flipX })}><FlipHorizontal className="h-4 w-4" aria-hidden />Flip H</button><button type="button" className={btn} onClick={() => upd({ flipY: !img.flipY })}><FlipVertical className="h-4 w-4" aria-hidden />Flip V</button></div>
            <Slider label="Straighten" min={-45} max={45} step={0.5} value={img.straighten} onChange={(v) => upd({ straighten: v }, "str")} format={(v) => `${v}°`} />
            <Slider label="Zoom" min={1} max={4} step={0.01} value={img.zoom} onChange={(v) => upd({ zoom: v }, "zoom")} format={(v) => `${v.toFixed(2)}×`} />
            <Slider label="Position X" min={-1} max={1} step={0.01} value={img.offsetX} onChange={(v) => upd({ offsetX: v }, "ox")} />
            <Slider label="Position Y" min={-1} max={1} step={0.01} value={img.offsetY} onChange={(v) => upd({ offsetY: v }, "oy")} />
            <div className="flex gap-1.5">{(["cover", "contain"] as const).map((f) => <Chip key={f} active={img.fit === f} onClick={() => upd({ fit: f })}>Fill: {f}</Chip>)}</div></Section>
        </>
      )}
    </div>
  );
}

export function CollagePanel() {
  const doc = useDoc();
  const sel = useSelectedLayer();
  const { toast } = useToast();
  const [count, setCount] = useState(doc.collage ? LAYOUTS.find((l) => l.id === doc.collage?.layoutId)?.count ?? 4 : 4);
  const c = doc.collage;
  const set = useEditor.getState().setCollage;
  const bg = doc.background.kind === "color" ? doc.background.color : "#ffffff";
  return (
    <div>
      <Section title={`Layouts · ${LAYOUTS.length} available`}>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">{[2, 3, 4, 5, 6, 7, 8, 9].map((n) => <Chip key={n} active={count === n} onClick={() => setCount(n)}>{n} photos</Chip>)}</div>
        <ul className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto pr-1 scroll-thin">{LAYOUTS.filter((l) => l.count === count).map((l) => (
          <li key={l.id}><button type="button" aria-label={l.name} aria-pressed={c?.layoutId === l.id} onClick={() => set({ layoutId: l.id })} className={cn("block aspect-square w-full rounded-lg border-2 bg-surface-2 p-0.5", c?.layoutId === l.id ? "border-brand" : "border-transparent hover:border-line")}>
            <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>{l.cells.map(([x, y, w, h], i) => <rect key={i} x={x * 100 + 1.5} y={y * 100 + 1.5} width={w * 100 - 3} height={h * 100 - 3} rx="4" fill="var(--c-brand)" opacity={0.35 + (i % 3) * 0.2} />)}</svg></button></li>))}</ul></Section>
      {c ? (
        <>
          <Section title="Spacing">
            <Slider label="Gutter" min={0} max={80} value={c.gutter} onChange={(v) => set({ gutter: v })} />
            <Slider label="Outer padding" min={0} max={120} value={c.padding} onChange={(v) => set({ padding: v })} />
            <Slider label="Corner radius" min={0} max={120} value={c.radius} onChange={(v) => set({ radius: v })} />
            <ColorField label="Background" value={bg} onChange={(v) => useEditor.getState().updateDoc((d) => ({ ...d, background: { kind: "color", color: v } }), "bg")} /></Section>
          <Section title="Photos"><p className="text-xs text-muted">Click a cell to select it. Drag one cell onto another to swap photos.</p>
            <button type="button" className={cn(btn, "w-full")} onClick={async () => {
              const files = await pickFiles("image/png,image/jpeg,image/webp,image/gif", true);
              const items = [];
              for (const f of files) { const err = validateImageFile(f); if (err) { toast(err, "error"); continue; } const r = await importImageFile(f); items.push({ src: r.src, w: r.w, h: r.h, name: f.name }); }
              useEditor.getState().importImages(items);
            }}>{sel?.type === "image" ? "Replace from selected cell…" : "Add photos from device…"}</button>
            <button type="button" className={cn(btn, "w-full")} onClick={() => useEditor.getState().updateDoc((d) => ({ ...d, collage: null }))}>Release layout (keep photos free)</button></Section>
        </>
      ) : <p className="text-xs text-muted">Pick a layout to start your collage. Sample photos fill the cells until you add yours.</p>}
    </div>
  );
}

export function featherImage(src: string, px: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext("2d");
      if (!g) return reject(new Error("Canvas unavailable"));
      g.filter = `blur(${px}px)`;
      g.drawImage(im, 0, 0);
      resolve(c.toDataURL("image/png"));
    };
    im.onerror = () => reject(new Error("Could not load image"));
    im.src = src;
  });
}

export function BackgroundPanel() {
  const doc = useDoc();
  const img = usePhoto();
  const palette = usePalette();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [feather, setFeather] = useState(2);
  const bg = doc.background;
  const setBg = (b: typeof bg, key?: string) => useEditor.getState().updateDoc((d) => ({ ...d, background: b }), key ? `bg:${key}` : null);
  return (
    <div>
      <Section title="Remove background">
        {!img ? <NeedPhoto /> : (
          <>
            <button type="button" disabled={busy} className={cn(btn, "w-full !bg-brand !text-brand-fg")} onClick={async () => { setBusy(true); try { const out = await adapters.ai.removeBackground(img.src); useEditor.getState().updateLayer<ImageLayer>(img.id, { src: out, originalSrc: img.originalSrc ?? img.src }); toast("Background removed"); } catch { toast("Could not remove the background", "error"); } setBusy(false); }}>{busy ? "Cutting out…" : "Remove background"}</button>
            <Slider label="Feather edges" min={0} max={12} step={0.5} value={feather} onChange={setFeather} format={(v) => `${v}px`} />
            <div className="flex gap-1.5"><button type="button" className={btn} disabled={!img.originalSrc} onClick={async () => useEditor.getState().updateLayer<ImageLayer>(img.id, { src: await featherImage(img.src, feather) })}>Apply feather</button><button type="button" className={btn} disabled={!img.originalSrc} onClick={() => useEditor.getState().updateLayer<ImageLayer>(img.id, { src: img.originalSrc ?? img.src, originalSrc: undefined })}>Restore original</button></div>
            <p className="text-[11px] text-muted">Built-in model works best on plain backdrops. Plug in an ONNX model in <code>AIAdapter.removeBackground</code>.</p>
          </>
        )}</Section>
      <Section title="Canvas background">
        <div className="flex flex-wrap gap-1.5">{([["color", "Colour"], ["gradient", "Gradient"], ["blur", "Blur"], ["image", "Image"], ["transparent", "Transparent"]] as const).map(([k, l]) => <Chip key={k} active={bg.kind === k} onClick={() => {
          if (k === "color") setBg({ kind: "color", color: "#ffffff" }); else if (k === "gradient") setBg({ kind: "gradient", from: "#5b3df5", to: "#ff4f8b", angle: 135 }); else if (k === "blur") setBg({ kind: "blur", amount: 40 }); else if (k === "transparent") setBg({ kind: "transparent" });
          else void pickFiles("image/*").then(async ([f]) => { if (f) { const err = validateImageFile(f); err ? toast(err, "error") : setBg({ kind: "image", src: await fileToDataUrl(f) }); } });
        }}>{l}</Chip>)}</div>
        {bg.kind === "color" && <ColorField label="Colour" value={bg.color} onChange={(v) => setBg({ kind: "color", color: v }, "c")} />}
        {bg.kind === "gradient" && <><ColorField label="From" value={bg.from} onChange={(v) => setBg({ ...bg, from: v }, "g1")} /><ColorField label="To" value={bg.to} onChange={(v) => setBg({ ...bg, to: v }, "g2")} /><Slider label="Angle" min={0} max={360} value={bg.angle} onChange={(v) => setBg({ ...bg, angle: v }, "ga")} /></>}
        {bg.kind === "blur" && <Slider label="Blur amount" min={0} max={100} value={bg.amount} onChange={(v) => setBg({ kind: "blur", amount: v }, "ba")} />}
        {palette.length > 0 && <div><p className="mb-1 text-[11px] text-muted">Palette from your photo</p><Swatches colors={palette} onPick={(c) => setBg({ kind: "color", color: c })} /></div>}</Section>
    </div>
  );
}

const BLENDS: BlendMode[] = ["source-over", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue", "saturation", "color", "luminosity"];

export function LayersPanel() {
  const doc = useDoc();
  const { selection } = useEditor();
  const sel = useSelectedLayer();
  const st = useEditor.getState();
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const rows = doc.layers.map((l, i) => ({ l, i })).reverse();
  const icon = (l: Layer) => ({ image: "🖼", text: "T", shape: "◼", sticker: "★", overlay: "✨", draw: "✎" })[l.type];
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        <button type="button" className={btn} disabled={!sel} onClick={() => st.duplicateLayers(selection)}><Copy className="h-4 w-4" aria-hidden />Duplicate</button>
        <button type="button" className={btn} disabled={selection.length < 2} onClick={() => st.group()}><Group className="h-4 w-4" aria-hidden />Group</button>
        <button type="button" className={btn} disabled={!sel?.groupId} onClick={() => st.ungroup()}><Ungroup className="h-4 w-4" aria-hidden />Ungroup</button>
        <button type="button" className={cn(btn, "!text-danger")} disabled={!sel} onClick={() => st.removeLayers(selection)}><Trash2 className="h-4 w-4" aria-hidden />Delete</button>
      </div>
      <ul aria-label="Layers" className="space-y-1">
        {rows.length === 0 && <li className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">No layers yet. Import a photo or add text.</li>}
        {rows.map(({ l, i }) => (
          <li key={l.id} draggable onDragStart={() => setDragIdx(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragIdx !== null) st.reorder(dragIdx, i); setDragIdx(null); }}
            className={cn("flex items-center gap-1.5 rounded-xl border p-1.5", selection.includes(l.id) ? "border-brand bg-brand-soft" : "border-line bg-surface")}>
            <span aria-hidden className="w-6 text-center text-sm">{icon(l)}</span>
            {renaming === l.id ? <input autoFocus defaultValue={l.name} aria-label="Layer name" className="h-7 min-w-0 flex-1 rounded border border-line bg-bg px-1 text-xs" onBlur={(e) => { st.updateLayer(l.id, { name: e.target.value.replace(/[<>]/g, "") || l.name }); setRenaming(null); }} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
              : <button type="button" className="min-w-0 flex-1 truncate text-left text-xs font-semibold" onClick={(e) => st.select([l.id], e.shiftKey)} onDoubleClick={() => setRenaming(l.id)}>{l.name}{l.groupId && <span className="ml-1 text-[10px] text-muted">(group)</span>}</button>}
            <button type="button" aria-label={l.visible ? "Hide layer" : "Show layer"} className="rounded p-1 hover:bg-surface-2" onClick={() => st.updateLayer(l.id, { visible: !l.visible })}>{l.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-muted" />}</button>
            <button type="button" aria-label={l.locked ? "Unlock layer" : "Lock layer"} className="rounded p-1 hover:bg-surface-2" onClick={() => st.updateLayer(l.id, { locked: !l.locked })}>{l.locked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5 text-muted" />}</button>
            <button type="button" aria-label="Move up" className="rounded p-1 hover:bg-surface-2" onClick={() => st.moveLayer(l.id, "up")}><ArrowUp className="h-3.5 w-3.5" /></button>
            <button type="button" aria-label="Move down" className="rounded p-1 hover:bg-surface-2" onClick={() => st.moveLayer(l.id, "down")}><ArrowDown className="h-3.5 w-3.5" /></button>
          </li>
        ))}
      </ul>
      {sel && (
        <div className="mt-4 border-t border-line pt-4">
          <Section title={`Properties · ${sel.name}`}>
            <Slider label="Opacity" min={0} max={100} value={Math.round(sel.opacity * 100)} onChange={(v) => st.updateLayer(sel.id, { opacity: v / 100 }, "op")} format={(v) => `${v}%`} />
            <label className="block text-xs font-medium">Blend mode<MiniSelect className="mt-1 w-full" aria-label="Blend mode" value={sel.blend} onChange={(e) => st.updateLayer(sel.id, { blend: e.target.value as BlendMode })}>{BLENDS.map((b) => <option key={b} value={b}>{b === "source-over" ? "normal" : b}</option>)}</MiniSelect></label>
            <Slider label="Rotation" min={-180} max={180} value={Math.round(sel.rotation)} onChange={(v) => st.updateLayer(sel.id, { rotation: v }, "rot")} format={(v) => `${v}°`} />
            <div className="flex gap-1.5"><button type="button" className={btn} onClick={() => st.updateLayer(sel.id, { flipX: !sel.flipX })}><FlipHorizontal className="h-4 w-4" aria-hidden />Flip H</button><button type="button" className={btn} onClick={() => st.updateLayer(sel.id, { flipY: !sel.flipY })}><FlipVertical className="h-4 w-4" aria-hidden />Flip V</button></div></Section>
          <Section title="Masks">
            <div className="flex flex-wrap gap-1.5"><Chip active={!sel.mask} onClick={() => st.updateLayer(sel.id, { mask: undefined })}>None</Chip>{MASK_SHAPES.map((m) => <Chip key={m.id} active={sel.mask?.shape === m.id} onClick={() => st.updateLayer(sel.id, { mask: { shape: m.id, invert: sel.mask?.invert ?? false } })}>{m.label}</Chip>)}</div>
            {sel.mask && <Switch label="Invert mask" checked={sel.mask.invert} onChange={(v) => st.updateLayer(sel.id, { mask: { shape: sel.mask?.shape ?? "circle", invert: v } })} />}
            <Switch label="Clip to layer below" description="Shows only where the layer beneath is visible." checked={Boolean(sel.clipToBelow)} onChange={(v) => st.updateLayer(sel.id, { clipToBelow: v })} /></Section>
        </div>
      )}
    </div>
  );
}
