import { useEffect, type ReactNode } from "react";
import { ImageOff } from "lucide-react";
import { useDoc, useEditor, useSelectedImage } from "@/store/editor";
import type { ImageLayer } from "@/lib/editor/types";
import { cn } from "@/utils/cn";

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-b border-line py-4 first:pt-0 last:border-0">
      <div className="mb-2.5 flex items-center justify-between"><h3 className="font-sans text-xs font-bold uppercase tracking-wider text-muted">{title}</h3>{action}</div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function Chip({ active, onClick, children, className }: { active?: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition", active ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line bg-surface hover:bg-surface-2", className)}>{children}</button>;
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-xs font-medium">{label}
      <input type="color" aria-label={label} value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="h-8 w-12 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" /></label>
  );
}

export function Swatches({ colors, onPick }: { colors: string[]; onPick: (c: string) => void }) {
  return <ul className="flex flex-wrap gap-1.5">{colors.map((c) => <li key={c}><button type="button" aria-label={`Use ${c}`} title={c} onClick={() => onPick(c)} className="h-7 w-7 rounded-full border border-line" style={{ background: c }} /></li>)}</ul>;
}

export function NeedPhoto({ text = "Select a photo on the canvas to use this tool." }: { text?: string }) {
  return <div className="flex flex-col items-center rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted"><ImageOff className="mb-2 h-6 w-6" aria-hidden />{text}</div>;
}

/** The selected photo, auto-selecting the first photo in the design if nothing is selected. */
export function usePhoto(): ImageLayer | null {
  const sel = useSelectedImage();
  const doc = useDoc();
  const first = doc.layers.find((l): l is ImageLayer => l.type === "image");
  useEffect(() => {
    // Only on panel open, so the user can still deselect afterwards.
    if (!sel && first && useEditor.getState().selection.length === 0) useEditor.getState().select([first.id]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return sel;
}

export function pickFiles(accept: string, multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const i = document.createElement("input");
    i.type = "file";
    i.accept = accept;
    i.multiple = multiple;
    i.onchange = () => resolve(Array.from(i.files ?? []));
    i.click();
  });
}

export const btn = "inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl border-2 border-line bg-surface px-3 py-2 text-center text-xs font-extrabold text-fg shadow-[var(--ui-shadow-xs)] transition-colors hover:bg-ref-green hover:text-ref-ink disabled:opacity-50 [overflow-wrap:anywhere]";
