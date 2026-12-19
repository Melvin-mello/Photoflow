import { useState } from "react";
import { Copy, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { getBrandKit, saveBrandKit } from "@/lib/adapters/brandKit";
import type { CaptionResult, CropSuggestion } from "@/lib/adapters/types";
import { createImageLayer, createStickerLayer } from "@/lib/editor/defaults";
import { getFilter } from "@/lib/editor/filterDefs";
import { loadImage } from "@/lib/editor/images";
import { contrastRatio, hexToRgb, readableOn } from "@/lib/editor/palette";
import { findPreset } from "@/lib/editor/presets";
import { preloadDoc, renderDoc } from "@/lib/editor/render";
import { resizeDoc } from "@/lib/editor/resize";
import type { ImageLayer, RetouchTool, TextLayer } from "@/lib/editor/types";
import { useDoc, useEditor } from "@/store/editor";
import { Input, MiniSelect, Slider } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { Tabs } from "@/components/ui/misc";
import { cn } from "@/utils/cn";
import { usePalette } from "./DesignPanels";
import { Chip, NeedPhoto, Section, Swatches, btn, usePhoto } from "./ui";

const BRUSHES: { id: RetouchTool; label: string; hint: string }[] = [
  { id: "blemish", label: "Blemish", hint: "Tap spots to blend them away" }, { id: "teeth", label: "Teeth whiten", hint: "Brush over teeth" },
  { id: "eyes", label: "Eye brighten", hint: "Brush over the whites and iris" }, { id: "redeye", label: "Red-eye", hint: "Tap the pupil" },
];

export function RetouchPanel() {
  const img = usePhoto();
  const { brush, set } = useEditor();
  const { toast } = useToast();
  const [slim, setSlim] = useState(30);
  if (!img) return <NeedPhoto text="Select a portrait to retouch it." />;
  const upd = (patch: Partial<ImageLayer>, key?: string) => useEditor.getState().updateLayer<ImageLayer>(img.id, patch, key ? `rt:${key}` : null);
  return (
    <div>
      <Section title="Skin"><Slider label="Skin smoothing" min={0} max={100} value={img.retouch.skinSmooth} onChange={(v) => upd({ retouch: { ...img.retouch, skinSmooth: v } }, "skin")} format={(v) => `${v}%`} /><p className="text-[11px] text-muted">Only affects skin-toned areas. Keep it under 35% for a natural look.</p></Section>
      <Section title="Brushes" action={<span className="text-[11px] text-muted">{img.retouch.strokes.length} strokes</span>}>
        <div className="grid grid-cols-2 gap-1.5">{BRUSHES.map((b) => <Chip key={b.id} active={brush.tool === b.id} onClick={() => set({ brush: { ...brush, tool: b.id } })}>{b.label}</Chip>)}</div>
        <p className="rounded-xl border-2 border-line bg-brand-soft p-2.5 text-xs font-medium text-fg">{BRUSHES.find((b) => b.id === brush.tool)?.hint}. Paint on the canvas.</p>
        <Slider label="Brush size" min={6} max={160} value={brush.size} onChange={(v) => set({ brush: { ...brush, size: v } })} />
        <button type="button" className={btn} disabled={img.retouch.strokes.length === 0} onClick={() => upd({ retouch: { ...img.retouch, strokes: [] } })}>Clear brush strokes</button></Section>
      <Section title="Face slim (beta)"><Slider label="Amount" min={0} max={100} value={slim} onChange={setSlim} /><button type="button" className={btn} onClick={async () => { const r = await adapters.ai.slimFace(img.src, slim); toast(r.note, r.supported ? "success" : "info"); }}>Apply via adapter</button></Section>
    </div>
  );
}

export function AIPanel() {
  const doc = useDoc();
  const img = usePhoto();
  const palette = usePalette();
  const { toast } = useToast();
  const [tab, setTab] = useState<"assist" | "palette" | "brand" | "upscale" | "access">("assist");
  const [busy, setBusy] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("playful");
  const [platform, setPlatform] = useState("Instagram");
  const [cap, setCap] = useState<CaptionResult | null>(null);
  const [crops, setCrops] = useState<CropSuggestion[]>([]);
  const [issues, setIssues] = useState<{ level: "error" | "warn" | "ok"; text: string }[] | null>(null);
  const [factor, setFactor] = useState<2 | 4>(2);
  const [denoise, setDenoise] = useState(30);
  const st = useEditor.getState();
  const run = async (k: string, fn: () => Promise<void>) => { setBusy(k); try { await fn(); } catch (e) { toast(e instanceof Error ? e.message : "Something went wrong", "error"); } setBusy(null); };

  const applyCrop = (c: CropSuggestion) => {
    const p = findPreset(c.presetId);
    if (!p || !img) return;
    const d = resizeDoc(st.history.present, p.width, p.height);
    st.setDoc({ ...d, platform: p.id, layers: d.layers.map((l) => (l.id === img.id && l.type === "image" ? { ...l, x: 0, y: 0, w: p.width, h: p.height, offsetX: Math.max(-1, Math.min(1, -(c.focusX - 0.5) * 2)), offsetY: Math.max(-1, Math.min(1, -(c.focusY - 0.5) * 2)) } : l)) });
    st.set({ zoom: 0 });
  };

  const autoBrand = async () => {
    const kit = await getBrandKit();
    const bgHex = doc.background.kind === "color" ? doc.background.color : "#ffffff";
    const ink = kit.colors.slice().sort((a, b) => contrastRatio(hexToRgb(b), hexToRgb(bgHex)) - contrastRatio(hexToRgb(a), hexToRgb(bgHex)))[0] ?? readableOn(bgHex);
    let firstText = true;
    st.updateDoc((d) => ({ ...d, layers: d.layers.map((l) => {
      if (l.type === "text") { const n = { ...l, font: firstText ? kit.fonts.heading : kit.fonts.body, color: ink, gradient: null } as TextLayer; firstText = false; return n; }
      if (l.type === "shape" && l.gradient === null && l.fill !== "#00000000") return { ...l, fill: kit.colors[0] ?? l.fill };
      return l;
    }) }));
    const logo = kit.logos[0];
    if (logo) { const im = await loadImage(logo.src); const w = doc.width * 0.18; const ly = createImageLayer(logo.src, { w: im.naturalWidth, h: im.naturalHeight }, { x: doc.width - w - 40, y: doc.height - (w * im.naturalHeight) / im.naturalWidth - 40, w, h: (w * im.naturalHeight) / im.naturalWidth }, "Brand logo"); ly.fit = "contain"; st.addLayer(ly, false); }
    toast("Brand kit applied");
  };

  const checkA11y = async () => {
    const found: { level: "error" | "warn" | "ok"; text: string }[] = [];
    const d = st.history.present;
    await preloadDoc(d);
    const S = 0.25;
    const c = document.createElement("canvas");
    c.width = Math.round(d.width * S); c.height = Math.round(d.height * S);
    const g = c.getContext("2d", { willReadFrequently: true });
    if (g) {
      renderDoc(g, { ...d, layers: d.layers.filter((l) => l.type !== "text") }, { scale: S });
      for (const l of d.layers) {
        if (l.type !== "text" || !l.visible) continue;
        const data = g.getImageData(Math.max(0, Math.round(l.x * S)), Math.max(0, Math.round(l.y * S)), Math.max(1, Math.round(l.w * S)), Math.max(1, Math.round(l.h * S))).data;
        let r = 0, gg = 0, b = 0, n = 0;
        for (let i = 0; i < data.length; i += 4) { r += data[i]; gg += data[i + 1]; b += data[i + 2]; n++; }
        if (n) {
          const ratio = contrastRatio(hexToRgb((l.gradient?.from ?? l.color).slice(0, 7)), [r / n, gg / n, b / n]);
          const large = l.size >= d.width / 22 || (l.weight >= 700 && l.size >= d.width / 30);
          const need = large ? 3 : 4.5;
          found.push(ratio < need ? { level: "error", text: `“${l.text.slice(0, 24)}” has contrast ${ratio.toFixed(1)}:1 (needs ${need}:1). Try ${readableOn(`#${[r / n, gg / n, b / n].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`) === "#ffffff" ? "white" : "dark"} text.` } : { level: "ok", text: `“${l.text.slice(0, 24)}” contrast ${ratio.toFixed(1)}:1 ✓` });
        }
        if (l.size < d.width / 40) found.push({ level: "warn", text: `“${l.text.slice(0, 24)}” is small (${Math.round(l.size)}px). Aim for ${Math.round(d.width / 36)}px+ on this canvas.` });
      }
    }
    d.layers.filter((l): l is ImageLayer => l.type === "image" && !l.alt).forEach((l) => found.push({ level: "warn", text: `Add alt text for “${l.name}”. Suggestion: “Photo showing ${palette[0] ? "a scene in " + palette[0] + " tones" : "your subject"}”.` }));
    if (found.length === 0) found.push({ level: "ok", text: "Nothing to check yet — add text or photos." });
    setIssues(found);
  };

  return (
    <div>
      <Tabs label="AI tools" size="sm" value={tab} onChange={setTab} tabs={[{ id: "assist", label: "Assist" }, { id: "palette", label: "Palette" }, { id: "brand", label: "Brand" }, { id: "upscale", label: "Enhance" }, { id: "access", label: "A11y" }]} className="mb-4" />
      {tab === "assist" && (
        <div className="space-y-4">
          {!img ? <NeedPhoto /> : (
            <Section title="Quick actions"><div className="flex flex-wrap gap-1.5">
              <button type="button" className={btn} disabled={busy !== null} onClick={() => run("enh", async () => { const r = await adapters.ai.autoEnhance(img.src); st.updateLayer<ImageLayer>(img.id, { adjustments: { ...img.adjustments, ...r } }); toast("Auto-enhanced"); })}><Wand2 className="h-4 w-4" aria-hidden />{busy === "enh" ? "Working…" : "Auto-enhance"}</button>
              <button type="button" className={btn} disabled={busy !== null} onClick={() => run("flt", async () => { const r = await adapters.ai.suggestFilter(img.src); st.updateLayer<ImageLayer>(img.id, { filter: { id: r.filterId, amount: 80 } }); toast(`${getFilter(r.filterId)?.name}: ${r.reason}`, "info"); })}><Sparkles className="h-4 w-4" aria-hidden />Suggest filter</button>
              <button type="button" className={btn} disabled={busy !== null} onClick={() => run("crop", async () => setCrops(await adapters.ai.suggestCrops(img.src)))}>Best crop per platform</button></div>
              {crops.length > 0 && <ul className="mt-2 space-y-1.5">{crops.map((c) => <li key={c.presetId} className="flex items-center justify-between gap-2 rounded-xl border-2 border-line bg-surface p-2 text-xs"><span>{c.note}</span><button type="button" className={btn} onClick={() => applyCrop(c)}>Apply</button></li>)}</ul>}</Section>)}
          <Section title="Caption & hashtags">
            <Input label="What's the post about?" value={topic} maxLength={120} onChange={(e) => setTopic(e.target.value)} placeholder="Sunset hike with friends" />
            <div className="grid grid-cols-2 gap-2"><MiniSelect aria-label="Tone" value={tone} onChange={(e) => setTone(e.target.value)}>{["playful", "professional", "inspiring", "minimal"].map((t) => <option key={t}>{t}</option>)}</MiniSelect><MiniSelect aria-label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>{["Instagram", "TikTok", "LinkedIn", "Pinterest", "X"].map((t) => <option key={t}>{t}</option>)}</MiniSelect></div>
            <button type="button" className={cn(btn, "w-full")} disabled={busy !== null} onClick={() => run("cap", async () => setCap(await adapters.ai.generateCaption({ topic, tone, platform })))}>{busy === "cap" ? "Writing…" : "Generate caption"}</button>
            {cap && <div className="rounded-xl bg-surface-2 p-3 text-xs"><p className="whitespace-pre-wrap">{cap.caption}</p><p className="mt-2 font-extrabold text-brand-text">{cap.hashtags.join(" ")}</p><button type="button" className="mt-2 inline-flex items-center gap-1 font-bold underline" onClick={() => void navigator.clipboard.writeText(`${cap.caption}\n\n${cap.hashtags.join(" ")}`).then(() => toast("Copied"))}><Copy className="h-3 w-3" aria-hidden />Copy</button></div>}</Section>
        </div>
      )}
      {tab === "palette" && (
        <Section title="Colours from your photo">
          {palette.length === 0 ? <NeedPhoto text="Add a photo to extract a palette." /> : <>
            <Swatches colors={palette} onPick={(c) => st.updateDoc((d) => ({ ...d, background: { kind: "color", color: c } }))} />
            <p className="text-[11px] text-muted">Click a colour to use it as the background. Or match everything in one click:</p>
            <button type="button" className={cn(btn, "w-full")} onClick={() => { const bg = palette[0]; const ink = readableOn(bg); st.updateDoc((d) => ({ ...d, background: { kind: "color", color: bg }, layers: d.layers.map((l) => (l.type === "text" ? { ...l, color: ink, gradient: null } : l.type === "shape" && l.fill !== "#00000000" ? { ...l, fill: palette[1] ?? l.fill } : l)) })); toast("Palette matched"); }}>Match text & shapes to palette</button></>}</Section>
      )}
      {tab === "brand" && (
        <Section title="Brand kit"><p className="text-xs text-muted">Restyle this design with your brand colours and fonts, and drop in your logo.</p>
          <button type="button" className={cn(btn, "w-full !bg-brand !text-brand-fg")} onClick={() => void autoBrand()}>Auto-apply brand kit</button>
          <button type="button" className={cn(btn, "w-full")} disabled={!img} onClick={async () => { if (!img) return; const k = await getBrandKit(); await saveBrandKit({ ...k, styles: [...k.styles, { id: `s${Date.now()}`, name: `Style ${k.styles.length + 1}`, filterId: img.filter.id, color: palette[0] ?? "#5b3df5" }] }); toast("Saved to brand kit"); }}>Save this photo's look as a style</button>
          <button type="button" className={cn(btn, "w-full")} onClick={async () => { const k = await getBrandKit(); const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="${k.colors[0]}"/><circle cx="50" cy="50" r="18" fill="none" stroke="#fff" stroke-width="9"/></svg>`; st.addLayer(createStickerLayer(svg, "Brand mark", doc.width, doc.height)); }}>Add brand mark sticker</button></Section>
      )}
      {tab === "upscale" && (
        !img ? <NeedPhoto /> : <Section title="Upscale & denoise">
          <div className="flex gap-1.5">{([2, 4] as const).map((f) => <Chip key={f} active={factor === f} onClick={() => setFactor(f)}>{f}×</Chip>)}</div>
          <button type="button" className={cn(btn, "w-full")} disabled={busy !== null} onClick={() => run("up", async () => { const out = await adapters.ai.upscale(img.src, factor); st.updateLayer<ImageLayer>(img.id, { src: out, natural: { w: img.natural.w * factor, h: img.natural.h * factor } }); toast(`Upscaled ${factor}×`); })}>{busy === "up" ? "Upscaling…" : `Upscale ${factor}×`}</button>
          <Slider label="Denoise strength" min={0} max={100} value={denoise} onChange={setDenoise} />
          <button type="button" className={cn(btn, "w-full")} disabled={busy !== null} onClick={() => run("dn", async () => { st.updateLayer<ImageLayer>(img.id, { src: await adapters.ai.denoise(img.src, denoise) }); toast("Denoised"); })}>{busy === "dn" ? "Denoising…" : "Denoise"}</button></Section>
      )}
      {tab === "access" && (
        <Section title="Accessibility checker"><button type="button" className={cn(btn, "w-full !bg-brand !text-brand-fg")} onClick={() => void checkA11y()}><ShieldCheck className="h-4 w-4" aria-hidden />Check this design</button>
          {issues && <ul className="space-y-1.5" aria-live="polite">{issues.map((i, k) => <li key={k} className={cn("rounded-xl p-2.5 text-xs", i.level === "error" ? "bg-danger/10 text-danger" : i.level === "warn" ? "bg-warning/15 text-warning" : "bg-success/10 text-success")}>{i.text}</li>)}</ul>}
          {doc.layers.filter((l): l is ImageLayer => l.type === "image").map((l) => <Input key={l.id} label={`Alt text · ${l.name}`} value={l.alt ?? ""} maxLength={200} onChange={(e) => st.updateLayer<ImageLayer>(l.id, { alt: e.target.value.replace(/[<>]/g, "") }, `alt:${l.id}`)} />)}</Section>
      )}
    </div>
  );
}
