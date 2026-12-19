import { useEffect, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Plus, Trash2, Underline } from "lucide-react";
import { createOverlayLayer, createShapeLayer, createStickerLayer, createTextLayer } from "@/lib/editor/defaults";
import { extractPalette } from "@/lib/editor/palette";
import { OVERLAYS } from "@/lib/editor/shapes";
import { EMOJI, FONTS, STICKERS, TEXT_PRESETS } from "@/lib/editor/stickers";
import { measureTextHeight } from "@/lib/editor/text";
import type { DrawLayer, Frame, ImageLayer, ShapeKind, TextLayer } from "@/lib/editor/types";
import { useDoc, useEditor, useSelectedLayer } from "@/store/editor";
import { MiniSelect, Slider, Switch } from "@/components/ui/form";
import { Tabs } from "@/components/ui/misc";
import { cn } from "@/utils/cn";
import { Chip, ColorField, NeedPhoto, Section, Swatches, btn } from "./ui";

export function usePalette(): string[] {
  const doc = useDoc();
  const src = doc.layers.find((l): l is ImageLayer => l.type === "image")?.src;
  const [p, setP] = useState<string[]>([]);
  useEffect(() => { if (src) void extractPalette(src).then(setP); else setP([]); }, [src]);
  return p;
}

export function TextPanel() {
  const doc = useDoc();
  const sel = useSelectedLayer();
  const palette = usePalette();
  const l = sel && sel.type === "text" ? sel : null;
  const add = (text: string, patch: Partial<TextLayer> = {}) => {
    const t = createTextLayer(text, doc.width, doc.height, patch);
    t.h = measureTextHeight(t);
    useEditor.getState().addLayer(t);
  };
  const up = (patch: Partial<TextLayer>, key?: string) => l && useEditor.getState().updateLayer<TextLayer>(l.id, patch, key ? `t:${key}` : null);
  return (
    <div>
      <button type="button" className={cn(btn, "mb-3 w-full !bg-brand !text-brand-fg")} onClick={() => add("Your text")}><Plus className="h-4 w-4" aria-hidden />Add text</button>
      <Section title="Presets"><div className="grid grid-cols-2 gap-2">{TEXT_PRESETS.map((p) => <button key={p.name} type="button" className="rounded-xl border-2 border-line bg-surface-2 p-3 text-xs font-bold transition-colors hover:border-brand" onClick={() => add(p.text, p.patch as Partial<TextLayer>)}>{p.name}</button>)}</div></Section>
      {!l ? <NeedPhoto text="Select a text layer to style it, or double-click text on the canvas to edit." /> : (
        <>
          <Section title="Content"><label className="block text-xs font-medium">Text<textarea value={l.text} maxLength={500} onChange={(e) => up({ text: e.target.value.replace(/[<>]/g, "") }, "text")} className="mt-1 min-h-16 w-full rounded-xl border border-line bg-surface p-2 text-sm" /></label>
            <label className="block text-xs font-medium">Font<MiniSelect className="mt-1 w-full" value={l.font} onChange={(e) => up({ font: e.target.value })} aria-label="Font">{FONTS.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}</MiniSelect></label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" aria-label="Bold" aria-pressed={l.weight >= 700} className={cn(btn, l.weight >= 700 && "!border-brand")} onClick={() => up({ weight: l.weight >= 700 ? 400 : 700 })}><Bold className="h-4 w-4" /></button>
              <button type="button" aria-label="Italic" aria-pressed={l.italic} className={cn(btn, l.italic && "!border-brand")} onClick={() => up({ italic: !l.italic })}><Italic className="h-4 w-4" /></button>
              <button type="button" aria-label="Underline" aria-pressed={l.underline} className={cn(btn, l.underline && "!border-brand")} onClick={() => up({ underline: !l.underline })}><Underline className="h-4 w-4" /></button>
              <button type="button" aria-label="Uppercase" aria-pressed={l.uppercase} className={cn(btn, l.uppercase && "!border-brand")} onClick={() => up({ uppercase: !l.uppercase })}>Aa</button>
              {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([a, I]) => <button key={a} type="button" aria-label={`Align ${a}`} aria-pressed={l.align === a} className={cn(btn, l.align === a && "!border-brand")} onClick={() => up({ align: a })}><I className="h-4 w-4" /></button>)}
            </div></Section>
          <Section title="Type">
            <Slider label="Size" min={8} max={400} value={Math.round(l.size)} onChange={(v) => up({ size: v }, "size")} />
            <Slider label="Weight" min={100} max={900} step={100} value={l.weight} onChange={(v) => up({ weight: v }, "weight")} />
            <Slider label="Letter spacing" min={-5} max={40} value={l.letterSpacing} onChange={(v) => up({ letterSpacing: v }, "ls")} />
            <Slider label="Line height" min={0.7} max={2.5} step={0.05} value={l.lineHeight} onChange={(v) => up({ lineHeight: v }, "lh")} />
            <Slider label="Curve" min={-100} max={100} value={l.curve} onChange={(v) => up({ curve: v }, "curve")} /></Section>
          <Section title="Colour">
            <ColorField label="Text colour" value={l.color.slice(0, 7)} onChange={(v) => up({ color: v, gradient: null }, "color")} />
            {palette.length > 0 && <div><p className="mb-1 text-[11px] text-muted">From your photo</p><Swatches colors={palette} onPick={(c) => up({ color: c, gradient: null })} /></div>}
            <Switch label="Gradient fill" checked={Boolean(l.gradient)} onChange={(v) => up({ gradient: v ? { from: "#ffb703", to: "#ff4f8b", angle: 90 } : null })} />
            {l.gradient && <><ColorField label="From" value={l.gradient.from} onChange={(v) => up({ gradient: { ...l.gradient!, from: v } }, "g1")} /><ColorField label="To" value={l.gradient.to} onChange={(v) => up({ gradient: { ...l.gradient!, to: v } }, "g2")} /><Slider label="Angle" min={0} max={360} value={l.gradient.angle} onChange={(v) => up({ gradient: { ...l.gradient!, angle: v } }, "ga")} /></>}</Section>
          <Section title="Outline, shadow & pill">
            <Switch label="Outline" checked={Boolean(l.stroke)} onChange={(v) => up({ stroke: v ? { width: 3, color: "#000000" } : null })} />
            {l.stroke && <><Slider label="Outline width" min={1} max={20} value={l.stroke.width} onChange={(v) => up({ stroke: { ...l.stroke!, width: v } }, "sw")} /><ColorField label="Outline colour" value={l.stroke.color} onChange={(v) => up({ stroke: { ...l.stroke!, color: v } }, "sc")} /></>}
            <Switch label="Shadow" checked={Boolean(l.textShadow)} onChange={(v) => up({ textShadow: v ? { color: "#00000099", blur: 12, x: 0, y: 4 } : null })} />
            {l.textShadow && <><Slider label="Blur" min={0} max={60} value={l.textShadow.blur} onChange={(v) => up({ textShadow: { ...l.textShadow!, blur: v } }, "sb")} /><ColorField label="Shadow colour" value={l.textShadow.color.slice(0, 7)} onChange={(v) => up({ textShadow: { ...l.textShadow!, color: v } }, "ssc")} /></>}
            <Switch label="Background pill" checked={Boolean(l.pill)} onChange={(v) => up({ pill: v ? { color: "#ffffff", padding: 24, radius: 999 } : null })} />
            {l.pill && <><ColorField label="Pill colour" value={l.pill.color} onChange={(v) => up({ pill: { ...l.pill!, color: v } }, "pc")} /><Slider label="Padding" min={0} max={80} value={l.pill.padding} onChange={(v) => up({ pill: { ...l.pill!, padding: v } }, "pp")} /><Slider label="Radius" min={0} max={200} value={l.pill.radius} onChange={(v) => up({ pill: { ...l.pill!, radius: v } }, "pr")} /></>}</Section>
        </>
      )}
    </div>
  );
}

