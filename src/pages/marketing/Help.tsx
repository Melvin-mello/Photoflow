import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, BookOpen, Lightbulb, Search } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useSeo } from "@/hooks/useSeo";
import { Container, PageHero, Section } from "@/components/marketing/blocks";
import { ButtonLink } from "@/components/ui/button";
import { Accordion, Card, EmptyState } from "@/components/ui/misc";
import { ALL_ARTICLES, FAQ, HELP } from "@/content/support";
import { NotFound } from "@/pages/Errors";

export function HelpHome() {
  useSeo({ title: "Help center", path: "help", description: `Guides, tutorials and answers for ${BRAND.name}.` });
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return w.length ? ALL_ARTICLES.filter((a) => w.every((x) => `${a.title} ${a.summary} ${a.steps.join(" ")}`.toLowerCase().includes(x))) : [];
  }, [q]);
  return (
    <>
      <PageHero eyebrow="Help center" title="How can we help?">
        <div className="relative w-full max-w-xl"><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden /><input type="search" aria-label="Search help articles" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: export, collage, password…" className="h-13 w-full rounded-full border-2 border-line bg-surface pl-12 pr-5 shadow-soft" /></div>
      </PageHero>
      <Section className="pt-10">
        {q ? (
          results.length ? <ul className="mx-auto max-w-3xl space-y-3" aria-live="polite">{results.map((a) => <li key={a.slug}><Link to={`/help/${a.category.slug}/${a.slug}`} className="block"><Card className="p-5 hover:shadow-lift border-[3px] border-line"><p className="font-bold">{a.title}</p><p className="text-sm text-muted">{a.category.title} · {a.summary}</p></Card></Link></li>)}</ul>
          : <EmptyState icon={Search} title={`No results for “${q}”`} body="Try different keywords, or contact our team." action={<ButtonLink to="/contact">Contact support</ButtonLink>} />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{HELP.map((c) => <Link key={c.slug} to={`/help/${c.slug}`} className="group block"><Card className="h-full p-6 transition group-hover:shadow-lift border-[3px] border-line"><BookOpen className="mb-3 h-7 w-7 text-brand" aria-hidden /><h2 className="text-lg font-bold">{c.title}</h2><p className="mt-1 text-sm text-muted">{c.blurb}</p><p className="mt-3 text-xs font-semibold text-brand">{c.articles.length} articles</p></Card></Link>)}</div>
            <h2 className="mb-4 mt-14 text-2xl font-bold">Popular articles</h2>
            <ul className="grid gap-3 md:grid-cols-2">{ALL_ARTICLES.slice(0, 6).map((a) => <li key={a.slug}><Link className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 text-sm font-semibold hover:bg-surface-2" to={`/help/${a.category.slug}/${a.slug}`}>{a.title}<ArrowRight className="h-4 w-4 text-muted" aria-hidden /></Link></li>)}</ul>
          </>
        )}
      </Section>
    </>
  );
}

export function HelpCategoryPage() {
  const { category = "" } = useParams();
  const c = HELP.find((x) => x.slug === category);
  useSeo({ title: c?.title ?? "Help", path: `help/${category}`, description: c?.blurb });
  if (!c) return <NotFound />;
  return (
    <Container className="max-w-3xl py-14">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted"><Link to="/help" className="hover:underline">Help center</Link> / {c.title}</nav>
      <h1 className="font-display text-4xl font-normal uppercase tracking-[-1px]">{c.title}</h1><p className="mt-2 text-lg text-muted">{c.blurb}</p>
      <ul className="mt-8 space-y-3">{c.articles.map((a) => <li key={a.slug}><Link to={`/help/${c.slug}/${a.slug}`} className="block"><Card className="p-5 hover:shadow-lift border-[3px] border-line"><p className="font-bold">{a.title}</p><p className="text-sm text-muted">{a.summary}</p></Card></Link></li>)}</ul>
    </Container>
  );
}

export function HelpArticlePage() {
  const { category = "", article = "" } = useParams();
  const c = HELP.find((x) => x.slug === category);
  const a = c?.articles.find((x) => x.slug === article);
  useSeo({ title: a?.title ?? "Help", path: `help/${category}/${article}`, description: a?.summary, jsonLd: a ? { "@context": "https://schema.org", "@type": "HowTo", name: a.title, step: a.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s })) } : undefined });
  const [helpful, setHelpful] = useState<boolean | null>(null);
  if (!c || !a) return <NotFound />;
  return (
    <Container className="grid max-w-5xl gap-10 py-14 lg:grid-cols-[220px_1fr]">
      <nav aria-label={c.title} className="hidden lg:block"><h2 className="mb-2 font-sans text-sm font-bold">{c.title}</h2><ul className="space-y-1">{c.articles.map((x) => <li key={x.slug}><Link aria-current={x.slug === a.slug ? "page" : undefined} to={`/help/${c.slug}/${x.slug}`} className={`block rounded-lg px-3 py-1.5 text-sm ${x.slug === a.slug ? "bg-ref-pink font-extrabold text-ref-ink ring-2 ring-ref-ink" : "text-muted hover:bg-surface-2"}`}>{x.title}</Link></li>)}</ul></nav>
      <article>
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted"><Link to="/help" className="hover:underline">Help center</Link> / <Link to={`/help/${c.slug}`} className="hover:underline">{c.title}</Link></nav>
        <h1 className="font-display text-4xl font-normal uppercase tracking-[-1px]">{a.title}</h1><p className="mt-2 text-lg text-muted">{a.summary}</p>
        <ol className="mt-8 space-y-4">{a.steps.map((s, i) => <li key={s} className="flex gap-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand">{i + 1}</span><p className="pt-1">{s}</p></li>)}</ol>
        <div className="mt-8 flex gap-3 rounded-2xl bg-brand-soft p-5"><Lightbulb className="h-5 w-5 shrink-0 text-brand" aria-hidden /><p className="text-sm"><strong>Tip:</strong> {a.tip}</p></div>
        <div className="mt-10 border-t border-line pt-6"><p className="font-semibold">Was this article helpful?</p>{helpful === null ? <div className="mt-3 flex gap-2"><button className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-surface-2" onClick={() => setHelpful(true)}>Yes</button><button className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-surface-2" onClick={() => setHelpful(false)}>No</button></div> : <p role="status" className="mt-2 text-sm text-muted">{helpful ? "Glad it helped!" : "Sorry about that — "}{!helpful && <Link to="/contact" className="font-semibold text-brand underline">contact support</Link>}</p>}</div>
      </article>
    </Container>
  );
}

export function Faq() {
  useSeo({ title: "FAQ", path: "faq", jsonLd: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } });
  return (
    <>
      <PageHero eyebrow="FAQ" title="Frequently asked questions" body="Can't find what you need? Our help center and support team are one click away."><ButtonLink to="/help" variant="outline">Help center</ButtonLink><ButtonLink to="/contact">Contact us</ButtonLink></PageHero>
      <Section><div className="mx-auto max-w-3xl"><Accordion items={FAQ.map((f) => ({ q: f.q, a: f.a }))} /></div></Section>
    </>
  );
}
