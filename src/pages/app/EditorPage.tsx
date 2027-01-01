import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { applyCollage } from "@/lib/editor/collage";
import { createDoc, uid } from "@/lib/editor/defaults";
import { findPreset } from "@/lib/editor/presets";
import { ensureEditorFonts } from "@/lib/editor/fonts";
import type { Doc } from "@/lib/editor/types";
import { takeShared } from "@/lib/share";
import { useAuth } from "@/context/AuthContext";
import { useSeo } from "@/hooks/useSeo";
import { useDoc, useEditor } from "@/store/editor";
import { EditorCanvas } from "@/components/editor/EditorCanvas";
import { ExportDialog } from "@/components/editor/ExportDialog";
import { ImportDialog, importFiles } from "@/components/editor/ImportDialog";
import { PANELS } from "@/components/editor/panels";
import { ToolRail } from "@/components/editor/ToolRail";
import { AIRail, AIStudio } from "@/components/editor/panels/AIStudio";
import { findAiTool } from "@/lib/editor/aiStudioTools";
import { TopBar } from "@/components/editor/TopBar";
import { VideoMode } from "@/components/editor/VideoMode";
import { CommandPalette, ShortcutsModal, effectiveCombo, eventCombo, getBindings, useCommands } from "@/components/editor/commands";
import { useCollab } from "@/components/editor/useCollab";
import { SkipLink } from "@/components/shell/SkipLink";
import { Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/overlay";
import { cn } from "@/utils/cn";

const clone = (d: Pick<Doc, "width" | "height" | "background" | "layers" | "frame">, name: string, platform?: string): Doc => ({
  ...createDoc(d.width, d.height, name, platform), background: d.background, frame: d.frame, layers: d.layers.map((l) => ({ ...l, id: uid("l") })),
});

export default function EditorPage() {
  const { projectId = "" } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const loc = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const doc = useDoc();
  const { tool, sheetOpen, selection } = useEditor();
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  const [mode, setMode] = useState<"photo" | "video">("photo");
  const [dlg, setDlg] = useState<"export" | "import" | "shortcuts" | "palette" | null>(null);
  const collab = useCollab(state === "ready" ? projectId : null, user?.name.split(" ")[0] ?? "Guest");
  useSeo({ title: `${doc.name} · Editor`, path: `app/editor/${projectId}`, noindex: true });

  /* fonts for the 30+ text styles */
  useEffect(() => { void ensureEditorFonts(); }, []);

  /* load or create the project */
  useEffect(() => {
    let alive = true;
    void (async () => {
      if (projectId === "new") {
        let d: Doc;
        let name = "Untitled design";
        const tpl = params.get("template");
        const remix = params.get("remix");
        if (tpl) {
          const t = await adapters.templates.getBySlug(tpl);
          d = t ? clone(t.doc, t.name, t.platform) : createDoc(1080, 1080);
          if (t) name = t.name;
        } else if (remix) {
          const p = await adapters.projects.get(remix);
          d = p ? clone(p.doc, `${p.name} (remix)`, p.doc.platform) : createDoc(1080, 1080);
        } else {
          const preset = findPreset(params.get("preset") ?? "");
          const w = Number(params.get("w")) || preset?.width;
          const h = Number(params.get("h")) || preset?.height;
          d = w && h ? createDoc(w, h, name, preset?.id) : createDoc(1080, 1080, name);
          if (params.get("collage")) d = applyCollage(d, { layoutId: "L10", gutter: 12, padding: 12, radius: 12 });
        }
        const video = Boolean(params.get("video"));
        const p = await adapters.projects.create({ name: d.name, doc: d, kind: video ? "video" : params.get("collage") ? "collage" : "image" });
        if (alive) nav(`/app/editor/${p.id}${params.get("ai") ? `?ai=${params.get("ai")}` : ""}`, { replace: true, state: { openImport: Boolean(params.get("import")), video } });
        return;
      }
      const p = await adapters.projects.get(projectId);
      if (!alive) return;
      if (!p) return setState("missing");
      useEditor.getState().load(p.doc, p.id);
      setState("ready");
      if (p.doc.layers.length === 0) void takeShared().then((f) => { if (f.length) void importFiles(f, toast); });
      const s = loc.state as { openImport?: boolean; video?: boolean } | null;
      if (s?.video || p.kind === "video") setMode("video");
      if (s?.openImport) setDlg("import");
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  /* auto-save every few seconds */
  useEffect(() => {
    if (state !== "ready") return;
    const save = async () => {
      const s = useEditor.getState();
      if (!s.dirty || !s.projectId) return;
      const d = s.history.present;
      await adapters.projects.update(s.projectId, { doc: d, name: d.name });
      useEditor.getState().markSaved();
    };
    const t = window.setInterval(() => void save(), 3000);
    const onUnload = () => void save();
    window.addEventListener("beforeunload", onUnload);
    return () => { window.clearInterval(t); window.removeEventListener("beforeunload", onUnload); void save(); };
  }, [state]);

  /* paste + drop images */
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (files.length) { e.preventDefault(); void importFiles(files, toast); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [toast]);

  const ui = useMemo(() => ({ openExport: () => setDlg("export"), openImport: () => setDlg("import"), openShortcuts: () => setDlg("shortcuts"), openPalette: () => setDlg("palette"), toggleMode: () => setMode((m) => (m === "photo" ? "video" : "photo")) }), []);
  const commands = useCommands(ui);

  /* keyboard shortcuts (customisable) + arrow nudging */
  const onKey = useCallback((e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || t.isContentEditable;
    const combo = eventCombo(e);
    if (!combo) return;
    if (typing && combo !== "mod+k") return;
    if (dlg && combo !== "mod+k" && combo !== "escape") return;
    if (combo.startsWith("arrow") || combo.startsWith("shift+arrow")) {
      const st = useEditor.getState();
      if (!st.selection.length) return;
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      st.mapLayers(st.selection, (l) => (l.locked ? l : { ...l, x: l.x + dx, y: l.y + dy }), "nudge");
      return;
    }
    const b = getBindings();
    const cmd = commands.find((c) => effectiveCombo(c, b) === combo);
    if (cmd) { e.preventDefault(); cmd.run(); }
  }, [commands, dlg]);
  useEffect(() => { window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [onKey]);

  if (state === "loading") return <div className="grid h-dvh place-items-center" role="status" aria-label="Loading editor"><div className="w-72 space-y-3"><Skeleton className="h-8" /><Skeleton className="h-48" /></div></div>;
  if (state === "missing") return <div className="grid h-dvh place-items-center p-6 text-center"><div><h1 className="font-display text-2xl font-normal uppercase leading-tight tracking-[-1px]">Project not found</h1><p className="mb-4 text-muted">It may have been deleted.</p><Button onClick={() => nav("/app/projects")}>Back to projects</Button></div></div>;

  const panel = PANELS[tool] ?? PANELS.select;
  const Panel = panel?.Component;
  const aiTool = findAiTool(params.get("ai"));
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/")); if (files.length && mode === "photo") void importFiles(files, toast); }}>
      <SkipLink target="editor-canvas" label="Skip to canvas" />
      <TopBar mode={mode} onMode={ui.toggleMode} onExport={ui.openExport} onPalette={ui.openPalette} onShortcuts={ui.openShortcuts} peers={collab.peers} />
      {mode === "video" ? <div className="min-h-0 flex-1"><VideoMode /></div> : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <div className="order-3 md:order-1">{aiTool ? <AIRail /> : <ToolRail onImport={ui.openImport} />}</div>
          <main id="editor-canvas" tabIndex={-1} className="relative order-1 min-h-0 flex-1 md:order-2">
            <EditorCanvas peers={collab.peers} onPointer={collab.send} />
            {doc.layers.length === 0 && !aiTool && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center p-6"><div className="pointer-events-auto max-w-xs rounded-3xl border border-line bg-surface/95 p-6 text-center shadow-lift"><h2 className="text-lg font-bold">Start with a photo</h2><p className="mb-4 text-sm text-muted">Drag & drop, paste, or choose a source.</p><Button onClick={ui.openImport}>Add photos</Button></div></div>
            )}
            {selection.length === 0 && doc.layers.length > 0 && <p className="pointer-events-none absolute left-1/2 top-3 hidden -translate-x-1/2 rounded-full border-2 border-line bg-surface px-3 py-1 text-xs font-extrabold text-fg shadow-soft sm:block">Click a layer to edit · Space + drag to pan · Ctrl/⌘ + scroll to zoom</p>}
          </main>
          <aside data-lumorama-ai-sidebar="" aria-label={aiTool ? aiTool.name : panel?.title} className={cn("order-2 flex shrink-0 flex-col border-t border-line bg-surface md:order-3 md:w-80 md:border-l md:border-t-0", sheetOpen ? (aiTool ? "max-h-[62vh] md:max-h-none" : "max-h-[44vh] md:max-h-none") : "max-h-12 md:max-h-none")}>
            <button type="button" aria-expanded={sheetOpen} onClick={() => useEditor.getState().set({ sheetOpen: !sheetOpen })} className="flex h-12 shrink-0 items-center justify-between px-4 text-sm font-bold md:cursor-default"><span>{aiTool ? aiTool.name : panel?.title}</span><span className="md:hidden">{sheetOpen ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}</span></button>
            <div className={cn("scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-6", !sheetOpen && "hidden md:block")}>{aiTool ? <AIStudio key={aiTool.id} tool={aiTool} /> : Panel && <Panel />}</div>
          </aside>
        </div>
      )}
      <ExportDialog open={dlg === "export"} onClose={() => setDlg(null)} />
      <ImportDialog open={dlg === "import"} onClose={() => setDlg(null)} />
      <CommandPalette open={dlg === "palette"} onClose={() => setDlg(null)} commands={commands} />
      <ShortcutsModal open={dlg === "shortcuts"} onClose={() => setDlg(null)} commands={commands} />
    </div>
  );
}
