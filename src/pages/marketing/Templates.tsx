import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Bookmark, Crown, Search, Sparkles } from "lucide-react";
import { adapters } from "@/lib/adapters";
import type { Template } from "@/lib/adapters/types";
import { useAsync, useDebounced } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { DocThumb } from "@/components/editor/DocThumb";
import { PageHero, Section } from "@/components/marketing/blocks";
import { TemplateCard } from "@/components/marketing/TemplateCard";
import { Button, ButtonLink } from "@/components/ui/button";
import { MiniSelect } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { NotFound } from "@/pages/Errors";
import { cn } from "@/utils/cn";

const PAGE = 24;

export function Templates() {
  useSeo({ title: "Templates", path: "templates", description: "160+ editable templates for Instagram, YouTube, Pinterest, LinkedIn and more. Search by mood, colour or occasion." });
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"popular" | "new" | "name">("popular");
  const q = useDebounced(search, 250);
  const [items, setItems] = useState<Template[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const { data: cats } = useAsync(() => adapters.templates.categories(), []);

  const fetchPage = useCallback(async (offset: number, replace: boolean) => {
    setLoading(true);
    try {
      const r = await adapters.templates.list({ category, search: q, sort, offset, limit: PAGE });
      setItems((prev) => (replace ? r.items : [...prev, ...r.items]));
      setTotal(r.total);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load templates");
    } finally {
      setLoading(false);
    }
  }, [category, q, sort]);

  useEffect(() => { void fetchPage(0, true); }, [fetchPage]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !loading && items.length < total) void fetchPage(items.length, false); }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [items.length, total, loading, fetchPage]);

  return (
    <>
      <PageHero eyebrow="Templates" title="Find a starting point in seconds" body="Search the way you think: try “birthday story pink minimal”.">
        <div className="relative w-full max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label="Search templates" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="birthday story pink minimal" className="h-13 w-full rounded-full border-2 border-line bg-surface pl-12 pr-5 text-base shadow-soft" />
        </div>
      </PageHero>
      <Section className="pt-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filter by category" className="no-scrollbar flex gap-2 overflow-x-auto">
            {["All", ...(cats ?? [])].map((c) => (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition", category === c ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line bg-surface hover:bg-surface-2")}>{c}</button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">Sort
            <MiniSelect aria-label="Sort templates" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="popular">Most popular</option><option value="new">Newest</option><option value="name">A–Z</option>
            </MiniSelect>
          </label>
        </div>
        {error && <div role="alert" className="mb-6 rounded-2xl bg-danger/10 p-4 text-sm text-danger">{error} <button className="font-bold underline" onClick={() => void fetchPage(0, true)}>Retry</button></div>}
        {!loading && items.length === 0 && !error ? (
          <EmptyState icon={Sparkles} title="No templates match that search" body="Try fewer words, or pick another category." action={<Button variant="outline" onClick={() => { setSearch(""); setCategory("All"); }}>Clear filters</Button>} />
        ) : (
          <>
            <p className="mb-4 text-sm text-muted" aria-live="polite">{total} templates</p>
            <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {items.map((t) => <li key={t.slug}><TemplateCard t={t} /></li>)}
              {loading && Array.from({ length: 5 }, (_, i) => <li key={`s${i}`}><Skeleton className="aspect-[4/5]" /></li>)}
            </ul>
          </>
        )}
        <div ref={sentinel} className="h-10" aria-hidden />
      </Section>
    </>
  );
}

export function TemplateDetail() {
  const { slug = "" } = useParams();
  const nav = useNavigate();
  const { toast } = useToast();
  const { data: t, loading } = useAsync(() => adapters.templates.getBySlug(slug), [slug]);
  const { data: related } = useAsync(async () => (t ? (await adapters.templates.list({ category: t.category, limit: 7 })).items.filter((x) => x.slug !== t.slug).slice(0, 6) : []), [t?.slug]);
  const [saved, setSaved] = useState(false);
  useEffect(() => { void adapters.templates.isSaved(slug).then(setSaved, () => setSaved(false)); }, [slug]);
  useSeo({ title: t?.name ?? "Template", path: `templates/${slug}`, description: t ? `${t.name}: an editable ${t.platform} template (${t.width}×${t.height}). Customise it in ${"the"} editor.` : undefined });

  if (loading) return <Section><Skeleton className="mx-auto h-[500px] max-w-3xl" /></Section>;
  if (!t) return <NotFound />;
  return (
    <>
      <Section className="pb-10">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted"><Link to="/templates" className="hover:underline">Templates</Link> / {t.category} / <span className="text-fg">{t.name}</span></nav>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr]">
          <div className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border-[3px] border-line bg-surface-2 shadow-lift"><DocThumb doc={t.doc} width={520} alt={`${t.name} preview`} /></div>
          <div>
            <div className="flex flex-wrap gap-2">{t.premium ? <Badge><Crown className="h-3 w-3" aria-hidden /> Pro template</Badge> : <Badge tone="success">Free</Badge>}<Badge tone="neutral">{t.platform}</Badge></div>
            <h1 className="mt-3 font-display text-4xl font-normal uppercase tracking-[-1px]">{t.name}</h1>
            <p className="mt-3 text-lg text-muted">{t.width}×{t.height}px · fully editable text, colours and photos. Resize to any platform with Magic Resize.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" variant="gradient" onClick={() => nav(`/app/editor/new?template=${t.slug}`)}>Use this template</Button>
              <Button size="lg" variant="outline" aria-pressed={saved} icon={<Bookmark className={cn("h-5 w-5", saved && "fill-current")} aria-hidden />} onClick={async () => { const s = await adapters.templates.toggleSaved(t.slug); setSaved(s); toast(s ? "Saved to your templates" : "Removed from saved", "info"); }}>{saved ? "Saved" : "Save"}</Button>
            </div>
            <dl className="mt-8 grid max-w-md grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted">Category</dt><dd className="font-semibold">{t.category}</dd></div>
              <div><dt className="text-muted">Used by</dt><dd className="font-semibold">{t.popularity.toLocaleString()} creators</dd></div>
            </dl>
            <p className="mt-6 flex flex-wrap gap-2" aria-label="Tags">{t.tags.slice(0, 8).map((x) => <span key={x} className="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium">#{x.replace(/\s/g, "")}</span>)}</p>
            <p className="mt-6 flex gap-2">{t.palette.map((c) => <span key={c} title={c} className="h-8 w-8 rounded-full border border-line" style={{ background: c }} />)}</p>
          </div>
        </div>
      </Section>
      {related && related.length > 0 && (
        <Section className="pt-6">
          <h2 className="mb-6 text-2xl font-bold">More in {t.category}</h2>
          <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-6">{related.map((r) => <li key={r.slug}><TemplateCard t={r} width={200} /></li>)}</ul>
          <ButtonLink to="/templates" variant="outline" className="mt-8">Browse all templates</ButtonLink>
        </Section>
      )}
    </>
  );
}