const SHAPES: ShapeKind[] = ["rect", "ellipse", "triangle", "star", "heart", "diamond", "hexagon", "line", "arrow"];
export function StickersPanel() {
  const doc = useDoc();
  const [tab, setTab] = useState<"stickers" | "shapes" | "emoji" | "overlays">("stickers");
  const [cat, setCat] = useState("All");
  const add = useEditor.getState().addLayer;
  const cats = ["All", ...Array.from(new Set(STICKERS.map((s) => s.category)))];
  return (
    <div>
      <Tabs label="Asset type" size="sm" value={tab} onChange={setTab} tabs={[{ id: "stickers", label: "Stickers" }, { id: "shapes", label: "Shapes" }, { id: "emoji", label: "Emoji" }, { id: "overlays", label: "Overlays" }]} className="mb-3" />
      {tab === "stickers" && <><div className="mb-3 flex flex-wrap gap-1.5">{cats.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div><ul className="grid grid-cols-4 gap-2">{STICKERS.filter((s) => cat === "All" || s.category === cat).map((s) => <li key={s.id}><button type="button" aria-label={`Add ${s.name} sticker`} onClick={() => add(createStickerLayer(s.svg, s.name, doc.width, doc.height))} className="aspect-square w-full rounded-xl border-2 border-line bg-surface-2 p-1.5 hover:border-brand"><img alt="" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.svg)}`} className="h-full w-full" /></button></li>)}</ul></>}
      {tab === "shapes" && <ul className="grid grid-cols-3 gap-2">{SHAPES.map((s) => <li key={s}><button type="button" onClick={() => add(createShapeLayer(s, doc.width, doc.height))} className="w-full rounded-xl border-2 border-line bg-surface-2 p-3 text-xs font-bold transition-colors capitalize hover:border-brand">{s}</button></li>)}</ul>}
      {tab === "emoji" && <ul className="grid grid-cols-6 gap-1">{EMOJI.map((e) => <li key={e}><button type="button" aria-label={`Add emoji ${e}`} onClick={() => { const size = Math.round(Math.min(doc.width, doc.height) / 4); add(createTextLayer(e, doc.width, doc.height, { size, w: size * 1.6, h: size * 1.3, font: "Inter" })); }} className="h-10 w-full rounded-lg text-2xl transition-colors hover:bg-ref-green hover:text-ref-ink">{e}</button></li>)}</ul>}
      {tab === "overlays" && <><p className="mb-2 text-xs text-muted">Light leaks and textures. They blend using Screen or Multiply — change it in Layers.</p><ul className="grid grid-cols-2 gap-2">{OVERLAYS.map((o) => <li key={o.id}><button type="button" onClick={() => add(createOverlayLayer(o.id, doc.width, doc.height))} className="w-full rounded-xl border border-line bg-surface-2 p-3 text-xs font-semibold hover:border-brand">{o.label}</button></li>)}</ul></>}
      <SelectedShapeControls />
    </div>
  );
}

function SelectedShapeControls() {
  const l = useSelectedLayer();
  if (!l || (l.type !== "shape" && l.type !== "overlay")) return null;
  const set = useEditor.getState().updateLayer;
  return (
    <div className="mt-4 border-t border-line pt-4">
      {l.type === "shape" ? <Section title="Shape style"><ColorField label="Fill" value={l.fill.slice(0, 7)} onChange={(v) => set(l.id, { fill: v, gradient: null }, "fill")} /><ColorField label="Stroke" value={l.stroke} onChange={(v) => set(l.id, { stroke: v }, "stroke")} /><Slider label="Stroke width" min={0} max={40} value={l.strokeWidth} onChange={(v) => set(l.id, { strokeWidth: v }, "sw")} />{l.shape === "rect" && <Slider label="Corner radius" min={0} max={300} value={l.radius} onChange={(v) => set(l.id, { radius: v }, "rad")} />}</Section>
        : <Section title="Overlay"><Slider label="Intensity" min={0} max={100} value={Math.round(l.intensity * 100)} onChange={(v) => set(l.id, { intensity: v / 100 }, "int")} /></Section>}
    </div>
  );
}

export function DrawPanel() {
  const { draw, set } = useEditor();
  const palette = usePalette();
  const sel = useSelectedLayer();
  return (
    <div>
      <p className="mb-3 rounded-xl bg-brand-soft p-3 text-xs">Draw directly on the canvas. Strokes live on their own layer, so you can move, hide or blend them.</p>
      <Section title="Tool"><div className="flex gap-1.5">{(["brush", "highlighter", "eraser"] as const).map((m) => <Chip key={m} active={draw.mode === m} onClick={() => set({ draw: { ...draw, mode: m } })} className="capitalize">{m}</Chip>)}</div></Section>
      <Section title="Brush">
        <Slider label="Size" min={1} max={200} value={draw.size} onChange={(v) => set({ draw: { ...draw, size: v } })} />
        <Slider label="Opacity" min={5} max={100} value={Math.round(draw.opacity * 100)} onChange={(v) => set({ draw: { ...draw, opacity: v / 100 } })} format={(v) => `${v}%`} />
        <ColorField label="Colour" value={draw.color} onChange={(v) => set({ draw: { ...draw, color: v } })} />
        {palette.length > 0 && <Swatches colors={palette} onPick={(c) => set({ draw: { ...draw, color: c } })} />}</Section>
      {sel?.type === "draw" && <button type="button" className={cn(btn, "w-full")} onClick={() => useEditor.getState().updateLayer<DrawLayer>(sel.id, { strokes: [] })}><Trash2 className="h-4 w-4" aria-hidden />Clear drawing</button>}
    </div>
  );
}

const FRAMES: { id: Frame["kind"]; label: string }[] = [{ id: "none", label: "None" }, { id: "solid", label: "Solid" }, { id: "rounded", label: "Rounded" }, { id: "gradient", label: "Gradient" }, { id: "pattern", label: "Pattern" }, { id: "shadow", label: "Inner shadow" }, { id: "polaroid", label: "Polaroid" }, { id: "film", label: "Film strip" }];
export function FramesPanel() {
  const doc = useDoc();
  const img = useSelectedLayer();
  const f = doc.frame;
  const set = (patch: Partial<Frame>, key?: string) => useEditor.getState().updateDoc((d) => ({ ...d, frame: { ...d.frame, ...patch } }), key ? `frame:${key}` : null);
  return (
    <div>
      <Section title="Frame"><div className="grid grid-cols-2 gap-1.5">{FRAMES.map((x) => <Chip key={x.id} active={f.kind === x.id} onClick={() => set({ kind: x.id })}>{x.label}</Chip>)}</div></Section>
      {f.kind !== "none" && <Section title="Style">
        <Slider label="Thickness" min={4} max={200} value={f.thickness} onChange={(v) => set({ thickness: v }, "t")} />
        {(f.kind === "rounded") && <Slider label="Corner radius" min={0} max={200} value={f.radius} onChange={(v) => set({ radius: v }, "r")} />}
        <ColorField label={f.kind === "film" ? "Hole colour" : "Colour"} value={f.color} onChange={(v) => set({ color: v }, "c")} />
        {["gradient", "pattern", "film"].includes(f.kind) && <ColorField label="Second colour" value={f.color2} onChange={(v) => set({ color2: v }, "c2")} />}
        {f.kind === "pattern" && <div className="flex gap-1.5">{(["stripes", "dots", "checks", "zigzag"] as const).map((p) => <Chip key={p} active={f.pattern === p} onClick={() => set({ pattern: p })}>{p}</Chip>)}</div>}</Section>}
      {img?.type === "image" && <Section title="Photo border & corners">
        <Slider label="Corner radius" min={0} max={400} value={img.radius} onChange={(v) => useEditor.getState().updateLayer<ImageLayer>(img.id, { radius: v }, "iradius")} />
        <Slider label="Border width" min={0} max={60} value={img.border?.width ?? 0} onChange={(v) => useEditor.getState().updateLayer<ImageLayer>(img.id, { border: { width: v, color: img.border?.color ?? "#ffffff" } }, "iborder")} />
        {img.border && img.border.width > 0 && <ColorField label="Border colour" value={img.border.color} onChange={(v) => useEditor.getState().updateLayer<ImageLayer>(img.id, { border: { width: img.border?.width ?? 0, color: v } }, "ibc")} />}
        <Switch label="Drop shadow" checked={Boolean(img.shadow)} onChange={(v) => useEditor.getState().updateLayer(img.id, { shadow: v ? { color: "#00000066", blur: 30, x: 0, y: 12 } : null })} /></Section>}
    </div>
  );
}

