import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Clock, Link2, Search } from "lucide-react";
import { BRAND } from "@/config/brand";
import { adapters } from "@/lib/adapters";
import type { BlogPost } from "@/lib/adapters/types";
import { useAsync, useDebounced } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { Container, CtaBand, PageHero, Section } from "@/components/marketing/blocks";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/overlay";
import { Badge, Card, EmptyState, Skeleton } from "@/components/ui/misc";
import { NotFound } from "@/pages/Errors";
import { cn } from "@/utils/cn";

const fmt = (d: string) => new Date(d).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" });

function PostCard({ p }: { p: BlogPost }) {
  return (
    <Link to={`/blog/${p.slug}`} className="group block">
      <Card className="h-full overflow-hidden transition group-hover:-translate-y-1 group-hover:shadow-lift border-[3px] border-line">
        {p.cover && <img src={p.cover} alt="" className="aspect-[12/7] w-full object-cover" loading="lazy" />}
        <div className="p-5"><Badge>{p.category}</Badge><h2 className="mt-3 text-lg font-bold leading-snug">{p.title}</h2><p className="mt-2 line-clamp-2 text-sm text-muted">{p.excerpt}</p><p className="mt-4 flex items-center gap-3 text-xs text-muted"><span>{p.author}</span><span aria-hidden>·</span><span>{fmt(p.date)}</span><span className="ml-auto inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{p.readMinutes} min</span></p></div>
      </Card>
    </Link>
  );
}

export function Blog() {
  useSeo({ title: "Blog", path: "blog", description: "Tutorials, design guides and product news from the team." });
  const [cat, setCat] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const { data: cats } = useAsync(() => adapters.blog.categories(), []);
  const { data, loading, error, reload } = useAsync(() => adapters.blog.list({ category: cat, search: q, page, pageSize: 6 }), [cat, q, page]);
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 6));
  return (
    <>
      <PageHero eyebrow="Blog" title="Ideas for better-looking posts" body="Practical tutorials, design guides and news from Lumorama." />
      <Section className="pt-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            {["All", ...(cats ?? [])].map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => { setCat(c); setPage(1); }} className={cn("rounded-full border-2 px-4 py-2 text-sm font-extrabold transition-colors", cat === c ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line bg-surface hover:bg-surface-2")}>{c}</button>)}
          </div>
          <div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden /><input type="search" aria-label="Search articles" placeholder="Search articles" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="h-11 w-full rounded-full border border-line bg-surface pl-9 pr-4 text-sm" /></div>
        </div>
        {error && <div role="alert" className="rounded-2xl bg-danger/10 p-4 text-sm text-danger">{error} <button onClick={reload} className="font-bold underline">Retry</button></div>}
        {loading ? <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-80" />)}</div>
          : data && data.items.length === 0 ? <EmptyState icon={Search} title="No articles found" body="Try a different search or category." />
          : <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{data?.items.map((p) => <li key={p.slug}><PostCard p={p} /></li>)}</ul>}
        {pages > 1 && <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2"><Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-sm text-muted">Page {page} of {pages}</span><Button variant="outline" size="sm" disabled={page === pages} onClick={() => setPage(page + 1)}>Next</Button></nav>}
      </Section>
    </>
  );
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function BlogArticle() {
  const { slug = "" } = useParams();
  const { toast } = useToast();
  const { data: post, loading } = useAsync(() => adapters.blog.get(slug), [slug]);
  const { data: related } = useAsync(async () => (post ? (await adapters.blog.list({ category: post.category, pageSize: 4 })).items.filter((p) => p.slug !== post.slug).slice(0, 3) : []), [post?.slug]);
  useSeo({
    title: post?.title ?? "Article", path: `blog/${slug}`, description: post?.excerpt, image: post?.cover,
    jsonLd: post ? { "@context": "https://schema.org", "@type": "Article", headline: post.title, datePublished: post.date, author: { "@type": "Person", name: post.author }, image: post.cover || undefined, publisher: { "@type": "Organization", name: BRAND.name } } : undefined,
  });
  if (loading) return <Container className="py-16"><Skeleton className="mx-auto h-96 max-w-3xl" /></Container>;
  if (!post) return <NotFound />;
  const toc = post.body.flatMap((b) => ("text" in b && b.type === "h2" ? [b] : []));
  const url = window.location.href;
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <>
      <article>
        <header className="border-b border-line bg-surface-2/50"><Container className="max-w-4xl py-14"><Badge>{post.category}</Badge><h1 className="mt-4 font-display text-4xl font-normal uppercase tracking-[-1px] sm:text-5xl">{post.title}</h1><p className="mt-4 text-lg text-muted">{post.excerpt}</p><p className="mt-6 text-sm text-muted"><strong className="text-fg">{post.author}</strong>, {post.authorRole} · {fmt(post.date)} · {post.readMinutes} min read</p></Container></header>
        <Container className="grid max-w-5xl gap-10 py-12 lg:grid-cols-[1fr_220px]">
          <div className="prose-lumora min-w-0">
            {post.cover && <img src={post.cover} alt="" className="mb-8 aspect-[12/7] w-full rounded-3xl object-cover" />}
            {post.body.map((b, i) => "items" in b ? <ul key={i}>{b.items.map((it) => <li key={it}>{it}</li>)}</ul> : b.type === "h2" ? <h2 key={i} id={slugify(b.text)}>{b.text}</h2> : b.type === "h3" ? <h3 key={i}>{b.text}</h3> : b.type === "quote" ? <blockquote key={i}>{b.text}</blockquote> : <p key={i}>{b.text}</p>)}
          </div>
          <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
            {toc.length > 0 && <nav aria-label="Table of contents"><h2 className="mb-2 font-sans text-sm font-bold">On this page</h2><ul className="space-y-1.5 border-l border-line">{toc.map((t) => <li key={t.text}><button type="button" onClick={() => go(slugify(t.text))} className="-ml-px block border-l-2 border-transparent pl-3 text-left text-sm text-muted hover:border-brand hover:text-fg">{t.text}</button></li>)}</ul></nav>}
            <div><h2 className="mb-2 font-sans text-sm font-bold">Share</h2><div className="flex gap-2">
              <a aria-label="Share on X" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line hover:bg-surface-2" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer noopener"><span aria-hidden className="text-xs font-extrabold">X</span></a>
              <a aria-label="Share on LinkedIn" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line hover:bg-surface-2" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer noopener"><span aria-hidden className="text-xs font-extrabold">in</span></a>
              <button type="button" aria-label="Copy link" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line hover:bg-surface-2" onClick={() => { void navigator.clipboard.writeText(url).then(() => toast("Link copied")); }}><Link2 className="h-4 w-4" /></button>
            </div></div>
          </aside>
        </Container>
      </article>
      {related && related.length > 0 && <Section className="border-t border-line pt-12"><h2 className="mb-6 text-2xl font-bold">Related reading</h2><ul className="grid gap-6 md:grid-cols-3">{related.map((p) => <li key={p.slug}><PostCard p={p} /></li>)}</ul></Section>}
      <CtaBand />
    </>
  );
}
