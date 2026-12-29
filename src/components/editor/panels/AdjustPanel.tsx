import { LumoramaPro } from "./LumoramaPro";
import { useEffect, useRef, useState } from "react";
import { Eye, RotateCcw, Sparkles, Wand2 } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { defaultAdjustments } from "@/lib/editor/defaults";
import { FILTER_CATEGORIES, FILTERS, getFilter } from "@/lib/editor/filterDefs";
import { processPixels } from "@/lib/editor/filters";
import { ensureLoaded, getLoaded } from "@/lib/editor/images";
import { HSL_BANDS, type Adjustments, type FilterDef, type HslBand, type ImageLayer, type NumericAdjustmentKey } from "@/lib/editor/types";
import { useDoc, useEditor } from "@/store/editor";
import { Slider } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { cn } from "@/utils/cn";
import { Chip, NeedPhoto, Section, btn, usePhoto } from "./ui";

const GROUPS: { title: string; items: [NumericAdjustmentKey, string, number, number][] }[] = [
  { title: "Light", items: [["exposure", "Exposure", -100, 100], ["brightness", "Brightness", -100, 100], ["contrast", "Contrast", -100, 100], ["highlights", "Highlights", -100, 100], ["shadows", "Shadows", -100, 100]] },
  { title: "Colour", items: [["saturation", "Saturation", -100, 100], ["vibrance", "Vibrance", -100, 100], ["warmth", "Warmth", -100, 100], ["tint", "Tint", -100, 100], ["hue", "Hue", -180, 180]] },
  { title: "Detail", items: [["sharpness", "Sharpness", 0, 100], ["clarity", "Clarity", -100, 100]] },
  { title: "Effects", items: [["grain", "Grain", 0, 100], ["vignette", "Vignette", -100, 100], ["fade", "Fade", 0, 100]] },
  { title: "Curves", items: [["curveShadows", "Shadows curve", -100, 100], ["curveMid", "Midtones curve", -100, 100], ["curveHighlights", "Highlights curve", -100, 100]] },
];
const BAND_COLORS: Record<HslBand, string> = { red: "#e53935", orange: "#fb8c00", yellow: "#fdd835", green: "#43a047", aqua: "#00acc1", blue: "#1e88e5", purple: "#8e24aa", magenta: "#d81b60" };

export function CompareButton() {
  return (
    <button type="button" className={btn} onPointerDown={() => useEditor.getState().set({ compare: true })} onPointerUp={() => useEditor.getState().set({ compare: false })} onPointerLeave={() => useEditor.getState().set({ compare: false })}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && useEditor.getState().set({ compare: true })} onKeyUp={() => useEditor.getState().set({ compare: false })}><Eye className="h-4 w-4" aria-hidden />Hold to compare</button>
  );
}

function ApplyAll({ from }: { from: ImageLayer }) {
  const { toast } = useToast();
  return <button type="button" className={btn} onClick={() => { const ids = useEditor.getState().history.present.layers.filter((l) => l.type === "image").map((l) => l.id); useEditor.getState().mapLayers(ids, (l) => (l.type === "image" ? { ...l, adjustments: from.adjustments, filter: from.filter } : l)); toast(`Applied to ${ids.length} photo${ids.length === 1 ? "" : "s"}`); }}>Apply to all photos</button>;
}

