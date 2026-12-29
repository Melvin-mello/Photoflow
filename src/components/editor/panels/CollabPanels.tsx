import { fitBox } from "@/lib/editor/defaults";
import { loadImage } from "@/lib/editor/images";
import { img as picsum } from "@/config/media";
import { useState } from "react";
import { Check, Download, History as HistoryIcon, Link2, MessageSquare, Plug, RotateCcw } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { createDoc, createImageLayer, createTextLayer } from "@/lib/editor/defaults";
import { importImageFile, validateImageFile } from "@/lib/editor/images";
import { exportDoc } from "@/lib/editor/render";
import { measureTextHeight } from "@/lib/editor/text";
import { createZip, downloadBlob } from "@/lib/editor/zip";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { useDoc, useEditor } from "@/store/editor";
import { Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { Progress, Tabs } from "@/components/ui/misc";
import { cn } from "@/utils/cn";
import { Section, btn, pickFiles, usePhoto } from "./ui";

export function AppsPanel() {
  const doc = useDoc();
  const photo = usePhoto();
  const { toast } = useToast();
  const [pct, setPct] = useState<number | null>(null);
  const add = useEditor.getState().addLayer;
  const apps = [
    { name: "Stock Photos", text: "Drop a royalty-free placeholder photo into your design.", run: async () => { const src = picsum(`stock-${Date.now() % 1000}`, 1200, 900); try { const im = await loadImage(src); add(createImageLayer(src, { w: im.naturalWidth, h: im.naturalHeight }, fitBox({ w: im.naturalWidth, h: im.naturalHeight }, doc.width, doc.height, 0.6), "Stock photo")); } catch { toast("Offline — stock photos need a connection", "error"); } } },
    { name: "Quote of the Day", text: "Adds an inspiring line as styled text.", run: async () => { const q = ["Make it simple, but significant.", "Done is better than perfect.", "Stay curious. Stay kind.", "Small steps, big views."][Date.now() % 4]; const t = createTextLayer(q, doc.width, doc.height, { font: "Playfair Display", italic: true, size: Math.round(doc.width / 14), color: "#ffffff", textShadow: { color: "#00000088", blur: 14, x: 0, y: 4 } }); t.h = measureTextHeight(t); add(t); } },
    { name: "Handle Badge", text: "A pill-shaped @handle for your credits.", run: async () => { const t = createTextLayer("@yourhandle", doc.width, doc.height, { font: "Inter", weight: 700, size: Math.round(doc.width / 28), color: "#14121f", pill: { color: "#ffffff", padding: 22, radius: 999 }, y: doc.height * 0.9 }); t.h = measureTextHeight(t); add(t); } },
  ];
  const batch = async () => {
    if (!photo) return toast("Select a photo whose edits you want to copy first", "info");
    const files = await pickFiles("image/png,image/jpeg,image/webp", true);
    if (!files.length) return;
    const out: { name: string; blob: Blob }[] = [];
    for (let i = 0; i < files.length; i++) {
      setPct((i / files.length) * 100);
      const f = files[i];
      const err = validateImageFile(f);
      if (err) { toast(`${f.name}: ${err}`, "error"); continue; }
      const r = await importImageFile(f, 2048);
      const d = createDoc(r.w, r.h, f.name);
      const l = createImageLayer(r.src, { w: r.w, h: r.h }, { x: 0, y: 0, w: r.w, h: r.h }, f.name);
      d.layers = [{ ...l, adjustments: photo.adjustments, filter: photo.filter }];
      out.push({ name: `${f.name.replace(/\.\w+$/, "")}-edited.jpg`, blob: await exportDoc(d, { format: "jpeg", quality: 0.9, scale: 1, transparent: false }) });
    }
    setPct(100);
    if (out.length) { downloadBlob(await createZip(out), "batch-edited.zip"); toast(`Edited ${out.length} photos`); }
    setPct(null);
  };
  return (
    <div>
      <Section title="Apps (sample integrations)">{apps.map((a) => <div key={a.name} className="flex items-center gap-3 rounded-xl border border-line p-3"><Plug className="h-5 w-5 shrink-0 text-brand" aria-hidden /><div className="min-w-0 flex-1"><p className="text-sm font-bold">{a.name}</p><p className="text-xs text-muted">{a.text}</p></div><button type="button" className={btn} onClick={() => void a.run()}>Add</button></div>)}</Section>
      <Section title="Batch edit"><p className="text-xs text-muted">Copy the adjustments and filter of the selected photo onto many photos at once, then download a ZIP.</p>
        <button type="button" className={cn(btn, "w-full")} disabled={pct !== null} onClick={() => void batch()}><Download className="h-4 w-4" aria-hidden />Choose photos & apply</button>{pct !== null && <Progress value={pct} label="Batch progress" />}</Section>
    </div>
  );
}

export function ActivityPanel() {
  const { history, projectId } = useEditor();
  const doc = useDoc();
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<"history" | "versions" | "comments">("history");
  const [label, setLabel] = useState("");
  const [text, setText] = useState("");
  const pid = projectId ?? "";
  const { data: versions, reload: reloadV } = useAsync(() => adapters.projects.listVersions(pid), [pid]);
  const { data: comments, reload: reloadC } = useAsync(() => adapters.comments.list(pid), [pid]);
  const all = [...history.past, history.present, ...history.future];
  const cur = history.past.length;
  const shareUrl = `${location.origin}${location.pathname}#/s/${pid}`;
  return (
    <div>
      <Tabs label="Activity" size="sm" value={tab} onChange={setTab} tabs={[{ id: "history", label: "History", icon: <HistoryIcon className="h-3 w-3" /> }, { id: "versions", label: "Versions" }, { id: "comments", label: "Comments", icon: <MessageSquare className="h-3 w-3" /> }]} className="mb-4" />
      {tab === "history" && <ol className="max-h-[50vh] space-y-1 overflow-y-auto scroll-thin" aria-label="History steps">{all.map((d, i) => <li key={i}><button type="button" aria-current={i === cur} onClick={() => useEditor.getState().jumpTo(i)} className={cn("flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs", i === cur ? "border-brand bg-brand-soft font-bold" : "border-line bg-surface text-fg hover:bg-ref-green hover:text-ref-ink", i > cur && "opacity-50")}><span>{i === 0 ? "Original" : `Step ${i}`}</span><span className="text-muted">{d.layers.length} layers</span></button></li>).reverse()}</ol>}
      {tab === "versions" && (
        <div className="space-y-3"><div className="flex items-end gap-2"><div className="flex-1"><Input label="Restore point name" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} placeholder="Before retouching" /></div><button type="button" className={cn(btn, "h-11")} onClick={async () => { await adapters.projects.saveVersion(pid, label.trim().replace(/[<>]/g, "") || `Version ${(versions?.length ?? 0) + 1}`, doc); setLabel(""); reloadV(); toast("Restore point saved"); }}>Save</button></div>
          <ul className="space-y-1.5">{versions?.length === 0 && <li className="text-xs text-muted">No restore points yet.</li>}{versions?.map((v) => <li key={v.id} className="flex items-center justify-between gap-2 rounded-xl border border-line p-2.5 text-xs"><span><strong>{v.label}</strong><br /><span className="text-muted">{new Date(v.createdAt).toLocaleString()}</span></span><button type="button" className={btn} onClick={() => { useEditor.getState().setDoc(v.doc); toast(`Restored “${v.label}” (undo to revert)`); }}><RotateCcw className="h-3.5 w-3.5" aria-hidden />Restore</button></li>)}</ul></div>
      )}
      {tab === "comments" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-brand-soft p-3 text-xs"><p className="mb-2 font-semibold">Share & collaborate</p><p className="mb-2 text-muted">Open this project in a second tab to see live presence cursors (BroadcastChannel mock).</p><button type="button" className={btn} onClick={() => void navigator.clipboard.writeText(shareUrl).then(() => toast("Share link copied"))}><Link2 className="h-4 w-4" aria-hidden />Copy share link</button></div>
          <div className="flex items-end gap-2"><div className="flex-1"><Input label="Add a comment" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} /></div><button type="button" disabled={!text.trim()} className={cn(btn, "h-11")} onClick={async () => { await adapters.comments.add({ projectId: pid, author: user?.name ?? "You", text: text.trim().replace(/[<>]/g, ""), x: 0.5, y: 0.5 }); setText(""); reloadC(); }}>Post</button></div>
          <ul className="space-y-2">{comments?.map((c) => <li key={c.id} className={cn("rounded-xl border border-line p-2.5 text-xs", c.resolved && "opacity-50")}><p className="font-bold">{c.author} <span className="font-normal text-muted">{new Date(c.createdAt).toLocaleDateString()}</span></p><p>{c.text}</p><button type="button" className="mt-1 inline-flex items-center gap-1 font-bold text-brand" onClick={async () => { await adapters.comments.setResolved(c.id, !c.resolved); reloadC(); }}><Check className="h-3 w-3" aria-hidden />{c.resolved ? "Reopen" : "Resolve"}</button></li>)}</ul>
        </div>
      )}
    </div>
  );
}
