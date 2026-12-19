import { useEffect, useMemo, useRef, useState } from "react";
import { storageKey } from "@/config/brand";
import { Modal } from "@/components/ui/overlay";
import { Button } from "@/components/ui/button";
import { useEditor, type ToolId } from "@/store/editor";

export interface Command { id: string; label: string; group: string; keys?: string; power?: string; run: () => void }
export interface CommandUi { openExport: () => void; openImport: () => void; openShortcuts: () => void; openPalette: () => void; toggleMode: () => void }

const BIND_KEY = storageKey("shortcuts");
export const getBindings = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(BIND_KEY) ?? "{}") as Record<string, string>; } catch { return {}; } };
export const setBinding = (id: string, combo: string | null): void => { const b = getBindings(); if (combo) b[id] = combo; else delete b[id]; localStorage.setItem(BIND_KEY, JSON.stringify(b)); };
export const powerMode = (): boolean => localStorage.getItem(storageKey("power")) === "1";

export function eventCombo(e: KeyboardEvent): string {
  const k = e.key === " " ? "space" : e.key.toLowerCase();
  if (["control", "meta", "shift", "alt"].includes(k)) return "";
  return [e.metaKey || e.ctrlKey ? "mod" : "", e.altKey ? "alt" : "", e.shiftKey && k.length > 1 ? "shift" : e.shiftKey && /[a-z]/.test(k) ? "shift" : "", k].filter(Boolean).join("+");
}

const TOOLS: [ToolId, string, string][] = [["adjust", "Adjust", "a"], ["filters", "Filters", "f"], ["retouch", "Retouch", "r"], ["crop", "Crop & resize", "c"], ["text", "Text", "t"], ["stickers", "Stickers & overlays", "s"], ["draw", "Draw", "d"], ["frames", "Frames", "b"], ["collage", "Collage", "o"], ["background", "Background", "g"], ["layers", "Layers", "l"], ["ai", "AI assistant", "i"], ["apps", "Apps & batch", "p"], ["history", "History & versions", "h"]];

export function useCommands(ui: CommandUi): Command[] {
  return useMemo(() => {
    const st = () => useEditor.getState();
    const sel = () => st().selection;
    const each = (fn: (l: ReturnType<typeof st>["history"]["present"]["layers"][number]) => Record<string, unknown>) => st().mapLayers(sel(), (l) => ({ ...l, ...fn(l) }) as typeof l);
    const cmds: Command[] = [
      ...TOOLS.map(([id, label, power]): Command => ({ id: `tool.${id}`, label: `Open ${label}`, group: "Tools", power, run: () => st().set({ tool: id, sheetOpen: true }) })),
      { id: "tool.select", label: "Select / move tool", group: "Tools", keys: "v", run: () => st().set({ tool: "select" }) },
      { id: "edit.undo", label: "Undo", group: "Edit", keys: "mod+z", run: () => st().undo() },
      { id: "edit.redo", label: "Redo", group: "Edit", keys: "mod+shift+z", run: () => st().redo() },
      { id: "edit.redo2", label: "Redo (alternate)", group: "Edit", keys: "mod+y", run: () => st().redo() },
      { id: "edit.duplicate", label: "Duplicate layer", group: "Edit", keys: "mod+d", run: () => st().duplicateLayers(sel()) },
      { id: "edit.delete", label: "Delete layer", group: "Edit", keys: "delete", run: () => st().removeLayers(sel()) },
      { id: "edit.delete2", label: "Delete layer (backspace)", group: "Edit", keys: "backspace", run: () => st().removeLayers(sel()) },
      { id: "edit.all", label: "Select all layers", group: "Edit", keys: "mod+a", run: () => st().select(st().history.present.layers.map((l) => l.id)) },
      { id: "edit.deselect", label: "Deselect", group: "Edit", keys: "escape", run: () => st().select([]) },
      { id: "layer.group", label: "Group layers", group: "Layers", keys: "mod+g", run: () => st().group() },
      { id: "layer.ungroup", label: "Ungroup layers", group: "Layers", keys: "mod+shift+g", run: () => st().ungroup() },
      { id: "layer.forward", label: "Bring forward", group: "Layers", keys: "]", run: () => sel().forEach((id) => st().moveLayer(id, "up")) },
      { id: "layer.back", label: "Send backward", group: "Layers", keys: "[", run: () => sel().forEach((id) => st().moveLayer(id, "down")) },
      { id: "layer.lock", label: "Lock / unlock layer", group: "Layers", keys: "mod+l", run: () => each((l) => ({ locked: !l.locked })) },
      { id: "layer.hide", label: "Show / hide layer", group: "Layers", keys: "mod+h", run: () => each((l) => ({ visible: !l.visible })) },
      { id: "layer.fliph", label: "Flip horizontally", group: "Layers", keys: "shift+h", run: () => each((l) => ({ flipX: !l.flipX })) },
      { id: "layer.flipv", label: "Flip vertically", group: "Layers", keys: "shift+v", run: () => each((l) => ({ flipY: !l.flipY })) },
      { id: "layer.rotate", label: "Rotate 90°", group: "Layers", keys: "shift+r", run: () => each((l) => ({ rotation: (l.rotation + 90) % 360 })) },
      { id: "view.fit", label: "Zoom to fit", group: "View", keys: "mod+0", run: () => st().set({ zoom: 0, pan: { x: 0, y: 0 } }) },
      { id: "view.in", label: "Zoom in", group: "View", keys: "mod+=", run: () => st().set({ zoom: Math.min(8, (st().zoom || 0.5) * 1.25) }) },
      { id: "view.out", label: "Zoom out", group: "View", keys: "mod+-", run: () => st().set({ zoom: Math.max(0.05, (st().zoom || 0.5) / 1.25) }) },
      { id: "view.grid", label: "Toggle grid", group: "View", keys: "mod+'", run: () => st().set({ grid: !st().grid }) },
      { id: "view.rulers", label: "Toggle rulers", group: "View", keys: "mod+r", run: () => st().set({ rulers: !st().rulers }) },
      { id: "view.snap", label: "Toggle smart snapping", group: "View", keys: "mod+;", run: () => st().set({ snap: !st().snap }) },
      { id: "view.safe", label: "Cycle safe-zone overlay", group: "View", keys: "mod+/", run: () => { const o = [null, "ig-story", "yt-thumb", "tt-video"]; st().set({ safeZone: o[(o.indexOf(st().safeZone) + 1) % o.length] }); } },
      { id: "view.compare", label: "Toggle compare (original)", group: "View", keys: "\\", run: () => st().set({ compare: !st().compare }) },
      { id: "file.export", label: "Export…", group: "File", keys: "mod+e", run: ui.openExport },
      { id: "file.import", label: "Add photos…", group: "File", keys: "mod+i", run: ui.openImport },
      { id: "file.mode", label: "Switch photo / video mode", group: "File", run: ui.toggleMode },
      { id: "help.shortcuts", label: "Keyboard shortcuts", group: "Help", keys: "?", run: ui.openShortcuts },
      { id: "help.palette", label: "Command palette", group: "Help", keys: "mod+k", run: ui.openPalette },
    ];
    return cmds;
  }, [ui]);
}

