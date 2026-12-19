import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Plus, Trash2, Upload, X } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { defaultBrandKit, getBrandKit, saveBrandKit, type BrandKit } from "@/lib/adapters/brandKit";
import type { Asset } from "@/lib/adapters/types";
import { FILTERS } from "@/lib/editor/filterDefs";
import { FONTS } from "@/lib/editor/stickers";
import { useAsync, useDebounced } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { TemplateCard } from "@/components/marketing/TemplateCard";
import { Button, ButtonLink } from "@/components/ui/button";
import { MiniSelect } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { Card, EmptyState, Skeleton } from "@/components/ui/misc";
import { fileToDataUrl } from "@/lib/editor/images";

function AssetThumb({ a }: { a: Asset }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let u: string | null = null;
    void adapters.assets.getUrl(a.id).then((x) => { u = x; setUrl(x); });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [a.id]);
  if (!url) return <Skeleton className="aspect-square" />;
  return a.mime.startsWith("image/") ? <img src={url} alt={a.name} className="aspect-square w-full object-cover" loading="lazy" /> : <div className="flex aspect-square items-center justify-center bg-surface-2 text-xs font-semibold">{a.mime.split("/")[1].toUpperCase()}</div>;
}

export function Assets() {
  useSeo({ title: "Assets", path: "app/assets", noindex: true });
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("");
  const [drag, setDrag] = useState(false);
  const q = useDebounced(search);
  const input = useRef<HTMLInputElement>(null);
  const { data, loading, reload } = useAsync(() => adapters.assets.list({ search: q, tag: tag || undefined }), [q, tag]);
  const tags = Array.from(new Set((data ?? []).flatMap((a) => a.tags)));
  const upload = async (files: FileList | File[]) => {
    for (const f of Array.from(files)) {
      try { await adapters.assets.upload(f, ["uploads"]); toast(`Uploaded ${f.name}`); } catch (e) { toast(e instanceof Error ? e.message : "Upload failed", "error"); }
    }
    reload();
  };
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Assets</h1><Button icon={<Upload className="h-4 w-4" />} onClick={() => input.current?.click()}>Upload</Button><input ref={input} type="file" hidden multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,audio/mpeg" onChange={(e) => e.target.files && void upload(e.target.files)} /></div>
      <div className="mb-5 flex flex-wrap gap-3"><input type="search" aria-label="Search assets" placeholder="Search assets" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 min-w-48 flex-1 rounded-full border-2 border-line bg-surface px-4 text-sm shadow-soft" /><MiniSelect aria-label="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">All tags</option>{tags.map((t) => <option key={t}>{t}</option>)}</MiniSelect></div>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void upload(e.dataTransfer.files); }} className={`rounded-3xl border-2 border-dashed p-4 transition ${drag ? "border-ref-ink bg-ref-yellow text-ref-ink contrast:border-line contrast:bg-surface contrast:text-fg" : "border-line"}`}>
        {loading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>
          : !data || data.length === 0 ? <EmptyState icon={Upload} title="Drop files here" body="Upload photos, clips and audio. PNG, JPG, WebP, GIF, MP4 and MP3 up to 25 MB." action={<Button onClick={() => input.current?.click()}>Choose files</Button>} />
          : <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">{data.map((a) => (
            <li key={a.id}><Card className="overflow-hidden"><AssetThumb a={a} /><div className="p-3"><p className="truncate text-sm font-semibold">{a.name}</p><p className="text-xs text-muted">{(a.size / 1024).toFixed(0)} KB</p>
              <label className="mt-2 block text-xs"><span className="sr-only">Tags for {a.name}</span><input defaultValue={a.tags.join(", ")} aria-label={`Tags for ${a.name}`} placeholder="Add tags" className="h-8 w-full rounded-lg border-2 border-line bg-bg px-2" onBlur={(e) => void adapters.assets.setTags(a.id, e.target.value.split(",").map((t) => t.trim().replace(/[<>]/g, "")).filter(Boolean)).then(reload)} /></label>
              <Button size="sm" variant="ghost" className="mt-2 !text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { await adapters.assets.remove(a.id); reload(); }}>Delete</Button></div></Card></li>))}</ul>}
      </div>
    </div>
  );
}

