import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Film, LayoutGrid, Image as ImageIcon } from "lucide-react";
import { PLATFORMS, SIZE_PRESETS } from "@/lib/editor/presets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/overlay";
import { Tabs } from "@/components/ui/misc";
import { cn } from "@/utils/cn";

/** Pick a size preset (or custom) and open the editor. */
export function NewDesignModal({ open, onClose, mode = "image" }: { open: boolean; onClose: () => void; mode?: "image" | "collage" | "video" }) {
  const nav = useNavigate();
  const [platform, setPlatform] = useState("Instagram");
  const [w, setW] = useState(1080);
  const [h, setH] = useState(1080);
  const Icon = mode === "video" ? Film : mode === "collage" ? LayoutGrid : ImageIcon;
  const go = (preset: string, ww?: number, hh?: number) => {
    onClose();
    const q = new URLSearchParams({ preset });
    if (mode !== "image") q.set(mode, "1");
    if (ww && hh) { q.set("w", String(ww)); q.set("h", String(hh)); }
    nav(`/app/editor/new?${q.toString()}`);
  };
  return (
    <Modal open={open} onClose={onClose} title={`New ${mode === "image" ? "design" : mode}`} description="Choose a canvas size. You can change it later with Magic Resize." size="lg">
      <Tabs label="Platform" value={platform} onChange={setPlatform} size="sm" tabs={[...PLATFORMS, "Custom"].map((p) => ({ id: p, label: p }))} className="mb-5" />
      {platform === "Custom" ? (
        <div className="grid max-w-sm grid-cols-2 gap-4"><Input label="Width (px)" type="number" min={64} max={8000} value={w} onChange={(e) => setW(Number(e.target.value))} /><Input label="Height (px)" type="number" min={64} max={8000} value={h} onChange={(e) => setH(Number(e.target.value))} />
          <Button className="col-span-2" onClick={() => go("custom", Math.min(8000, Math.max(64, w)), Math.min(8000, Math.max(64, h)))} icon={<Icon className="h-4 w-4" />}>Create {w}×{h}</Button></div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SIZE_PRESETS.filter((p) => p.platform === platform).map((p) => (
            <li key={p.id}><button type="button" onClick={() => go(p.id)} className="flex w-full items-center gap-4 rounded-2xl border-[3px] border-line bg-surface p-4 text-left text-fg shadow-soft transition duration-[180ms] hover:bg-ref-green hover:text-ref-ink hover:shadow-[var(--ui-shadow-hover)]">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center"><span className={cn("block rounded-[6px] border-2 border-ref-ink bg-ref-yellow shadow-soft")} style={{ aspectRatio: `${p.width}/${p.height}`, height: p.height > p.width ? 52 : undefined, width: p.height > p.width ? undefined : 52, maxWidth: 52, maxHeight: 52 }} /></span>
              <span><span className="block text-sm font-extrabold leading-[1.35]">{p.name}</span><span className="block text-xs font-semibold leading-[1.5] text-current">{p.width}×{p.height}</span></span></button></li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
