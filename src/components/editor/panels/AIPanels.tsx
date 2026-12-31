import { LumoramaChat } from "./LumoramaChat";
import { AIToolGallery } from "./AIStudio";
import type { ImageLayer,RetouchTool } from "@/lib/editor/types";
import { useEditor } from "@/store/editor";
import { Slider } from "@/components/ui/form";
import { Chip,NeedPhoto,Section,btn,usePhoto } from "./ui";

const BRUSHES: { id: RetouchTool; label: string; hint: string }[] = [
  { id: "blemish", label: "Blemish", hint: "Tap spots to blend them away" }, { id: "teeth", label: "Teeth whiten", hint: "Brush over teeth" },
  { id: "eyes", label: "Eye brighten", hint: "Brush over the whites and iris" }, { id: "redeye", label: "Red-eye", hint: "Tap the pupil" },
];

export function RetouchPanel() {
  const img = usePhoto();
  const { brush, set } = useEditor();
  if (!img) return <NeedPhoto text="Select a portrait to retouch it." />;
  const upd = (patch: Partial<ImageLayer>, key?: string) => useEditor.getState().updateLayer<ImageLayer>(img.id, patch, key ? `rt:${key}` : null);
  return (
    <div>
      <Section title="Skin"><Slider label="Skin smoothing" min={0} max={100} value={img.retouch.skinSmooth} onChange={(v) => upd({ retouch: { ...img.retouch, skinSmooth: v } }, "skin")} format={(v) => `${v}%`} /><p className="text-[11px] text-muted">Only affects skin-toned areas. Keep it under 35% for a natural look.</p></Section>
      <Section title="Brushes" action={<span className="text-[11px] text-muted">{img.retouch.strokes.length} strokes</span>}>
        <div className="grid grid-cols-2 gap-1.5">{BRUSHES.map((b) => <Chip key={b.id} active={brush.tool === b.id} onClick={() => set({ brush: { ...brush, tool: b.id } })}>{b.label}</Chip>)}</div>
        <p className="rounded-xl border-2 border-line bg-brand-soft p-2.5 text-xs font-medium text-fg">{BRUSHES.find((b) => b.id === brush.tool)?.hint}. Paint on the canvas.</p>
        <Slider label="Brush size" min={6} max={160} value={brush.size} onChange={(v) => set({ brush: { ...brush, size: v } })} />
        <button type="button" className={btn} disabled={img.retouch.strokes.length === 0} onClick={() => upd({ retouch: { ...img.retouch, strokes: [] } })}>Clear brush strokes</button></Section>
    </div>
  );
}

export function AIPanel() {
  return <><AIToolGallery /><LumoramaChat /></>;
}


