import { Link, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { BRAND } from "@/config/brand";
import { img } from "@/config/media";
import { useSeo } from "@/hooks/useSeo";
import { CtaBand, PageHero, Reveal, Section } from "@/components/marketing/blocks";
import { ButtonLink } from "@/components/ui/button";
import { Accordion, Card, SectionHeading } from "@/components/ui/misc";
import { EXTRA_FEATURES, FEATURES, featureBySlug } from "@/content/features";
import { NotFound } from "@/pages/Errors";
import { cn } from "@/utils/cn";

export function Features() {
  useSeo({ title: "Features", path: "features", description: "Every tool you need to edit, retouch, collage, resize and publish — in one fast studio." });
  return (
    <>
      <PageHero eyebrow="Features" title="Every tool, one beautifully fast studio" body="From a quick crop to a month of scheduled posts, here's what's inside.">
        <ButtonLink to="/signup" size="lg" variant="gradient">Start free</ButtonLink>
      </PageHero>
      <Section>
        <div className="grid gap-6 md:grid-cols-2">
          {FEATURES.map((f, i) => (
            <Reveal key={f.slug} delay={(i % 2) * 0.05}>
              <Link to={`/features/${f.slug}`} className="group block h-full">
                <Card className="flex h-full gap-5 p-6 transition group-hover:shadow-lift border-[3px] border-line">
                  <span className={cn("inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-[3px] border-ref-ink text-ref-ink shadow-soft", f.hue)}><f.icon className="h-7 w-7" aria-hidden /></span>
                  <div><h2 className="text-xl font-bold">{f.title}</h2><p className="mt-1 text-muted">{f.body}</p><p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">Learn more <ArrowRight className="h-4 w-4" aria-hidden /></p></div>
                </Card>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>
      <Section className="bg-surface-2/60">
        <SectionHeading title="And so much more" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {EXTRA_FEATURES.map((e) => (
            <Card key={e.title} className="p-6"><e.icon className="mb-3 h-7 w-7 text-brand" aria-hidden /><h3 className="font-bold">{e.title}</h3><p className="mt-1 text-sm text-muted">{e.text}</p></Card>
          ))}
        </div>
      </Section>
      <CtaBand />
    </>
  );
}

export function FeatureDetail({ slug: forced }: { slug?: string }) {
  const params = useParams();
  const slug = forced ?? params.slug ?? "";
  const f = featureBySlug(slug);
  useSeo({
    title: f?.title ?? "Feature", path: `features/${slug}`, description: f?.body,
    jsonLd: f ? { "@context": "https://schema.org", "@type": "Product", name: `${BRAND.name} ${f.title}`, description: f.body, brand: { "@type": "Brand", name: BRAND.name } } : undefined,
  });
  if (!f) return <NotFound />;
  return (
    <>
      <PageHero eyebrow={f.title} title={f.headline} body={f.body}>
        <ButtonLink to="/signup" size="lg" variant="gradient">Try {f.title.toLowerCase()} free</ButtonLink>
        <ButtonLink to="/templates" size="lg" variant="outline">See templates</ButtonLink>
      </PageHero>
      <Section>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <img src={img(`feature-${f.slug}`, 900, 700)} alt={`${f.title} in action`} className="aspect-[9/7] w-full rounded-3xl border-[3px] border-line object-cover shadow-lift" loading="lazy" />
          <ol className="space-y-5">
            {f.steps.map((s, i) => (
              <li key={s} className="flex items-center gap-4"><span className={cn("inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-[3px] border-ref-ink font-display text-xl font-normal text-ref-ink shadow-soft", f.hue)}>{i + 1}</span><span className="text-lg font-semibold">{s}</span></li>
            ))}
          </ol>
        </div>
      </Section>
      <Section className="bg-surface-2/60">
        <SectionHeading title="What you get" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {f.bullets.map((b) => <Card key={b.title} className="p-6"><h3 className="font-bold">{b.title}</h3><p className="mt-1 text-sm text-muted">{b.text}</p></Card>)}
        </div>
      </Section>
      <Section>
        <SectionHeading title="Good to know" />
        <div className="mx-auto max-w-3xl"><Accordion items={f.faqs.map((x) => ({ q: x.q, a: x.a }))} /></div>
        <p className="mt-10 text-center text-sm text-muted">Explore more: {FEATURES.filter((x) => x.slug !== f.slug).slice(0, 4).map((x, i) => <span key={x.slug}>{i > 0 && " · "}<Link to={`/features/${x.slug}`} className="font-semibold text-brand underline">{x.title}</Link></span>)}</p>
      </Section>
      <CtaBand />
    </>
  );
}
