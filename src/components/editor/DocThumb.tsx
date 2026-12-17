import { memo, useEffect, useRef, useState } from "react";
import { ensureEditorFonts } from "@/lib/editor/fonts";
import { renderDoc } from "@/lib/editor/render";
import type { Doc } from "@/lib/editor/types";

interface Props { doc: Pick<Doc, "width" | "height" | "background" | "layers" | "frame"> & Partial<Doc>; width?: number; alt: string; className?: string }

/** Renders a design to a small canvas using the real engine, re-rendering as images/fonts load. */
export const DocThumb = memo(function DocThumb({ doc, width = 280, alt, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [tick, setTick] = useState(0);
  const [visible, setVisible] = useState(false);
  const aspect = doc.height / doc.width;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (visible) void ensureEditorFonts().then(() => setTick((t) => t + 1));
  }, [visible]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !visible) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = (width * dpr) / doc.width;
    el.width = Math.round(doc.width * scale);
    el.height = Math.round(doc.height * scale);
    const g = el.getContext("2d");
    if (!g) return;
    const full: Doc = { id: "thumb", name: "thumb", collage: null, ...doc };
    renderDoc(g, full, { scale, onLoad: () => setTick((t) => t + 1) });
  }, [doc, width, visible, tick]);

  return <canvas ref={ref} role="img" aria-label={alt} className={className} style={{ width: "100%", aspectRatio: `${1 / aspect}`, background: doc.background.kind === "transparent" ? "transparent" : undefined }} />;
});
