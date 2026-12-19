import { useState } from "react";
import { Clipboard, Download, Share2 } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { SIZE_PRESETS } from "@/lib/editor/presets";
import { resizeDoc } from "@/lib/editor/resize";
import { exportDoc, type ExportFormat } from "@/lib/editor/render";
import { createZip, downloadBlob } from "@/lib/editor/zip";
import { useDoc } from "@/store/editor";
import { Button } from "@/components/ui/button";
import { Slider, Switch } from "@/components/ui/form";
import { Modal, useToast } from "@/components/ui/overlay";
import { Tabs } from "@/components/ui/misc";
import { cn } from "@/utils/cn";
import { Chip } from "./panels/ui";

export function ExportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const doc = useDoc();
  const { toast } = useToast();
  const [tab, setTab] = useState<"single" | "batch">("single");
  const [format, setFormat] = useState<ExportFormat>("png");
  const [quality, setQuality] = useState(90);
  const [scale, setScale] = useState(1);
  const [transparent, setTransparent] = useState(false);
  const [picked, setPicked] = useState<string[]>(["ig-post", "ig-story", "yt-thumb"]);
  const [busy, setBusy] = useState<string | null>(null);
  const name = doc.name.replace(/[^\w-]+/g, "-").toLowerCase() || "design";
  const ext = format === "jpeg" ? "jpg" : format;
  const opts = { format, quality: quality / 100, scale, transparent };
  const dims = `${Math.round(doc.width * scale)} × ${Math.round(doc.height * scale)} px`;

  const run = async (k: string, fn: () => Promise<void>) => {
    setBusy(k);
    try { await fn(); adapters.analytics.track("export", { format, scale }); } catch (e) { toast(e instanceof Error ? e.message : "Export failed", "error"); }
    setBusy(null);
  };

  return (
    <Modal open={open} onClose={onClose} title="Export" description={`${doc.width}×${doc.height} design`} size="md">
      <Tabs label="Export mode" size="sm" value={tab} onChange={setTab} tabs={[{ id: "single", label: "This design" }, { id: "batch", label: "Batch / multi-size" }]} className="mb-5" />
      <div className="space-y-5">
        <div><p className="mb-2 text-sm font-semibold">Format</p><div role="radiogroup" aria-label="Format" className="flex gap-2">{(["png", "jpeg", "webp"] as ExportFormat[]).map((f) => <button key={f} role="radio" aria-checked={format === f} type="button" onClick={() => setFormat(f)} className={cn("min-w-0 flex-1 rounded-xl border-2 px-3 py-2.5 text-sm font-extrabold transition-colors uppercase", format === f ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line bg-surface text-fg hover:bg-ref-green hover:text-ref-ink")}>{f === "jpeg" ? "JPG" : f}</button>)}</div></div>
        {format !== "png" && <Slider label="Quality" min={40} max={100} value={quality} onChange={setQuality} format={(v) => `${v}%`} />}
        <div><p className="mb-2 text-sm font-semibold">Scale</p><div role="radiogroup" aria-label="Scale" className="flex gap-2">{[1, 2, 4].map((s) => <button key={s} role="radio" aria-checked={scale === s} type="button" onClick={() => setScale(s)} className={cn("min-w-0 flex-1 rounded-xl border-2 px-3 py-2.5 text-sm font-extrabold transition-colors", scale === s ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line bg-surface text-fg hover:bg-ref-green hover:text-ref-ink")}>{s}×</button>)}</div>{tab === "single" && <p className="mt-1 text-xs text-muted">Output: {dims}</p>}</div>
        {format !== "jpeg" && <Switch label="Transparent background" description="Remove the canvas background (PNG / WebP)." checked={transparent} onChange={setTransparent} />}
        {tab === "single" ? (
          <div className="flex flex-wrap gap-2 border-t border-line pt-5">
            <Button loading={busy === "dl"} icon={<Download className="h-4 w-4" />} onClick={() => run("dl", async () => { downloadBlob(await exportDoc(doc, opts), `${name}.${ext}`); toast("Exported"); })}>Download</Button>
            <Button variant="outline" loading={busy === "copy"} icon={<Clipboard className="h-4 w-4" />} onClick={() => run("copy", async () => { const b = await exportDoc(doc, { ...opts, format: "png" }); await navigator.clipboard.write([new ClipboardItem({ "image/png": b })]); toast("Copied to clipboard"); })}>Copy</Button>
            {typeof navigator.share === "function" && <Button variant="outline" loading={busy === "share"} icon={<Share2 className="h-4 w-4" />} onClick={() => run("share", async () => { const b = await exportDoc(doc, opts); const f = new File([b], `${name}.${ext}`, { type: b.type }); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: doc.name }); else toast("Sharing files isn't supported here", "info"); })}>Share</Button>}
          </div>
        ) : (
          <div className="border-t border-line pt-5"><p className="mb-2 text-sm font-semibold">Sizes</p><div className="flex flex-wrap gap-1.5">{SIZE_PRESETS.map((p) => <Chip key={p.id} active={picked.includes(p.id)} onClick={() => setPicked((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}>{p.platform} {p.name}</Chip>)}</div>
            <Button className="mt-4" loading={busy === "zip"} disabled={picked.length === 0} icon={<Download className="h-4 w-4" />} onClick={() => run("zip", async () => { const files = []; for (const id of picked) { const p = SIZE_PRESETS.find((x) => x.id === id); if (p) files.push({ name: `${name}-${p.id}-${p.width}x${p.height}.${ext}`, blob: await exportDoc(resizeDoc(doc, p.width, p.height), opts) }); } downloadBlob(await createZip(files), `${name}-sizes.zip`); toast(`Exported ${files.length} files`); })}>Download {picked.length} sizes (ZIP)</Button></div>
        )}
      </div>
    </Modal>
  );
}
