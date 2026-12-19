import { AppWindow, Brush, Crop, Frame, History, Image as ImageIcon, LayoutGrid, Layers, MousePointer2, Palette, Plus, SlidersHorizontal, Smile, Sparkles, Sticker, Type, type LucideIcon } from "lucide-react";
import { useEditor, type ToolId } from "@/store/editor";
import { cn } from "@/utils/cn";

export const TOOLS: { id: ToolId; label: string; icon: LucideIcon }[] = [
  { id: "select", label: "Move", icon: MousePointer2 }, { id: "adjust", label: "Adjust", icon: SlidersHorizontal }, { id: "filters", label: "Filters", icon: Palette },
  { id: "retouch", label: "Retouch", icon: Smile }, { id: "crop", label: "Crop", icon: Crop }, { id: "text", label: "Text", icon: Type }, { id: "stickers", label: "Stickers", icon: Sticker },
  { id: "draw", label: "Draw", icon: Brush }, { id: "frames", label: "Frames", icon: Frame }, { id: "collage", label: "Collage", icon: LayoutGrid }, { id: "background", label: "Backdrop", icon: ImageIcon },
  { id: "layers", label: "Layers", icon: Layers }, { id: "ai", label: "AI", icon: Sparkles }, { id: "apps", label: "Apps", icon: AppWindow }, { id: "history", label: "Activity", icon: History },
];

export function ToolRail({ onImport }: { onImport: () => void }) {
  const { tool, set } = useEditor();
  return (
    <nav aria-label="Editor tools" className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-t border-line bg-surface p-1.5 md:w-[76px] md:flex-col md:overflow-y-auto md:border-r md:border-t-0 md:p-2">
      <button type="button" onClick={onImport} className="flex min-w-[58px] shrink-0 flex-col items-center gap-0.5 rounded-xl bg-brand px-2 py-2 text-[10px] font-bold text-brand-fg md:min-w-0"><Plus className="h-5 w-5" aria-hidden />Add</button>
      {TOOLS.map((t) => (
        <button key={t.id} type="button" aria-pressed={tool === t.id} onClick={() => set({ tool: t.id, sheetOpen: true })} className={cn("flex min-w-[58px] shrink-0 flex-col items-center gap-0.5 rounded-xl px-2 py-2 text-[10px] font-semibold transition md:min-w-0", tool === t.id ? "bg-brand text-brand-fg ring-2 ring-ref-ink contrast:ring-line" : "text-fg hover:bg-ref-green hover:text-ref-ink hover:text-fg")}>
          <t.icon className="h-5 w-5" aria-hidden />{t.label}
        </button>
      ))}
    </nav>
  );
}
