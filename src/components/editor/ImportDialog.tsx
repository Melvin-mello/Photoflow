import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ClipboardPaste, Link as LinkIcon, Upload } from "lucide-react";
import { fileToDataUrl, importImageFile, loadImage, makeSample, validateImageFile } from "@/lib/editor/images";
import { useEditor } from "@/store/editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Modal, useToast } from "@/components/ui/overlay";
import { Tabs } from "@/components/ui/misc";

export interface ImportItem { src: string; w: number; h: number; name: string }

/** Validates, downsizes and imports image files into the editor. */
export async function importFiles(files: File[], toast: (m: string, k?: "success" | "error" | "info") => void): Promise<void> {
  const items: ImportItem[] = [];
  for (const f of files) {
    const err = validateImageFile(f);
    if (err) { toast(`${f.name}: ${err}`, "error"); continue; }
    try { const r = await importImageFile(f); items.push({ ...r, name: f.name.replace(/[<>]/g, "") }); } catch { toast(`Could not read ${f.name}`, "error"); }
  }
  useEditor.getState().importImages(items);
}

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"device" | "url" | "camera" | "samples">("device");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [camErr, setCamErr] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const stopCam = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; }, []);
  useEffect(() => {
    if (!open || tab !== "camera") { stopCam(); return; }
    setCamErr(null);
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "environment" } }).then((s) => { stream.current = s; if (video.current) video.current.srcObject = s; }).catch(() => setCamErr("Camera access was blocked or isn't available."));
    return stopCam;
  }, [open, tab, stopCam]);

  const finish = (items: ImportItem[]) => { useEditor.getState().importImages(items); onClose(); };
  const fromFiles = async (files: File[]) => { setBusy(true); await importFiles(files, toast); setBusy(false); onClose(); };

  return (
    <Modal open={open} onClose={onClose} title="Add photos" description="Drag & drop, paste (Ctrl/⌘ + V), URL, camera or samples." size="md">
      <Tabs label="Import source" size="sm" value={tab} onChange={setTab} className="mb-5" tabs={[{ id: "device", label: "Device", icon: <Upload className="h-3 w-3" /> }, { id: "url", label: "URL", icon: <LinkIcon className="h-3 w-3" /> }, { id: "camera", label: "Camera", icon: <Camera className="h-3 w-3" /> }, { id: "samples", label: "Samples" }]} />
      {tab === "device" && (
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void fromFiles(Array.from(e.dataTransfer.files)); }} className={`flex flex-col items-center rounded-3xl border-[3px] border-dashed border-ref-ink p-10 text-center ${drag ? "border-brand bg-brand-soft" : "border-line"}`}>
          <Upload className="mb-3 h-8 w-8 text-brand" aria-hidden /><p className="font-semibold">Drop photos here</p><p className="text-xs text-muted">PNG, JPG, WebP or GIF up to 25 MB</p>
          <div className="mt-4 flex gap-2"><Button loading={busy} onClick={() => input.current?.click()}>Choose files</Button><Button variant="outline" icon={<ClipboardPaste className="h-4 w-4" />} onClick={async () => { try { const items = await navigator.clipboard.read(); const files: File[] = []; for (const it of items) { const t = it.types.find((x) => x.startsWith("image/")); if (t) files.push(new File([await it.getType(t)], "pasted.png", { type: t })); } files.length ? await fromFiles(files) : toast("No image on the clipboard", "info"); } catch { toast("Clipboard access was denied. Try Ctrl/⌘ + V instead.", "info"); } }}>Paste</Button></div>
          <input ref={input} type="file" hidden multiple accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => e.target.files && void fromFiles(Array.from(e.target.files))} />
        </div>
      )}
      {tab === "url" && (
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (!/^https?:\/\//i.test(url)) return toast("Enter a full http(s) image URL", "error"); setBusy(true); try { const im = await loadImage(url); const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d")?.drawImage(im, 0, 0); finish([{ src: c.toDataURL("image/jpeg", 0.92), w: im.naturalWidth, h: im.naturalHeight, name: "Web image" }]); } catch { toast("Couldn't load that image — the site may block editing (CORS).", "error"); } setBusy(false); }}>
          <Input label="Image URL" type="url" placeholder="https://example.com/photo.jpg" value={url} onChange={(e) => setUrl(e.target.value)} /><Button type="submit" loading={busy}>Import from URL</Button></form>
      )}
      {tab === "camera" && (
        <div className="space-y-3">{camErr ? <p role="alert" className="rounded-xl bg-danger/10 p-4 text-sm text-danger">{camErr}</p> : <video ref={video} autoPlay playsInline muted className="aspect-video w-full rounded-2xl bg-black object-cover" />}
          <Button disabled={Boolean(camErr)} icon={<Camera className="h-4 w-4" />} onClick={() => { const v = video.current; if (!v || !v.videoWidth) return; const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d")?.drawImage(v, 0, 0); stopCam(); finish([{ src: c.toDataURL("image/jpeg", 0.92), w: c.width, h: c.height, name: "Camera photo" }]); }}>Capture photo</Button></div>
      )}
      {tab === "samples" && <ul className="grid grid-cols-3 gap-3">{[0, 1, 2, 3, 4, 5].map((n) => <li key={n}><button type="button" className="overflow-hidden rounded-2xl border border-line hover:border-brand" aria-label={`Use sample photo ${n + 1}`} onClick={async () => { const src = makeSample(n); const s = await fileToDataUrl(await (await fetch(src)).blob()); finish([{ src: s, w: 1200, h: 900, name: `Sample ${n + 1}` }]); }}><img alt="" src={makeSample(n)} className="aspect-[4/3] w-full object-cover" /></button></li>)}</ul>}
    </Modal>
  );
}