export function AdjustPanel() {
  const img = usePhoto();
  const [band, setBand] = useState<HslBand>("red");
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  if (!img) return <NeedPhoto />;
  const adj = img.adjustments;
  const set = (patch: Partial<Adjustments>, key: string) => useEditor.getState().updateLayer<ImageLayer>(img.id, { adjustments: { ...adj, ...patch } }, `adj:${key}`);
  const hs = adj.hsl[band];
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <CompareButton />
        <button type="button" className={btn} onClick={() => useEditor.getState().updateLayer<ImageLayer>(img.id, { adjustments: defaultAdjustments() })}><RotateCcw className="h-4 w-4" aria-hidden />Reset</button>
        <button type="button" className={btn} disabled={busy} onClick={async () => { setBusy(true); try { const r = await adapters.ai.autoEnhance(img.src); set(r, "auto"); toast("Auto-enhance applied"); } catch { toast("Could not analyse this photo", "error"); } setBusy(false); }}><Wand2 className="h-4 w-4" aria-hidden />{busy ? "Analysing…" : "Auto"}</button>
        <ApplyAll from={img} />
      </div>
      <LumoramaPro image={img} />
      {GROUPS.map((g) => (
        <Section key={g.title} title={g.title}>{g.items.map(([k, label, min, max]) => <Slider key={k} label={label} min={min} max={max} value={adj[k]} onChange={(v) => set({ [k]: v }, k)} />)}</Section>
      ))}
      <Section title="HSL mixer">
        <div role="radiogroup" aria-label="Colour band" className="flex gap-1.5">{HSL_BANDS.map((b) => <button key={b} type="button" role="radio" aria-checked={band === b} aria-label={b} title={b} onClick={() => setBand(b)} className={cn("h-7 w-7 rounded-full border-2", band === b ? "border-brand" : "border-transparent")} style={{ background: BAND_COLORS[b] }} />)}</div>
        {(["h", "s", "l"] as const).map((c) => <Slider key={c} label={c === "h" ? "Hue" : c === "s" ? "Saturation" : "Luminance"} min={-100} max={100} value={hs[c]} onChange={(v) => set({ hsl: { ...adj.hsl, [band]: { ...hs, [c]: v } } }, `hsl-${band}-${c}`)} />)}
      </Section>
    </div>
  );
}

function FilterThumb({ src, filter, active, onClick }: { src: string; filter: FilterDef | null; active: boolean; onClick: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    const im = getLoaded(src);
    const c = ref.current;
    const g = c?.getContext("2d", { willReadFrequently: true });
    if (!im) { ensureLoaded(src, () => setT((x) => x + 1)); return; }
    if (!c || !g) return;
    const S = 72;
    c.width = S; c.height = S;
    const s = Math.max(S / im.naturalWidth, S / im.naturalHeight);
    g.drawImage(im, (S - im.naturalWidth * s) / 2, (S - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    if (filter) { const d = g.getImageData(0, 0, S, S); processPixels(d.data, S, S, defaultAdjustments(), filter, 1); g.putImageData(d, 0, 0); }
  }, [src, filter, t]);
  return <button type="button" aria-pressed={active} onClick={onClick} className="group text-center"><canvas ref={ref} aria-hidden className={cn("aspect-square w-full rounded-xl border-2", active ? "border-brand" : "border-transparent")} /><span className="mt-1 block truncate text-[11px] font-bold">{filter?.name ?? "Original"}</span></button>;
}

export function FiltersPanel() {
  const img = usePhoto();
  const doc = useDoc();
  const { toast } = useToast();
  const [cat, setCat] = useState(FILTER_CATEGORIES[0]);
  const [reason, setReason] = useState<string | null>(null);
  if (!img) return <NeedPhoto />;
  const setFilter = (id: string | null) => useEditor.getState().updateLayer<ImageLayer>(img.id, { filter: { id, amount: img.filter.amount } });
  void doc;
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2"><CompareButton /><ApplyAll from={img} />
        <button type="button" className={btn} onClick={async () => { const r = await adapters.ai.suggestFilter(img.src); setFilter(r.filterId); setReason(`${getFilter(r.filterId)?.name}: ${r.reason}`); }}><Sparkles className="h-4 w-4" aria-hidden />Suggest</button></div>
      {reason && <p role="status" className="mb-3 rounded-xl border-2 border-line bg-brand-soft p-3 text-xs font-medium text-fg">{reason}</p>}
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">{FILTER_CATEGORIES.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>
      <Slider label="Intensity" min={0} max={100} value={img.filter.amount} onChange={(v) => useEditor.getState().updateLayer<ImageLayer>(img.id, { filter: { ...img.filter, amount: v } }, "filter-amount")} format={(v) => `${v}%`} className="mb-4" />
      <div className="grid grid-cols-3 gap-2.5">
        <FilterThumb src={img.src} filter={null} active={img.filter.id === null} onClick={() => setFilter(null)} />
        {FILTERS.filter((f) => f.category === cat).map((f) => <FilterThumb key={f.id} src={img.src} filter={f} active={img.filter.id === f.id} onClick={() => { setFilter(f.id); toast(`${f.name} applied`, "info"); }} />)}
      </div>
    </div>
  );
}
