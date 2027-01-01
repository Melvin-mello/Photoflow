import { Link } from "react-router-dom";
import { ChevronLeft, Command, Download, Eye, Film, Image as ImageIcon, Keyboard, Minus, Plus, Redo2, Scan, Undo2, View } from "lucide-react";
import { SIZE_PRESETS } from "@/lib/editor/presets";
import { useDoc, useEditor } from "@/store/editor";
import { Menu } from "@/components/ui/overlay";
import { Button } from "@/components/ui/button";
import { CoffeeButton } from "@/components/support/CoffeeButton";
import { Logo } from "@/components/Logo";
import { cn } from "@/utils/cn";
import type { Peer } from "./useCollab";

const ib = "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-fg transition-colors hover:bg-ref-green hover:text-ref-ink disabled:opacity-40";

export function TopBar({ mode, onMode, onExport, onPalette, onShortcuts, peers }: { mode: "photo" | "video"; onMode: () => void; onExport: () => void; onPalette: () => void; onShortcuts: () => void; peers: Peer[] }) {
  const doc = useDoc();
  const { history, zoom, grid, rulers, snap, safeZone, dirty, savedAt } = useEditor();
  const st = useEditor.getState();
  const toggle = (label: string, on: boolean, key: "grid" | "rulers" | "snap") => ({ label: `${on ? "✓ " : "   "}${label}`, onSelect: () => st.set({ [key]: !on }) });
  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-surface px-2 sm:gap-2 sm:px-3">
      <Link to="/app" aria-label="Back to projects" className={ib}><ChevronLeft className="h-5 w-5" /></Link>
      <Logo className="hidden lg:inline-flex [&_span]:hidden xl:[&_span]:inline" />
      <input aria-label="Project name" value={doc.name} maxLength={60} onChange={(e) => st.updateDoc((d) => ({ ...d, name: e.target.value.replace(/[<>]/g, "") }), "name")} className="h-9 w-28 min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-sm font-semibold hover:border-line focus:border-brand sm:w-48" />
      <span role="status" className="hidden text-xs text-muted lg:inline">{dirty ? "Saving…" : savedAt ? "Saved" : ""}</span>
      <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
        {peers.length > 0 && <span className="mr-1 hidden items-center -space-x-1.5 sm:flex" aria-label={`${peers.length} collaborators online`}>{peers.slice(0, 3).map((p) => <span key={p.id} title={p.name} className="h-6 w-6 rounded-full border-2 border-surface text-center text-[10px] font-bold leading-5 text-white" style={{ background: p.color }}>{p.name[0]}</span>)}</span>}
        <button type="button" aria-label="Undo" className={ib} disabled={history.past.length === 0} onClick={() => st.undo()}><Undo2 className="h-4 w-4" /></button>
        <button type="button" aria-label="Redo" className={ib} disabled={history.future.length === 0} onClick={() => st.redo()}><Redo2 className="h-4 w-4" /></button>
        <button type="button" aria-label="Hold to compare with original" title="Hold to compare" className={cn(ib, "hidden sm:inline-flex")} onPointerDown={() => st.set({ compare: true })} onPointerUp={() => st.set({ compare: false })} onPointerLeave={() => st.set({ compare: false })}><Eye className="h-4 w-4" /></button>
        <div className="hidden items-center sm:flex"><button type="button" aria-label="Zoom out" className={ib} onClick={() => st.set({ zoom: Math.max(0.05, (zoom || 0.5) / 1.25) })}><Minus className="h-4 w-4" /></button><button type="button" aria-label="Fit to screen" className={ib} onClick={() => st.set({ zoom: 0, pan: { x: 0, y: 0 } })}><Scan className="h-4 w-4" /></button><button type="button" aria-label="Zoom in" className={ib} onClick={() => st.set({ zoom: Math.min(8, (zoom || 0.5) * 1.25) })}><Plus className="h-4 w-4" /></button></div>
        <Menu label="View options" trigger={<span className={ib}><View className="h-4 w-4" /></span>} items={[toggle("Grid", grid, "grid"), toggle("Rulers", rulers, "rulers"), toggle("Smart snapping", snap, "snap"), ...[null, "ig-story", "yt-thumb", "tt-video", "ig-reel"].map((id) => ({ label: `${safeZone === id ? "✓ " : "   "}Safe zone: ${id ? SIZE_PRESETS.find((p) => p.id === id)?.platform + " " + SIZE_PRESETS.find((p) => p.id === id)?.name : "off"}`, onSelect: () => st.set({ safeZone: id }) }))]} />
        <button type="button" aria-label={mode === "photo" ? "Switch to video mode" : "Switch to photo mode"} title={mode === "photo" ? "Video mode" : "Photo mode"} className={ib} onClick={onMode}>{mode === "photo" ? <Film className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}</button>
        <button type="button" aria-label="Command palette" className={cn(ib, "hidden sm:inline-flex")} onClick={onPalette}><Command className="h-4 w-4" /></button>
        <button type="button" aria-label="Keyboard shortcuts" className={cn(ib, "hidden md:inline-flex")} onClick={onShortcuts}><Keyboard className="h-4 w-4" /></button>
        <CoffeeButton variant="icon" />
        {mode === "photo" && <Button size="sm" variant="gradient" icon={<Download className="h-4 w-4" />} onClick={onExport}>Export</Button>}
      </div>
    </header>
  );
}