export function BrandKitPage() {
  useSeo({ title: "Brand kit", path: "app/brand-kit", noindex: true });
  const { toast } = useToast();
  const [kit, setKit] = useState<BrandKit>(defaultBrandKit);
  useEffect(() => { void getBrandKit().then(setKit); }, []);
  const [color, setColor] = useState("#5b3df5");
  const update = (k: BrandKit) => { setKit(k); saveBrandKit(k).catch((e) => toast(e instanceof Error ? e.message : "Could not save")); };
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Brand kit</h1><p className="text-muted">Auto-apply your logos, colours and fonts from the editor's AI panel.</p></div>
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Colours</h2>
        <ul className="flex flex-wrap gap-3">{kit.colors.map((c) => <li key={c} className="group relative"><span className="block h-14 w-14 rounded-2xl border-[3px] border-line" style={{ background: c }} title={c} /><button type="button" aria-label={`Remove ${c}`} className="absolute -right-1.5 -top-1.5 hidden rounded-full bg-danger p-0.5 text-white group-hover:block group-focus-within:block" onClick={() => update({ ...kit, colors: kit.colors.filter((x) => x !== c) })}><X className="h-3 w-3" /></button><span className="mt-1 block text-center text-[10px] text-muted">{c}</span></li>)}</ul>
        <div className="mt-4 flex items-center gap-3"><label className="flex items-center gap-2 text-sm font-semibold">Pick<input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-14 rounded-lg border-2 border-line" /></label><Button size="sm" variant="outline" icon={<Plus className="h-4 w-4" />} onClick={() => !kit.colors.includes(color) && update({ ...kit, colors: [...kit.colors, color] })}>Add colour</Button></div></Card>
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Fonts</h2><div className="grid gap-4 sm:grid-cols-2">
        {(["heading", "body"] as const).map((k) => <label key={k} className="text-sm font-semibold capitalize">{k} font<MiniSelect className="mt-1 !h-11 w-full" value={kit.fonts[k]} onChange={(e) => update({ ...kit, fonts: { ...kit.fonts, [k]: e.target.value } })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</MiniSelect><span className="mt-2 block text-2xl" style={{ fontFamily: `"${kit.fonts[k]}"` }}>The quick brown fox</span></label>)}</div></Card>
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Logos</h2>
        <ul className="flex flex-wrap gap-4">{kit.logos.map((l) => <li key={l.id} className="relative"><img src={l.src} alt={l.name} className="h-20 w-20 rounded-2xl border-[3px] border-line bg-white object-contain p-2" /><button type="button" aria-label={`Remove ${l.name}`} className="absolute -right-1.5 -top-1.5 rounded-full bg-danger p-0.5 text-white" onClick={() => update({ ...kit, logos: kit.logos.filter((x) => x.id !== l.id) })}><X className="h-3 w-3" /></button></li>)}</ul>
        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-ref-green hover:text-ref-ink"><Upload className="h-4 w-4" aria-hidden />Upload logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 2_000_000) return toast("Logo must be under 2 MB", "error"); update({ ...kit, logos: [...kit.logos, { id: `lg_${Date.now()}`, name: f.name.replace(/[<>]/g, ""), src: await fileToDataUrl(f) }] }); }} /></label></Card>
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Saved styles</h2><ul className="grid gap-3 sm:grid-cols-2">{kit.styles.map((s) => <li key={s.id} className="flex items-center gap-3 rounded-2xl border-[3px] border-line p-3"><span className="h-10 w-10 rounded-xl" style={{ background: s.color }} /><div className="flex-1"><p className="text-sm font-bold">{s.name}</p><p className="text-xs text-muted">Filter: {FILTERS.find((f) => f.id === s.filterId)?.name ?? "None"}</p></div></li>)}</ul><p className="mt-3 text-xs text-muted">Save new styles from the editor's AI → Brand kit panel.</p></Card>
    </div>
  );
}

export function SavedTemplates() {
  useSeo({ title: "Saved templates", path: "app/templates/saved", noindex: true });
  const { data, loading, reload } = useAsync(() => adapters.templates.listSaved(), []);
  return (
    <div className="mx-auto max-w-6xl"><h1 className="mb-6 text-3xl font-extrabold">Saved templates</h1>
      {loading ? <Skeleton className="h-64" /> : !data || data.length === 0 ? <EmptyState icon={Bookmark} title="No saved templates" body="Tap Save on any template to keep it here." action={<ButtonLink to="/templates">Browse templates</ButtonLink>} />
        : <ul className="grid grid-cols-2 gap-5 md:grid-cols-4">{data.map((t) => <li key={t.slug}><TemplateCard t={t} width={220} /><div className="mt-2 flex gap-2"><Link to={`/app/editor/new?template=${t.slug}`} className="text-xs font-bold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px] dark:decoration-ref-green contrast:decoration-current">Use</Link><button className="text-xs font-bold text-danger underline" onClick={async () => { await adapters.templates.toggleSaved(t.slug); reload(); }}>Remove</button></div></li>)}</ul>}
    </div>
  );
}