export const effectiveCombo = (c: Command, bindings: Record<string, string>): string | undefined => bindings[c.id] ?? (powerMode() && c.power ? c.power : c.keys);

const pretty = (k?: string): string => (k ? k.replace("mod", navigator.platform.includes("Mac") ? "⌘" : "Ctrl").replace(/\+/g, " + ").replace("delete", "Del").replace("escape", "Esc").toUpperCase() : "—");

export function CommandPalette({ open, onClose, commands }: { open: boolean; onClose: () => void; commands: Command[] }) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const bindings = getBindings();
  const list = commands.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()) || c.group.toLowerCase().includes(q.toLowerCase())).slice(0, 30);
  useEffect(() => { setIdx(0); }, [q]);
  useEffect(() => { if (!open) setQ(""); }, [open]);
  const run = (c?: Command) => { if (!c) return; onClose(); window.setTimeout(c.run, 0); };
  return (
    <Modal open={open} onClose={onClose} title="Command palette" size="md">
      <input autoFocus aria-label="Search commands" placeholder="Type a command…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-3 h-12 w-full rounded-xl border border-line bg-bg px-4"
        onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(list.length - 1, i + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); } if (e.key === "Enter") run(list[idx]); }} />
      <ul role="listbox" aria-label="Commands" className="max-h-80 space-y-0.5 overflow-y-auto scroll-thin">
        {list.map((c, i) => <li key={c.id} role="option" aria-selected={i === idx}><button type="button" tabIndex={-1} onMouseEnter={() => setIdx(i)} onClick={() => run(c)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm ${i === idx ? "bg-brand text-brand-fg ring-2 ring-ref-ink contrast:ring-line" : ""}`}><span><span className="mr-2 text-xs text-muted">{c.group}</span>{c.label}</span><kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-muted">{pretty(effectiveCombo(c, bindings))}</kbd></button></li>)}
        {list.length === 0 && <li className="p-4 text-center text-sm text-muted">No matching commands.</li>}
      </ul>
    </Modal>
  );
}

export function ShortcutsModal({ open, onClose, commands }: { open: boolean; onClose: () => void; commands: Command[] }) {
  const [binds, setBinds] = useState(getBindings);
  const [capturing, setCapturing] = useState<string | null>(null);
  const ref = useRef(capturing);
  ref.current = capturing;
  useEffect(() => {
    if (!capturing) return;
    const on = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); const c = eventCombo(e); if (e.key === "Escape") return setCapturing(null); if (!c) return; setBinding(ref.current ?? "", c); setBinds(getBindings()); setCapturing(null); };
    window.addEventListener("keydown", on, true);
    return () => window.removeEventListener("keydown", on, true);
  }, [capturing]);
  const groups = Array.from(new Set(commands.map((c) => c.group)));
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts" description="Click a shortcut to rebind it. Power mode (Settings → Account) enables single-key tool shortcuts." size="lg" footer={<Button variant="outline" onClick={() => { localStorage.removeItem(BIND_KEY); setBinds({}); }}>Reset to defaults</Button>}>
      <div className="grid gap-6 md:grid-cols-2">{groups.map((g) => (
        <section key={g}><h3 className="mb-2 font-sans text-xs font-bold uppercase tracking-wider text-muted">{g}</h3>
          <ul className="space-y-1">{commands.filter((c) => c.group === g).map((c) => <li key={c.id} className="flex items-center justify-between gap-2 text-sm"><span>{c.label}</span><button type="button" onClick={() => setCapturing(c.id)} className="min-w-20 rounded-lg border border-line bg-surface-2 px-2 py-1 text-xs font-semibold hover:border-brand">{capturing === c.id ? "Press keys…" : pretty(effectiveCombo(c, binds))}</button></li>)}</ul></section>))}</div>
    </Modal>
  );
}
